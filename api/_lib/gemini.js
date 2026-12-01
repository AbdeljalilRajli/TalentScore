// Server-side Gemini access shared by the Vercel function (api/ai.js) and the local dev server.
// The API key never reaches the browser, and prompts are built here so the endpoint
// cannot be used as a general-purpose proxy for someone else's prompts.

const API_ROOT = 'https://generativelanguage.googleapis.com/v1beta/models';

// Free-tier friendly defaults. Override with GEMINI_MODEL / GEMINI_FALLBACK_MODEL.
const primaryModel = () => process.env.GEMINI_MODEL || 'gemini-flash-latest';
const fallbackModel = () => process.env.GEMINI_FALLBACK_MODEL || 'gemini-flash-lite-latest';

const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT || 25);

const MAX_RESUME = 6000;
const MAX_JOB = 4000;

const clip = (s, n) => String(s || '').replace(/\s+\n/g, '\n').trim().slice(0, n);

const RULES =
  'You are a senior recruiter reviewing a resume for one specific job. Be direct and specific. ' +
  'Never invent experience, employers, numbers or skills the candidate does not show, ' +
  'and do not add claims about scale, traffic, seniority or impact the resume does not state. ' +
  'If something is missing, say how to add it only if the candidate plausibly has it.';

// ---------- Prompts ----------

const TASKS = {
  review: {
    json: true,
    needs: ['resume', 'job'],
    build: ({ resume, job }) => `${RULES}

RESUME:
${resume}

JOB POST:
${job}

Return JSON with this exact shape:
{
  "verdict": "one or two sentences on how well this resume fits this job and the single biggest gap",
  "missing": [{ "keyword": "term from the job post", "where": "which resume section to add it to", "example": "one resume line that would cover it, only if the resume suggests the candidate has this" }],
  "rewrites": [{ "before": "an existing bullet copied from the resume", "after": "the rewritten bullet", "why": "short reason" }],
  "fixes": ["specific structure or ATS fix"]
}
Rules: at most 6 missing, at most 5 rewrites, at most 4 fixes. Rewrites keep the original facts and numbers, start with a strong verb and work in keywords from the job post when true.`,
  },

  cover_letter: {
    json: false,
    needs: ['resume', 'job'],
    build: ({ resume, job, tone }) => `${RULES}

RESUME:
${resume}

JOB POST:
${job}

Write a cover letter for this job. Tone: ${tone || 'professional and warm'}.
- Open with why this role and company, using details from the job post, not a generic line
- Two short paragraphs connecting two or three real achievements from the resume to what the job asks for
- Close with a plain call to action
- 230 to 320 words, plain text, no markdown, no placeholders like [Company] when the name is in the job post, no signature block`,
  },

  interview: {
    json: true,
    needs: ['resume', 'job'],
    build: ({ resume, job }) => `${RULES}

RESUME:
${resume}

JOB POST:
${job}

Write 8 interview questions this employer is likely to ask this candidate, mixing role-specific, technical and behavioral questions.
Return JSON: { "questions": [{ "question": "...", "why": "what the interviewer is testing", "answer": "a short answer outline that uses the candidate's real experience from the resume" }] }`,
  },

  summary: {
    json: false,
    needs: ['resume', 'job'],
    build: ({ resume, job }) => `${RULES}

RESUME:
${resume}

JOB POST:
${job}

Write a 3 to 4 line professional summary for the top of this resume, tailored to the job post. Plain text, no markdown, no first person pronouns.`,
  },

  parse_resume: {
    json: true,
    needs: ['resume'],
    build: ({ resume }) => `Extract this resume into structured data. Copy text faithfully, do not rewrite or invent anything. Use empty strings for missing fields.

RESUME:
${resume}

Return JSON:
{
  "fullName": "", "professionalTitle": "", "email": "", "phone": "", "location": "", "linkedin": "", "website": "",
  "summary": "",
  "experience": [{ "company": "", "role": "", "startDate": "", "endDate": "", "bullets": [""] }],
  "education": [{ "school": "", "degree": "", "graduationDate": "", "description": "" }],
  "skills": [""],
  "projects": [{ "name": "", "description": "", "link": "" }],
  "certifications": [{ "name": "", "issuer": "", "date": "" }]
}`,
  },

  linkedin: {
    json: true,
    needs: ['resume'],
    build: ({ resume }) => `${RULES}

RESUME:
${resume}

Write LinkedIn profile text from this resume.
Return JSON: { "headline": "under 220 characters, role plus specialty plus proof", "about": "3 short paragraphs in first person, 120 to 200 words, no buzzwords" }`,
  },
};

// ---------- Rate limit (best effort, per server instance) ----------

const hits = new Map();
const today = () => new Date().toISOString().slice(0, 10);

const usedToday = (clientId) => hits.get(`${today()}:${clientId}`) || 0;

