const DEFAULT_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.8-flash-lite',
  'gemini-3.5-flash'
];

let discoveredFlashModel = null;

function sanitizeKey(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw.trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function normalizeSystemInstruction(systemInstruction) {
  if (!systemInstruction) return undefined;
  if (typeof systemInstruction === 'string') {
    const trimmed = systemInstruction.trim();
    return trimmed ? { parts: [{ text: trimmed }] } : undefined;
  }
  if (typeof systemInstruction === 'object' && Array.isArray(systemInstruction.parts)) {
    return systemInstruction;
  }
  return undefined;
}

async function invokeGenerateContent(model, apiKey, contents, systemInstructionObj) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);

  const payload = {
    contents,
    generationConfig: {
      temperature: 0.6,
      maxOutputTokens: 1200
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
      return {
        status: response.status,
        error: parsedMsg || response.statusText || `HTTP ${response.status} from Gemini API`
      };
    }

    const json = await response.json();
    const candidateText = json?.candidates?.[0]?.content?.parts
      ?.map(part => (part && typeof part.text === 'string' ? part.text : ''))
      .join('')
      .trim();

    if (!candidateText) {
      return {
        status: 502,
        isEmptyPayload: true,
        error: 'Empty Gemini response payload'
      };
    }

    return { status: 200, text: candidateText, model };
  } catch (err) {
    clearTimeout(timer);
    const isTimeout = err && err.name === 'AbortError';
    return {
      status: isTimeout ? 504 : 502,
      error: isTimeout ? 'Gemini API request timed out' : (err && err.message) || 'Network error contacting Gemini API'
    };
  }
}

async function discoverTopFlashModel(apiKey, alreadyTried) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(url, { method: 'GET', signal: controller.signal });
    clearTimeout(timer);
    if (!response.ok) return null;

    const data = await response.json();
    const modelsList = Array.isArray(data?.models) ? data.models : [];

    const flashModels = modelsList
      .filter(
        m =>
          Array.isArray(m?.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent') &&
          typeof m?.name === 'string' &&
          m.name.toLowerCase().includes('flash')
      )
      .map(m => String(m.name).replace(/^models\//, ''))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true, sensitivity: 'base' }));

    const untried = flashModels.find(id => !alreadyTried.includes(id));
    return untried || flashModels[0] || null;
  } catch {
    clearTimeout(timer);
    return null;
  }
}

export default async function handler(req, res) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed. Use POST.' });
  }

  const apiKey = sanitizeKey(process.env.GEMINI_API_KEY);
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not set in Vercel Environment Variables.'
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  }

  const contents = body?.contents;
  if (!Array.isArray(contents) || contents.length === 0) {
    return res.status(400).json({ error: 'Request body must include a non-empty contents array.' });
  }

  const systemInstructionObj = normalizeSystemInstruction(body?.systemInstruction);

  const modelsToTry = discoveredFlashModel
    ? [discoveredFlashModel, ...DEFAULT_MODELS.filter(m => m !== discoveredFlashModel)]
    : [...DEFAULT_MODELS];

  let lastStatus = 502;
  let lastError = 'All Gemini model attempts failed.';
  let saw404 = false;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    const result = await invokeGenerateContent(model, apiKey, contents, systemInstructionObj);

    if (result.text) {
      return res.status(200).json({ text: result.text, model: result.model });
    }

    lastStatus = result.status || 502;
    lastError = result.error || lastError;

    if (result.status === 404) {
      saw404 = true;
    }

    const canRetryNext =
      i < modelsToTry.length - 1 &&
      (result.status === 404 || result.status === 429 || result.isEmptyPayload);

    if (!canRetryNext) {
      break;
    }
  }

  if (saw404) {
    const discovered = await discoverTopFlashModel(apiKey, modelsToTry);
    if (discovered) {
      discoveredFlashModel = discovered;
      const retryResult = await invokeGenerateContent(discovered, apiKey, contents, systemInstructionObj);
      if (retryResult.text) {
        return res.status(200).json({ text: retryResult.text, model: retryResult.model });
      }
      lastStatus = retryResult.status || lastStatus;
      lastError = retryResult.error || lastError;
    }
  }

  const statusCode = lastStatus >= 400 && lastStatus < 600 ? lastStatus : 502;
  return res.status(statusCode).json({ error: lastError });
}
