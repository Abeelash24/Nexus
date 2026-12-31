const CONFIGURED_COPILOT_MODEL = sanitizeValue(process.env.GEMINI_COPILOT_MODEL);
const DEFAULT_MODELS = Array.from(
  new Set([
    ...(CONFIGURED_COPILOT_MODEL ? [CONFIGURED_COPILOT_MODEL] : []),
    'gemini-3.8-flash',
    'gemini-3.6-flash',
    'gemini-3.5-flash-lite'
  ])
);

const CONFIGURED_RESUME_MODEL = sanitizeValue(process.env.GEMINI_RESUME_MODEL);
const RESUME_MODELS = Array.from(
  new Set([
    ...(CONFIGURED_RESUME_MODEL ? [CONFIGURED_RESUME_MODEL] : []),
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-3.8-flash'
  ])
);

const RETRYABLE_STATUSES = new Set([404, 429, 500, 503, 504]);
const FAST_FAIL_STATUSES = new Set([400, 401, 403]);
const MAX_TURNS = 24;
const MAX_CONTENTS_CHARS = 48000;
const MAX_SYSTEM_CHARS = 32000;
const MAX_STORAGE_PDF_BYTES = 15 * 1024 * 1024;
const MAX_DIRECT_PDF_BYTES = 3 * 1024 * 1024;
const MAX_RESUME_TEXT_CHARS = 50000;
const RESUME_TIMEOUT_MS = 45000;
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
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function isMeaningfulString(val) {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return !/^(n\/a|na|none|null|undefined|not specified|not available|unknown|-+)$/i.test(trimmed);
}

function cleanStr(val) {
  return isMeaningfulString(val) ? val.trim() : '';
}

function cleanStringArray(arr) {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const clean = cleanStr(item);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}

function extractStoragePathFromResumeUrl(pathOrUrl, bucket = 'resumes') {
  if (!pathOrUrl || typeof pathOrUrl !== 'string') return { error: 'Missing storage path.' };
  let cleaned = pathOrUrl.trim();
  if (!cleaned) return { error: 'Empty storage path.' };

  if (/^https?:\/\//i.test(cleaned)) {
    let parsedUrl;
    let configuredOrigin;
    try {
      parsedUrl = new URL(cleaned);
      configuredOrigin = new URL(SUPABASE_URL).origin;
    } catch {
      return { error: 'Malformed resumeUrl.' };
    }
    if (parsedUrl.origin !== configuredOrigin) {
      return { error: 'resumeUrl must match configured Supabase Storage origin.' };
    }
    const cleanPath = parsedUrl.pathname;
    const patterns = [
      `/storage/v1/object/public/${bucket}/`,
      `/storage/v1/object/sign/${bucket}/`,
      `/storage/v1/object/authenticated/${bucket}/`,
      `/storage/v1/object/${bucket}/`
    ];
    let extracted = '';
    for (const pat of patterns) {
      const idx = cleanPath.indexOf(pat);
      if (idx !== -1) {
        extracted = decodeURIComponent(cleanPath.substring(idx + pat.length));
        break;
      }
    }
    if (!extracted) {
      return { error: 'resumeUrl does not reference the resumes storage bucket.' };
    }
    cleaned = extracted;
  }

  cleaned = cleaned.replace(/^\/+/, '');
  if (cleaned.startsWith(`${bucket}/`)) {
    cleaned = cleaned.substring(bucket.length + 1);
  }
  if (!cleaned || cleaned.includes('..') || cleaned.includes('\\')) {
    return { error: 'Invalid storage path.' };
  }
  return { path: cleaned };
}

function verifyPdfBuffer(buffer) {
  if (!buffer || buffer.length < 5) return false;
  const headerSlice = buffer.subarray(0, Math.min(1024, buffer.length)).toString('ascii');
  return headerSlice.includes('%PDF-');
}

