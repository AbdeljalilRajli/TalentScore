// Browser client for /api/ai. The Gemini key lives on the server only.
// Answers are cached per task + input, so repeating a request costs no quota.

export type AiTask = 'review' | 'cover_letter' | 'interview' | 'summary' | 'parse_resume' | 'linkedin';

export interface ReviewResult {
  verdict: string;
  missing: Array<{ keyword: string; where: string; example?: string }>;
  rewrites: Array<{ before: string; after: string; why: string }>;
  fixes: string[];
}

export interface InterviewResult {
  questions: Array<{ question: string; why: string; answer: string }>;
}

export interface LinkedInResult {
  headline: string;
  about: string;
}

export interface ParsedResume {
  fullName: string;
  professionalTitle: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  website: string;
  summary: string;
  experience: Array<{ company: string; role: string; startDate: string; endDate: string; bullets: string[] }>;
  education: Array<{ school: string; degree: string; graduationDate: string; description: string }>;
  skills: string[];
  projects: Array<{ name: string; description: string; link: string }>;
  certifications: Array<{ name: string; issuer: string; date: string }>;
}

interface AiInput {
  resume?: string;
  job?: string;
  tone?: string;
}

const CACHE_KEY = 'ts_ai_cache_v1';
const CACHE_MAX = 30;

const hash = (s: string) => {
  let h = 5381;
  for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
};

type CacheEntry = { k: string; v: unknown; t: number };

const readCache = (): CacheEntry[] => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
  } catch {
    return [];
  }
};

const writeCache = (entries: CacheEntry[]) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(entries.slice(-CACHE_MAX)));
  } catch {
    // Storage full or blocked: caching is optional
  }
};

export const cacheKey = (task: AiTask, input: AiInput) =>
  hash(`${task}|${input.tone || ''}|${(input.resume || '').trim()}|${(input.job || '').trim()}`);

export const getCached = <T>(task: AiTask, input: AiInput): T | null => {
  const k = cacheKey(task, input);
  const hit = readCache().find((e) => e.k === k);
  return hit ? (hit.v as T) : null;
};

const request = async (task: AiTask, input: AiInput, { fresh = false } = {}) => {
  const k = cacheKey(task, input);
  if (!fresh) {
    const hit = readCache().find((e) => e.k === k);
    if (hit) return hit.v;
  }

  let res: Response;
  try {
    res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task, ...input }),
      // The server gives up at 55s; this only catches a connection that never answers
      signal: AbortSignal.timeout(70000),
    });
  } catch (e) {
    if ((e as Error)?.name === 'TimeoutError') throw new Error('The AI took too long to answer. Try again in a minute.');
    throw new Error('Could not reach the AI service. Check your connection and try again.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 404) throw new Error('The AI service is not running. Start the app with npm run dev.');
    throw new Error(data?.error || `AI request failed (${res.status})`);
  }

  const value = data.data ?? data.text;
  writeCache([...readCache().filter((e) => e.k !== k), { k, v: value, t: Date.now() }]);
  return value;
};

export const aiReview = (resume: string, job: string, opts?: { fresh?: boolean }) =>
  request('review', { resume, job }, opts) as Promise<ReviewResult>;

export const aiCoverLetter = (resume: string, job: string, tone?: string, opts?: { fresh?: boolean }) =>
  request('cover_letter', { resume, job, tone }, opts) as Promise<string>;

export const aiInterview = (resume: string, job: string, opts?: { fresh?: boolean }) =>
  request('interview', { resume, job }, opts) as Promise<InterviewResult>;

export const aiSummary = (resume: string, job: string, opts?: { fresh?: boolean }) =>
  request('summary', { resume, job }, opts) as Promise<string>;

export const aiParseResume = (resume: string) => request('parse_resume', { resume }) as Promise<ParsedResume>;

export const aiLinkedIn = (resume: string, opts?: { fresh?: boolean }) =>
  request('linkedin', { resume }, opts) as Promise<LinkedInResult>;