/** Whether this client still has AI requests left today. Does not use one up. */
export const checkLimit = (clientId) => {
  const n = usedToday(clientId);
  return { ok: n < DAILY_LIMIT, remaining: Math.max(0, DAILY_LIMIT - n) };
};

/** Uses up one request. Called only after the model has answered. */
const recordHit = (clientId) => {
  const n = usedToday(clientId) + 1;
  hits.set(`${today()}:${clientId}`, n);
  if (hits.size > 5000) {
    for (const k of hits.keys()) if (!k.startsWith(today())) hits.delete(k);
  }
  return Math.max(0, DAILY_LIMIT - n);
};

// ---------- Gemini call ----------

class AiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** One model call, given up on after timeoutMs so a stalled request never hangs the page */
const callModel = async (model, prompt, json, timeoutMs) => {
  const key = process.env.GEMINI_API_KEY;
  let res;
  try {
    res = await fetch(`${API_ROOT}/${model}:generateContent`, {
    signal: AbortSignal.timeout(timeoutMs),
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: json ? 0.4 : 0.7,
        // Gemini 3 models think before answering and those tokens count here, so leave room for both
        maxOutputTokens: 8192,
        ...(json ? { responseMimeType: 'application/json' } : {}),
      },
    }),
  });
  } catch (e) {
    if (e?.name === 'TimeoutError' || e?.name === 'AbortError') throw new AiError('The model took too long to answer', 504);
    throw new AiError('Could not reach the AI service', 502);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new AiError(data?.error?.message || `Gemini error ${res.status}`, res.status);
  }
  const candidate = data?.candidates?.[0];
  const text = candidate?.content?.parts?.map((p) => p.text || '').join('') || '';
  // A cut-off answer would be broken JSON or half a letter: treat it as a failure so the next model is tried
  if (candidate?.finishReason === 'MAX_TOKENS') throw new AiError('The answer was cut off', 502);
  if (!text.trim()) throw new AiError('The model returned an empty answer', 502);
  return text.trim();
};

/** Checks the request and builds the prompt. Throws for anything that should not reach the model. */
const prepareTask = ({ task, resume, job, tone }) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new AiError('AI is not configured yet. Add GEMINI_API_KEY to the server environment.', 503);
  }
  const def = TASKS[task];
  if (!def) throw new AiError('Unknown task', 400);

  const input = { resume: clip(resume, MAX_RESUME), job: clip(job, MAX_JOB), tone: clip(tone, 40) };
  for (const need of def.needs) {
    if (input[need].length < 40) throw new AiError(`Missing ${need === 'job' ? 'job post' : 'resume'} text`, 400);
  }
  return { def, prompt: def.build(input) };
};

// The whole request has to finish inside the hosting time limit (60s on Vercel, set in vercel.json)
const TOTAL_BUDGET_MS = 55000;
const ATTEMPT_MS = 25000;

const generate = async ({ def, prompt }) => {
  // Primary model, one retry on rate limit or overload, then the lighter fallback model.
  const attempts = [primaryModel(), primaryModel(), fallbackModel()];
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  let lastErr;
  for (let i = 0; i < attempts.length; i += 1) {
    const left = deadline - Date.now();
    if (left < 4000) break;
    try {
      const text = await callModel(attempts[i], prompt, def.json, Math.min(ATTEMPT_MS, left - 500));
      if (!def.json) return { text };
      try {
        return { data: JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '')) };
      } catch {
        throw new AiError('The model returned malformed data', 502);
      }
    } catch (e) {
      lastErr = e;
      const retryable = e.status === 429 || e.status === 503 || e.status === 500 || e.status === 502 || e.status === 504;
      if (!retryable) break;
      // A model that timed out will likely time out again, so go straight to the fallback
      if (e.status === 504 && i === 0) i = 1;
      else if (i === 0) await sleep(1500);
    }
  }
  if (!lastErr || lastErr.status === 504) {
    throw new AiError('The AI is busy right now and did not answer in time. Try again in a minute.', 504);
  }
  if (lastErr?.status === 429) {
    throw new AiError('The free AI quota is used up for now. Try again in a minute, or tomorrow if it keeps happening.', 429);
  }
  throw lastErr || new AiError('AI request failed', 500);
};

export const runTask = async (body) => generate(prepareTask(body));

// Shared request handler for Vercel and Express.
// A request counts toward the daily limit only once the model has answered:
// invalid requests and failed calls never use one up.
export const handleAiRequest = async (body, clientId) => {
  const id = clientId || 'anon';
  try {
    const task = prepareTask(body || {});
    if (!checkLimit(id).ok) {
      return { status: 429, json: { error: `You reached today's limit of ${DAILY_LIMIT} AI requests. It resets at midnight UTC.` } };
    }
    const out = await generate(task);
    return { status: 200, json: { ...out, remaining: recordHit(id) } };
  } catch (e) {
    return { status: e.status || 500, json: { error: e.message || 'AI request failed' } };
  }
};