function extractTextFromDocxNodeBuffer(buffer) {
  const zlib = require('zlib');
  let offset = 0;
  while (offset + 30 < buffer.length) {
    if (buffer.readUInt32LE(offset) !== 0x04034b50) {
      offset++;
      continue;
    }
    const compressionMethod = buffer.readUInt16LE(offset + 8);
    const compressedSize = buffer.readUInt32LE(offset + 18);
    const fileNameLength = buffer.readUInt16LE(offset + 26);
    const extraLength = buffer.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const nameEnd = nameStart + fileNameLength;
    const entryName = buffer.subarray(nameStart, nameEnd).toString('utf8');
    const dataStart = nameEnd + extraLength;
    const dataEnd = compressedSize > 0 ? dataStart + compressedSize : dataStart;

    if (entryName === 'word/document.xml' && dataEnd <= buffer.length && compressedSize > 0) {
      const payload = buffer.subarray(dataStart, dataEnd);
      let xml = '';
      if (compressionMethod === 0) {
        xml = payload.toString('utf8');
      } else if (compressionMethod === 8) {
        xml = zlib.inflateRawSync(payload).toString('utf8');
      }
      return xml
        .replace(/<w:p[^>]*>/g, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\s+/g, ' ')
        .trim();
    }
    offset = Math.max(offset + 4, dataEnd);
  }
  return '';
}

