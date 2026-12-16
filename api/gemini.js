const DEFAULT_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen'
];

const RETRYABLE_STATUSES = new Set([404, 429, 500, 503]);
const MAX_TURNS = 24;
const MAX_CONTENTS_CHARS = 48000;
const MAX_SYSTEM_CHARS = 32000;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 20;

let discoveredModel = null;
const userRateBuckets = new Map();

function sanitizeValue(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw.trim().replace(/^['"]+|['"]+$/g, '').trim();
}

const SUPABASE_URL =
  sanitizeValue(process.env.SUPABASE_URL) || 'https://plhehakcdqvibojagund.supabase.co';
const SUPABASE_ANON_KEY =
  sanitizeValue(process.env.SUPABASE_ANON_KEY) || 'sb_publishable_C_Ssp-AbvH_2JmRDPhbP4A_WJNDxXNQ';

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

async function verifySupabaseUser(accessToken) {
  const url = `${SUPABASE_URL.replace(/\/+$/, '')}/auth/v1/user`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`
      },
      signal: controller.signal
    });
    clearTimeout(timer);

    if (!response.ok) {
      return {
        valid: false,
        status: 401,
        error: 'Invalid or expired authentication session. Please sign in again.'
      };
    }

    const user = await response.json().catch(() => null);
    if (!user || !user.id) {
      return {
        valid: false,
        status: 401,
        error: 'Authenticated user record could not be verified.'
      };
    }

    return { valid: true, userId: String(user.id) };
  } catch (err) {
    clearTimeout(timer);
    return {
      valid: false,
      status: 502,
      error:
        err && err.name === 'AbortError'
          ? 'Authentication verification timed out.'
          : 'Unable to verify authentication session.'
    };
  }
}

function checkRateLimit(userId) {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const recent = (userRateBuckets.get(userId) || []).filter(ts => ts > cutoff);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((recent[0] + RATE_LIMIT_WINDOW_MS - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  userRateBuckets.set(userId, recent);

  if (userRateBuckets.size > 500) {
    for (const [uid, timestamps] of userRateBuckets.entries()) {
      const active = timestamps.filter(ts => ts > cutoff);
      if (active.length === 0) {
        userRateBuckets.delete(uid);
      } else {
        userRateBuckets.set(uid, active);
      }
    }
  }

  return { allowed: true };
}

function validateAndNormalizePayload(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Request body must be a JSON object.', status: 400 };
  }

  const { contents, systemInstruction } = body;
  if (!Array.isArray(contents) || contents.length === 0) {
    return { error: 'Request body must include a non-empty contents array.', status: 400 };
  }

  if (contents.length > MAX_TURNS) {
    return { error: `Conversation exceeds max allowed limit of ${MAX_TURNS} turns.`, status: 413 };
  }

  let totalContentChars = 0;
  const filteredTurns = [];

  for (const turn of contents) {
    if (!turn || typeof turn !== 'object') {
      return { error: 'Each conversation item must be an object.', status: 400 };
    }
    const role = turn.role === 'model' ? 'model' : turn.role === 'user' ? 'user' : null;
    if (!role || !Array.isArray(turn.parts)) {
      return { error: 'Each conversation turn must have a valid role and parts array.', status: 400 };
    }

    const validTexts = [];
    for (const part of turn.parts) {
      if (!part || typeof part.text !== 'string') {
        return { error: 'Each conversation part must contain string text.', status: 400 };
      }
      if (!part.text.trim()) {
        continue;
      }
      totalContentChars += part.text.length;
      if (totalContentChars > MAX_CONTENTS_CHARS) {
        return { error: 'Conversation payload exceeds maximum allowed character size.', status: 413 };
      }
      validTexts.push(part.text);
    }

    if (validTexts.length > 0) {
      filteredTurns.push({ role, text: validTexts.join('\n') });
    }
  }

  // Strip any leading model greeting so Gemini multi-turn contents always starts with a user message
  while (filteredTurns.length > 0 && filteredTurns[0].role === 'model') {
    filteredTurns.shift();
  }

  if (filteredTurns.length === 0) {
    return { error: 'Conversation must include at least one non-empty user message.', status: 400 };
  }

  // Merge consecutive same-role messages so roles strictly alternate (user <-> model)
  const normalizedContents = [];
  for (const turn of filteredTurns) {
    const prev = normalizedContents[normalizedContents.length - 1];
    if (prev && prev.role === turn.role) {
      prev.parts[0].text = `${prev.parts[0].text}\n\n${turn.text}`;
    } else {
      normalizedContents.push({
        role: turn.role,
        parts: [{ text: turn.text }]
      });
    }
  }

  let systemInstructionObj;
  if (typeof systemInstruction === 'string' && systemInstruction.trim()) {
    if (systemInstruction.length > MAX_SYSTEM_CHARS) {
      return { error: 'System instruction exceeds maximum allowed size.', status: 413 };
    }
    systemInstructionObj = { parts: [{ text: systemInstruction.trim() }] };
  } else if (
    systemInstruction &&
    typeof systemInstruction === 'object' &&
    Array.isArray(systemInstruction.parts)
  ) {
    const sysText = systemInstruction.parts.map(p => (typeof p?.text === 'string' ? p.text : '')).join('');
    if (sysText.length > MAX_SYSTEM_CHARS) {
      return { error: 'System instruction exceeds maximum allowed size.', status: 413 };
    }
    if (sysText.trim()) {
      systemInstructionObj = systemInstruction;
    }
  }

  return {
    contents: normalizedContents,
    systemInstructionObj
  };
}

async function openGeminiStream(model, apiKey, contents, systemInstructionObj, externalSignal) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const payload = {
    contents,
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 2048
    }
  };

  if (systemInstructionObj) {
    payload.system_instruction = systemInstructionObj;
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    clearTimeout(timer);

    if (!response.ok) {
      const rawErr = await response.text().catch(() => '');
      let parsedMsg = '';
      try {
        const errJson = JSON.parse(rawErr);
        parsedMsg = errJson?.error?.message || '';
      } catch {
        parsedMsg = rawErr.slice(0, 200);
      }
      if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
      return {
        ok: false,
        status: response.status,
        error: parsedMsg || response.statusText || `HTTP ${response.status} from Gemini API`
      };
    }

    if (!response.body) {
      if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
      return { ok: false, status: 502, error: 'Upstream Gemini stream body is missing.' };
    }

    return {
      ok: true,
      model,
      body: response.body,
      cleanup: () => {
        clearTimeout(timer);
        if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
      }
    };
  } catch (err) {
    clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
    const isAbort = err && err.name === 'AbortError';
    return {
      ok: false,
      status: isAbort ? 504 : 502,
      aborted: Boolean(externalSignal && externalSignal.aborted),
      error: isAbort
        ? 'Gemini streaming request timed out.'
        : (err && err.message) || 'Network error contacting Gemini API.'
    };
  }
}

function waitMs(ms, signal) {
  return new Promise(resolve => {
    if (signal && signal.aborted) return resolve();
    const timer = setTimeout(() => {
      if (signal) signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function tryModelSequence(modelsToTry, apiKey, validated, signal) {
  let activeStream = null;
  let lastStatus = 502;
  let lastError = 'All Gemini model attempts failed.';
  let saw404 = false;
  let allHit503 = modelsToTry.length > 0;
  let clientAborted = false;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    const attempt = await openGeminiStream(
      model,
      apiKey,
      validated.contents,
      validated.systemInstructionObj,
      signal
    );

    if (attempt.ok) {
      activeStream = attempt;
      allHit503 = false;
      break;
    }

    if (attempt.aborted || (signal && signal.aborted)) {
      clientAborted = true;
      allHit503 = false;
      break;
    }

    lastStatus = attempt.status || 502;
    lastError = attempt.error || lastError;
    if (attempt.status === 404) {
      saw404 = true;
    }
    if (attempt.status !== 503) {
      allHit503 = false;
    }

    const canRetryNext = i < modelsToTry.length - 1 && RETRYABLE_STATUSES.has(attempt.status);
    if (!canRetryNext) {
      break;
    }
  }

  return { activeStream, lastStatus, lastError, saw404, allHit503, clientAborted };
}

async function discoverTopModel(apiKey, alreadyTried) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(url, { method: 'GET', signal: controller.signal });
    clearTimeout(timer);
    if (!response.ok) return null;

    const data = await response.json();
    const modelsList = Array.isArray(data?.models) ? data.models : [];

    const candidates = modelsList
      .filter(m => {
        const name = typeof m?.name === 'string' ? m.name.toLowerCase() : '';
        return (
          Array.isArray(m?.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent') &&
          name.includes('gemini') &&
          !name.includes('embedding') &&
          !name.includes('tts') &&
          !name.includes('image') &&
          !name.includes('vision')
        );
      })
      .map(m => String(m.name).replace(/^models\//, ''))
      .sort((a, b) => {
        const aFast = /hydrogen|flash/i.test(a) ? 1 : 0;
        const bFast = /hydrogen|flash/i.test(b) ? 1 : 0;
        if (aFast !== bFast) return bFast - aFast;
        return b.localeCompare(a, undefined, { numeric: true, sensitivity: 'base' });
      });

    const untried = candidates.find(id => !alreadyTried.includes(id));
    return untried || candidates[0] || null;
  } catch {
    clearTimeout(timer);
    return null;
  }
}

module.exports = async function handler(req, res) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed. Use POST.' });
  }

  // 1. Verify Supabase JWT access token
  const authHeader = req.headers?.authorization || req.headers?.Authorization || '';
  const bearerMatch = typeof authHeader === 'string' ? authHeader.match(/^Bearer\s+(.+)$/i) : null;
  const accessToken = bearerMatch ? bearerMatch[1].trim() : '';

  if (!accessToken) {
    return res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
  }

  const authCheck = await verifySupabaseUser(accessToken);
  if (!authCheck.valid || !authCheck.userId) {
    return res.status(authCheck.status || 401).json({ error: authCheck.error });
  }

  // 2. Per-user sliding-window rate limit
  const rateCheck = checkRateLimit(authCheck.userId);
  if (!rateCheck.allowed) {
    res.setHeader('Retry-After', String(rateCheck.retryAfterSec));
    return res.status(429).json({
      error: `Rate limit exceeded (max ${RATE_LIMIT_MAX_REQUESTS} requests per minute). Please wait ${rateCheck.retryAfterSec}s.`
    });
  }

  // 3. Parse and validate request payload
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  }

  const validated = validateAndNormalizePayload(body);
  if (validated.error) {
    return res.status(validated.status || 400).json({ error: validated.error });
  }

  // 4. Verify Gemini API key
  const apiKey = sanitizeValue(process.env.GEMINI_API_KEY);
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not set in Vercel Environment Variables.'
    });
  }

  const clientAbort = new AbortController();
  let clientClosed = false;
  req.on('close', () => {
    clientClosed = true;
    clientAbort.abort();
  });

  // 5. Try production models with failover on 503/429/500/404 + ListModels discovery + 600ms 503 retry pass
  const modelsToTry = discoveredModel
    ? [discoveredModel, ...DEFAULT_MODELS.filter(m => m !== discoveredModel)]
    : [...DEFAULT_MODELS];

  const firstPass = await tryModelSequence(modelsToTry, apiKey, validated, clientAbort.signal);
  if (firstPass.clientAborted || clientClosed) {
    return res.end();
  }

  let activeStream = firstPass.activeStream;
  let lastStatus = firstPass.lastStatus;
  let lastError = firstPass.lastError;
  let allHit503 = firstPass.allHit503;

  if (!activeStream && firstPass.saw404 && !clientClosed) {
    const fallbackModel = await discoverTopModel(apiKey, modelsToTry);
    if (fallbackModel) {
      discoveredModel = fallbackModel;
      const retryAttempt = await openGeminiStream(
        fallbackModel,
        apiKey,
        validated.contents,
        validated.systemInstructionObj,
        clientAbort.signal
      );
      if (retryAttempt.ok) {
        activeStream = retryAttempt;
        allHit503 = false;
      } else {
        if (retryAttempt.aborted || clientClosed) {
          return res.end();
        }
        lastStatus = retryAttempt.status || lastStatus;
        lastError = retryAttempt.error || lastError;
        if (retryAttempt.status !== 503) {
          allHit503 = false;
        }
      }
    }
  }

  // One 600ms retry pass if all attempted models hit a transient 503 capacity spike
  if (!activeStream && allHit503 && !clientClosed) {
    await waitMs(600, clientAbort.signal);
    if (clientClosed) {
      return res.end();
    }
    const secondPass = await tryModelSequence(modelsToTry, apiKey, validated, clientAbort.signal);
    if (secondPass.clientAborted || clientClosed) {
      return res.end();
    }
    if (secondPass.activeStream) {
      activeStream = secondPass.activeStream;
    } else {
      lastStatus = secondPass.lastStatus;
      lastError = secondPass.lastError;
    }
  }

  if (!activeStream) {
    if (clientClosed) return res.end();
    const statusCode = lastStatus >= 400 && lastStatus < 600 ? lastStatus : 502;
    return res.status(statusCode).json({ error: lastError });
  }

  // 6. Stream real-time SSE chunks back to Angular client
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') {
    res.flushHeaders();
  }

  const reader = activeStream.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let emittedText = false;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done || clientClosed) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const dataStr = line.slice(5).trim();
        if (!dataStr || dataStr === '[DONE]') continue;

        let parsed = null;
        try {
          parsed = JSON.parse(dataStr);
        } catch {
          continue;
        }

        if (parsed?.error?.message) {
          res.write(`data: ${JSON.stringify({ error: parsed.error.message })}\n\n`);
          continue;
        }

        const chunkText = (parsed?.candidates?.[0]?.content?.parts || [])
          .map(part => (part && typeof part.text === 'string' ? part.text : ''))
          .join('');

        if (chunkText) {
          emittedText = true;
          res.write(`data: ${JSON.stringify({ text: chunkText, model: activeStream.model })}\n\n`);
        }
      }
    }

    // Flush any remaining complete data line in buffer
    const trailingLine = buffer.trim();
    if (!clientClosed && trailingLine.startsWith('data:')) {
      const dataStr = trailingLine.slice(5).trim();
      if (dataStr && dataStr !== '[DONE]') {
        try {
          const parsed = JSON.parse(dataStr);
          const chunkText = (parsed?.candidates?.[0]?.content?.parts || [])
            .map(part => (part && typeof part.text === 'string' ? part.text : ''))
            .join('');
          if (chunkText) {
            emittedText = true;
            res.write(`data: ${JSON.stringify({ text: chunkText, model: activeStream.model })}\n\n`);
          }
        } catch {
          // ignore trailing partial chunk
        }
      }
    }

    if (!clientClosed) {
      if (!emittedText) {
        res.write(`data: ${JSON.stringify({ error: 'Gemini returned an empty response.' })}\n\n`);
      }
      res.write('data: [DONE]\n\n');
    }
  } catch (streamErr) {
    if (!clientClosed) {
      const msg = (streamErr && streamErr.message) || 'Stream interrupted.';
      res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
      res.write('data: [DONE]\n\n');
    }
  } finally {
    activeStream.cleanup();
    try {
      reader.releaseLock();
    } catch {
      // ignore
    }
    if (!res.writableEnded) {
      res.end();
    }
  }
};