async function authorizeAndDownloadStorageFile(objectPath, userId, accessToken, bucket = 'resumes') {
  const base = SUPABASE_URL.replace(/\/+$/, '');
  const ownsByFolder =
    objectPath.startsWith(`${userId}/`) || objectPath.startsWith(`${userId}_`);

  if (!ownsByFolder) {
    const checkController = new AbortController();
    const checkTimer = setTimeout(() => checkController.abort(), 8000);
    try {
      const studentRes = await fetch(
        `${base}/rest/v1/students?user_id=eq.${encodeURIComponent(userId)}&select=id,roll_number,resume_url`,
        {
          method: 'GET',
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${accessToken}`
          },
          signal: checkController.signal
        }
      );
      clearTimeout(checkTimer);
      if (!studentRes.ok) {
        return { error: 'Could not verify storage object ownership.', status: 403, code: 'STORAGE_FORBIDDEN' };
      }
      const rows = await studentRes.json().catch(() => []);
      const stu = Array.isArray(rows) ? rows[0] : null;
      const fileName = objectPath.split('/').pop() || objectPath;
      const ownsByRecord = Boolean(
        stu &&
          ((stu.roll_number && fileName.startsWith(`${stu.roll_number}_`)) ||
            (stu.id && (objectPath.startsWith(`${stu.id}/`) || fileName.startsWith(`${stu.id}_`))) ||
            (stu.resume_url && (stu.resume_url === objectPath || stu.resume_url.endsWith(`/${objectPath}`))))
      );
      if (!ownsByRecord) {
        return {
          error: 'Forbidden: Storage resume path does not belong to your authenticated folder.',
          status: 403,
          code: 'STORAGE_FORBIDDEN'
        };
      }
    } catch {
      clearTimeout(checkTimer);
      return { error: 'Storage ownership verification timed out.', status: 502, code: 'STORAGE_CHECK_FAILED' };
    }
  }

  const encodedPath = objectPath
    .split('/')
    .map(segment => encodeURIComponent(segment))
    .join('/');
  const downloadUrl = `${base}/storage/v1/object/${bucket}/${encodedPath}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);

  try {
    const fileRes = await fetch(downloadUrl, {
      method: 'GET',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`
      },
      signal: controller.signal
    });
    clearTimeout(timer);

    if (!fileRes.ok) {
      const msg =
        fileRes.status === 404
          ? 'Uploaded resume was not found in cloud storage.'
          : fileRes.status === 403 || fileRes.status === 401
            ? 'Access denied downloading resume from storage.'
            : `Failed to download stored resume (HTTP ${fileRes.status}).`;
      return { error: msg, status: fileRes.status >= 400 ? fileRes.status : 502, code: 'STORAGE_DOWNLOAD_FAILED' };
    }

    const contentLengthHeader = Number(fileRes.headers.get('content-length') || '0');
    if (contentLengthHeader > MAX_STORAGE_PDF_BYTES) {
      return {
        error: 'Stored resume exceeds the 15 MB processing limit.',
        status: 413,
        code: 'PDF_TOO_LARGE'
      };
    }

    const arrayBuf = await fileRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    if (buffer.length === 0) {
      return { error: 'Stored resume file is empty.', status: 400, code: 'EMPTY_RESUME' };
    }
    if (buffer.length > MAX_STORAGE_PDF_BYTES) {
      return {
        error: 'Stored resume exceeds the 15 MB processing limit.',
        status: 413,
        code: 'PDF_TOO_LARGE'
      };
    }

    const contentType = (fileRes.headers.get('content-type') || '').toLowerCase();
    const lowerPath = objectPath.toLowerCase();
    return { buffer, contentType, lowerPath };
  } catch (err) {
    clearTimeout(timer);
    return {
      error:
        err && err.name === 'AbortError'
          ? 'Downloading resume from storage timed out.'
          : 'Network error downloading stored resume.',
      status: err && err.name === 'AbortError' ? 504 : 502,
      code: 'STORAGE_DOWNLOAD_ERROR'
    };
  }
}

function parseGeminiResumeResponse(rawJson) {
  if (!rawJson || typeof rawJson !== 'object') {
    return { error: 'Gemini returned an empty response payload.', code: 'GEMINI_EMPTY_RESPONSE', retryable: true };
  }

  const blockReason = rawJson?.promptFeedback?.blockReason;
  if (blockReason) {
    return {
      error: `Resume analysis blocked by Gemini safety filter (${blockReason}).`,
      code: `GEMINI_BLOCKED_${String(blockReason).toUpperCase()}`,
      retryable: false
    };
  }

  const candidate = Array.isArray(rawJson?.candidates) ? rawJson.candidates[0] : null;
  if (!candidate) {
    return { error: 'Gemini did not return any extraction candidate.', code: 'GEMINI_NO_CANDIDATE', retryable: true };
  }

  const finishReason = String(candidate.finishReason || 'STOP').toUpperCase();
  if (finishReason === 'SAFETY' || finishReason === 'RECITATION' || finishReason === 'PROHIBITED_CONTENT' || finishReason === 'BLOCKLIST') {
    return {
      error: `Gemini halted resume extraction due to ${finishReason}.`,
      code: `GEMINI_${finishReason}`,
      retryable: false
    };
  }

  const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
  // Filter out Gemini reasoning/thought parts before concatenating visible JSON text
  const rawText = parts
    .filter(part => part && part.thought !== true && typeof part.text === 'string')
    .map(part => part.text)
    .join('')
    .trim();

  if (!rawText) {
    return {
      error:
        finishReason === 'MAX_TOKENS'
          ? 'Gemini hit max output tokens before producing visible JSON.'
          : 'Gemini returned an empty candidate text body.',
      code: finishReason === 'MAX_TOKENS' ? 'GEMINI_MAX_TOKENS' : 'GEMINI_EMPTY_TEXT',
      retryable: true
    };
  }

  let cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed = null;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const sliced = cleaned.slice(firstBrace, lastBrace + 1);
      try {
        parsed = JSON.parse(sliced);
      } catch {
        parsed = null;
      }
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      error:
        finishReason === 'MAX_TOKENS'
          ? 'Gemini output was truncated (MAX_TOKENS) and could not be parsed as JSON.'
          : 'Gemini returned non-JSON or malformed resume extraction output.',
      code: finishReason === 'MAX_TOKENS' ? 'GEMINI_TRUNCATED_JSON' : 'GEMINI_INVALID_JSON',
      retryable: true
    };
  }

  return { data: parsed, finishReason };
}

function normalizeExtractedResume(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};

  let normalizedCgpa = null;
  const rawCgpa = obj.cgpa !== undefined ? Number(obj.cgpa) : NaN;
  if (Number.isFinite(rawCgpa) && rawCgpa > 0) {
    if (rawCgpa > 10 && rawCgpa <= 100) {
      normalizedCgpa = Number((rawCgpa / 9.5).toFixed(2));
    } else if (rawCgpa <= 10) {
      normalizedCgpa = Number(rawCgpa.toFixed(2));
    }
  }

  let graduationYear = null;
  const rawYear = obj.graduationYear !== undefined ? Number(obj.graduationYear) : NaN;
  if (Number.isFinite(rawYear) && rawYear >= 1995 && rawYear <= 2040) {
    graduationYear = Math.round(rawYear);
  }

  const education = Array.isArray(obj.education)
    ? obj.education
        .filter(e => e && typeof e === 'object' && (cleanStr(e.institution) || cleanStr(e.degree) || cleanStr(e.branch)))
        .map(e => ({
          institution: cleanStr(e.institution),
          degree: cleanStr(e.degree),
          branch: cleanStr(e.branch),
          graduationYear:
            Number.isFinite(Number(e.graduationYear)) && Number(e.graduationYear) >= 1995 && Number(e.graduationYear) <= 2040
              ? Math.round(Number(e.graduationYear))
              : null,
          score: cleanStr(e.score)
        }))
    : [];

  const firstEdu = education[0] || {};
  const degree = cleanStr(obj.degree) || firstEdu.degree || '';
  const branch = cleanStr(obj.branch) || firstEdu.branch || '';
  const department = cleanStr(obj.department) || branch || '';

  const projects = Array.isArray(obj.projects)
    ? obj.projects
        .filter(p => p && typeof p === 'object' && cleanStr(p.title))
        .map((p, idx) => ({
          id: `proj-${Date.now()}-${idx}`,
          title: cleanStr(p.title),
          description: cleanStr(p.description),
          technologies: cleanStringArray(p.technologies)
        }))
    : [];

  const rawExperience = Array.isArray(obj.experience) ? obj.experience : [];
  const experienceEntries = [];
  const experienceLines = [];

  for (const item of rawExperience) {
    if (typeof item === 'string') {
      const clean = cleanStr(item);
      if (clean) experienceLines.push(clean);
    } else if (item && typeof item === 'object') {
      const role = cleanStr(item.role || item.title);
      const company = cleanStr(item.company || item.organization);
      const duration = cleanStr(item.duration || item.period);
      const highlights = cleanStringArray(item.highlights || (item.description ? [item.description] : []));
      if (role || company || highlights.length > 0) {
        experienceEntries.push({ role, company, duration, highlights });
        const head = [role, company ? `@ ${company}` : '', duration ? `(${duration})` : '']
          .filter(Boolean)
          .join(' ');
        const tail = highlights[0] ? ` — ${highlights[0]}` : '';
        const line = `${head}${tail}`.trim();
        if (line) experienceLines.push(line);
      }
    }
  }

  const certifications = Array.isArray(obj.certifications)
    ? obj.certifications
        .map((c, idx) => {
          if (typeof c === 'string') {
            const title = cleanStr(c);
            return title ? { id: `cert-${Date.now()}-${idx}`, title, issuer: 'Verified Issuer', issueDate: '', credentialUrl: '' } : null;
          }
          if (!c || typeof c !== 'object') return null;
          const title = cleanStr(c.title || c.name);
          if (!title) return null;
          return {
            id: `cert-${Date.now()}-${idx}`,
            title,
            issuer: cleanStr(c.issuer || c.provider) || 'Verified Issuer',
            issueDate: cleanStr(c.issueDate || c.date),
            credentialUrl: cleanStr(c.credentialUrl || c.url)
          };
        })
        .filter(Boolean)
    : [];

  const summary = cleanStr(obj.summary || obj.bio || obj.rawSummary);
  const headline = cleanStr(obj.headline || obj.targetRole);
  const rawScore = obj.atsScore !== undefined ? Number(obj.atsScore) : NaN;
  const atsScore = Number.isFinite(rawScore) ? Math.min(100, Math.max(0, Math.round(rawScore))) : 0;

  return {
    fullName: cleanStr(obj.fullName || obj.name),
    email: cleanStr(obj.email),
    phone: cleanStr(obj.phone),
    headline,
    summary,
    bio: cleanStr(obj.bio) || summary,
    location: cleanStr(obj.location),
    linkedinUrl: cleanStr(obj.linkedinUrl || obj.linkedin),
    githubUrl: cleanStr(obj.githubUrl || obj.github),
    portfolioUrl: cleanStr(obj.portfolioUrl || obj.website),
    department,
    degree,
    branch,
    graduationYear: graduationYear || firstEdu.graduationYear || null,
    cgpa: normalizedCgpa,
    education,
    skills: cleanStringArray(obj.skills),
    projects,
    experience: cleanStringArray(experienceLines),
    experienceEntries,
    certifications,
    achievements: cleanStringArray(obj.achievements),
    atsScore,
    strengths: cleanStringArray(obj.strengths),
    missingKeywords: cleanStringArray(obj.missingKeywords),
    improvements: cleanStringArray(obj.improvements),
    rawSummary: cleanStr(obj.rawSummary) || summary
  };
}

function buildResumeExtractionPrompt(targetJob) {
  const targetContext =
    targetJob && typeof targetJob === 'object' && (targetJob.title || targetJob.companyName)
      ? `Target role benchmark for ATS evaluation: ${cleanStr(targetJob.title)} at ${cleanStr(targetJob.companyName)}. Required skills: ${(Array.isArray(targetJob.requiredSkills) ? targetJob.requiredSkills : []).join(', ') || 'General SWE'}.`
      : 'Evaluate ATS readiness against standard entry-level/graduate engineering campus placement benchmarks.';

  return [
    'You are AXIOM AI Resume Analyzer, an expert technical recruiter and ATS parser.',
    'Carefully read EVERY page of the candidate resume (including multi-column layouts, sidebars, Canva designs, tables, headers, and scanned images if PDF).',
    'Extract ONLY factual details actually present in the resume. Do NOT fabricate or guess missing schools, GPAs, employers, skills, projects, or metrics. Return "" or [] when absent.',
    targetContext,
    'Return ONLY a single valid JSON object matching this exact camelCase schema (no markdown fences):',
    JSON.stringify({
      fullName: 'string',
      email: 'string',
      phone: 'string',
      headline: 'string (short role headline or career focus if stated)',
      summary: 'string (concise 1-3 sentence professional summary)',
      location: 'string',
      linkedinUrl: 'string',
      githubUrl: 'string',
      portfolioUrl: 'string',
      department: 'string (major/branch/department)',
      degree: 'string (e.g., B.Tech, B.E., M.Tech, MCA)',
      branch: 'string',
      graduationYear: 'number | null',
      cgpa: 'number | null (on 10.0 scale; convert percentage by dividing by 9.5 if percentage only)',
      education: [{ institution: 'string', degree: 'string', branch: 'string', graduationYear: 'number | null', score: 'string' }],
      skills: ['string (technical languages, frameworks, databases, tools, domains explicitly listed)'],
      projects: [{ title: 'string', description: 'string', technologies: ['string'] }],
      experience: [{ role: 'string', company: 'string', duration: 'string', highlights: ['string'] }],
      certifications: [{ title: 'string', issuer: 'string', issueDate: 'string', credentialUrl: 'string' }],
      achievements: ['string'],
      atsScore: 'integer 0-100 assessing real resume quality, clarity, technical depth, and ATS compatibility',
      strengths: ['string (2-5 specific resume strengths observed)'],
      missingKeywords: ['string (relevant skills/keywords missing compared to target benchmark)'],
      improvements: ['string (2-5 concrete actionable improvements specific to this resume)']
    })
  ].join('\n\n');
}

async function callGeminiResumeModel(model, apiKey, parts, externalSignal) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RESUME_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 8192,
          responseMimeType: 'application/json'
        }
      }),
      signal: controller.signal
    });

    clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);

    if (!response.ok) {
      const rawErr = await response.text().catch(() => '');
      let msg = '';
      try {
        msg = JSON.parse(rawErr)?.error?.message || '';
      } catch {
        msg = rawErr.slice(0, 220);
      }

      const code =
        response.status === 401 || response.status === 403
          ? 'GEMINI_API_KEY_INVALID'
          : response.status === 429
            ? 'GEMINI_RATE_LIMIT'
            : response.status === 404
              ? 'GEMINI_MODEL_NOT_FOUND'
              : `GEMINI_HTTP_${response.status}`;

      return {
        ok: false,
        status: response.status,
        code,
        retryable: !FAST_FAIL_STATUSES.has(response.status) && RETRYABLE_STATUSES.has(response.status),
        error: msg || response.statusText || `Gemini returned HTTP ${response.status}`
      };
    }

    const rawJson = await response.json().catch(() => null);
    const parsed = parseGeminiResumeResponse(rawJson);
    if (parsed.error) {
      return {
        ok: false,
        status: 502,
        code: parsed.code,
        retryable: Boolean(parsed.retryable),
        error: parsed.error
      };
    }

    return {
      ok: true,
      model,
      extracted: normalizeExtractedResume(parsed.data)
    };
  } catch (err) {
    clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
    const isExternalAbort = Boolean(externalSignal && externalSignal.aborted);
    const isTimeout = Boolean(err && err.name === 'AbortError' && !isExternalAbort);
    return {
      ok: false,
      aborted: isExternalAbort,
      status: isTimeout ? 504 : 502,
      code: isTimeout ? 'GEMINI_TIMEOUT' : 'GEMINI_NETWORK_ERROR',
      retryable: !isExternalAbort,
      error: isTimeout
        ? 'Gemini took too long to read the PDF. Please retry.'
        : (err && err.message) || 'Network error calling Gemini API.'
    };
  }
}

async function handleAnalyzeResume(req, res, body, authCheck, accessToken) {
  const apiKey = sanitizeValue(process.env.GEMINI_API_KEY);
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in Vercel Environment Variables.',
      code: 'GEMINI_API_KEY_MISSING',
      upstreamStatus: null,
      modelTried: null,
      retryable: false
    });
  }

  const parts = [];
  const promptText = buildResumeExtractionPrompt(body.targetJob);
  const bucket = cleanStr(body.bucket) || 'resumes';
  const rawStorageInput = cleanStr(body.storagePath) || cleanStr(body.resumeUrl);

  if (rawStorageInput) {
    if (bucket !== 'resumes') {
      return res.status(400).json({
        error: 'Invalid bucket specified. Only resumes bucket is supported.',
        code: 'INVALID_BUCKET',
        retryable: false
      });
    }

    const pathResult = extractStoragePathFromResumeUrl(rawStorageInput, bucket);
    if (pathResult.error) {
      return res.status(400).json({
        error: pathResult.error,
        code: 'INVALID_STORAGE_PATH',
        retryable: false
      });
    }

    const downloaded = await authorizeAndDownloadStorageFile(
      pathResult.path,
      authCheck.userId,
      accessToken,
      bucket
    );
    if (downloaded.error) {
      return res.status(downloaded.status || 502).json({
        error: downloaded.error,
        code: downloaded.code || 'STORAGE_DOWNLOAD_FAILED',
        retryable: downloaded.status >= 500
      });
    }

    const isPdf =
      downloaded.contentType.startsWith('application/pdf') ||
      downloaded.lowerPath.endsWith('.pdf') ||
      verifyPdfBuffer(downloaded.buffer);

    if (isPdf) {
      if (!verifyPdfBuffer(downloaded.buffer)) {
        return res.status(422).json({
          error: 'Uploaded file does not have a valid PDF signature (%PDF-). Please export a valid PDF.',
          code: 'INVALID_PDF_FORMAT',
          retryable: false
        });
      }
      parts.push({
        inline_data: {
          mime_type: 'application/pdf',
          data: downloaded.buffer.toString('base64')
        }
      });
      parts.push({ text: promptText });
    } else if (downloaded.lowerPath.endsWith('.docx')) {
      let docxText = '';
      try {
        docxText = extractTextFromDocxNodeBuffer(downloaded.buffer);
      } catch {
        docxText = '';
      }
      if (!docxText || docxText.length < 20) {
        return res.status(422).json({
          error: 'Could not extract readable text from this DOCX file. Try converting it to PDF.',
          code: 'UNREADABLE_DOCX',
          retryable: false
        });
      }
      parts.push({
        text: `${promptText}\n\nRESUME DOCUMENT TEXT:\n${docxText.slice(0, MAX_RESUME_TEXT_CHARS)}`
      });
    } else {
      const textBody = downloaded.buffer.toString('utf8').replace(/[^\x20-\x7E\r\n]+/g, ' ').trim();
      if (textBody.length < 25) {
        return res.status(422).json({
          error: 'Unsupported document encoding. Please upload a PDF or DOCX resume.',
          code: 'UNSUPPORTED_RESUME_FILE',
          retryable: false
        });
      }
      parts.push({
        text: `${promptText}\n\nRESUME DOCUMENT TEXT:\n${textBody.slice(0, MAX_RESUME_TEXT_CHARS)}`
      });
    }
  } else if (typeof body.fileBase64 === 'string' && body.fileBase64.trim()) {
    const cleanB64 = body.fileBase64
      .trim()
      .replace(/^data:[^;]+;base64,/i, '')
      .replace(/\s+/g, '');

    let buffer;
    try {
      buffer = Buffer.from(cleanB64, 'base64');
    } catch {
      return res.status(400).json({
        error: 'Invalid base64 resume payload.',
        code: 'INVALID_BASE64',
        retryable: false
      });
    }

    if (buffer.length === 0) {
      return res.status(400).json({
        error: 'Resume PDF payload is empty.',
        code: 'EMPTY_RESUME',
        retryable: false
      });
    }

    if (buffer.length > MAX_DIRECT_PDF_BYTES) {
      return res.status(413).json({
        error: 'Direct PDF payload exceeds Vercel request size limit. Upload to Supabase Storage first and pass storagePath.',
        code: 'PAYLOAD_TOO_LARGE',
        retryable: false
      });
    }

    if (!verifyPdfBuffer(buffer)) {
      return res.status(422).json({
        error: 'Direct upload must be a valid PDF document (%PDF- header not found).',
        code: 'INVALID_PDF_FORMAT',
        retryable: false
      });
    }

    parts.push({
      inline_data: {
        mime_type: 'application/pdf',
        data: buffer.toString('base64')
      }
    });
    parts.push({ text: promptText });
  } else if (typeof body.resumeText === 'string' && body.resumeText.trim()) {
    parts.push({
      text: `${promptText}\n\nRESUME DOCUMENT TEXT:\n${body.resumeText.trim().slice(0, MAX_RESUME_TEXT_CHARS)}`
    });
  } else {
    return res.status(400).json({
      error: 'Missing resume input. Provide storagePath, resumeUrl, fileBase64, or resumeText.',
      code: 'MISSING_RESUME_INPUT',
      retryable: false
    });
  }

  const clientAbort = new AbortController();
  let clientClosed = false;
  req.on('close', () => {
    clientClosed = true;
    clientAbort.abort();
  });

  let lastResult = null;
  for (let i = 0; i < RESUME_MODELS.length; i++) {
    const model = RESUME_MODELS[i];
    const result = await callGeminiResumeModel(model, apiKey, parts, clientAbort.signal);

    if (result.ok) {
      return res.status(200).json({
        success: true,
        model: result.model,
        extracted: result.extracted
      });
    }

    if (result.aborted || clientClosed) {
      return res.end();
    }

    lastResult = { ...result, modelTried: model };
    if (!result.retryable) {
      break;
    }
  }

  if (clientClosed) return res.end();

  const statusCode =
    lastResult?.status && lastResult.status >= 400 && lastResult.status < 600
      ? lastResult.status
      : 502;

  return res.status(statusCode).json({
    error: lastResult?.error || 'Gemini failed to extract resume data.',
    code: lastResult?.code || 'GEMINI_EXTRACTION_FAILED',
    upstreamStatus: lastResult?.status || null,
    modelTried: lastResult?.modelTried || RESUME_MODELS[0],
    retryable: Boolean(lastResult?.retryable)
  });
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
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`;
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
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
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
  const url = 'https://generativelanguage.googleapis.com/v1beta/models';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { 'x-goog-api-key': apiKey },
      signal: controller.signal
    });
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
        const aFast = /flash/i.test(a) ? 1 : 0;
        const bFast = /flash/i.test(b) ? 1 : 0;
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

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      hasGeminiKey: Boolean(sanitizeValue(process.env.GEMINI_API_KEY)),
      hasSupabaseUrl: Boolean(SUPABASE_URL),
      hasSupabaseAnonKey: Boolean(SUPABASE_ANON_KEY),
      resumeModel: RESUME_MODELS[0],
      resumeFallbackModels: RESUME_MODELS.slice(1)
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed. Use GET or POST.' });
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

  // 3. Parse request body and dispatch resume analyzer action when specified
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  }

  if (body && typeof body === 'object' && body.action === 'analyze_resume') {
    return handleAnalyzeResume(req, res, body, authCheck, accessToken);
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
          .filter(part => part && part.thought !== true && typeof part.text === 'string')
          .map(part => part.text)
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
            .filter(part => part && part.thought !== true && typeof part.text === 'string')
            .map(part => part.text)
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

module.exports._internals = {
  parseGeminiResumeResponse,
  normalizeExtractedResume,
  extractStoragePathFromResumeUrl,
  verifyPdfBuffer,
  sanitizeValue,
  RESUME_MODELS
};
