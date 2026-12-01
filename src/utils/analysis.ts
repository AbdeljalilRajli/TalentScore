// Resume vs job post scoring. Runs in the browser, no AI involved.

import { SKILLS, findSkills, matchSkill, termRegex } from './skills';

export type Importance = 'required' | 'preferred' | 'mentioned';

export interface Requirement {
  term: string;
  kind: 'skill' | 'phrase';
  category: string;
  importance: Importance;
  matched: boolean;
  /** The exact text found in the resume, used for highlighting */
  matchText?: string;
  /** Resume line that covers this requirement */
  evidence?: string;
  /** The exact text found in the job post, used to mark the requirement there */
  jobText?: string;
}

export interface Check {
  id: string;
  label: string;
  pass: boolean;
  detail: string;
  weight: number;
}

export interface AnalysisResult {
  isValidResume: boolean;
  error?: string;
  score: number;
  breakdown: { keywords: number; roleFit: number; impact: number; structure: number };
  jobTitle: string;
  requirements: Requirement[];
  checks: Check[];
  suggestions: string[];
  stats: {
    words: number;
    bullets: number;
    quantified: number;
    weakPhrases: string[];
    yearsResume: number | null;
    yearsRequired: number | null;
  };
}

// ---------- Text helpers ----------

const clamp = (n: number, a = 0, b = 100) => Math.max(a, Math.min(b, n));

const lines = (text: string) =>
  text
    .split(/\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

const STOP = new Set(
  `a about above after again against all also am an and any are as at be because been before being below between both but by can
could did do does doing down during each etc every few for from further had has have having he her here hers him his how i if in into is
it its itself just me more most my no nor not now of off on once only or other our ours out over own same she should so some such than that
the their them then there these they this those through to too under until up very was we were what when where which while who whom why will
with would you your yours yourself ourselves able across along already always among another around based become becomes best better
day days per via within without well using use used make makes made way ways new including include includes like e.g i.e ie eg`.split(/\s+/)
);

// Job post filler that is never a real requirement.
const GENERIC = new Set(
  `experience experiences years year strong excellent good great proven ability abilities skills skill knowledge understanding
work working job role roles position team teams company candidate candidates applicant opportunity opportunities environment
responsibilities responsibility requirements requirement qualifications qualification preferred required plus bonus nice must
looking seeking join help helping support supporting ensure ensuring provide providing develop developing build building manage
managing create creating drive driving deliver delivering lead leading own owning partner partnering closely highly fast-paced fast
paced dynamic passionate motivated self-starter detail-oriented level senior junior mid lead principal staff head manager director
apply application benefits salary competitive offer offering culture mission values equal employer opportunity gender race religion
disability veteran status location hybrid office remote full-time part-time contract time full part based world class leading
global international people customers clients users business businesses products product services service solutions solution
day-to-day daily weekly across multiple various wide range key core high quality impact impactful growth growing scale scaling
familiarity familiar proficiency proficient hands-on hands demonstrated track record background degree related field equivalent
minimum least etc us we our you your they ideal ideally successful success`.split(/\s+/)
);

const PREFERRED_CUES = /(nice to have|bonus|preferred|a plus|is a plus|desirable|ideally|good to have|advantage)/i;
const REQUIRED_CUES = /(required|requirements|must|minimum|qualifications|you have|you bring|what we.re looking for|essential|need to)/i;

const ACTION_VERBS = new Set(
  `led built launched designed developed created shipped delivered drove grew increased reduced cut improved optimized automated
managed owned scaled implemented introduced established negotiated secured won closed generated saved streamlined architected
redesigned migrated mentored coached trained hired analyzed researched defined spearheaded coordinated organized produced wrote
published presented resolved transformed restructured accelerated achieved exceeded expanded consolidated directed oversaw
founded initiated pioneered piloted engineered refactored deployed integrated maintained supported tested validated audited
forecast forecasted modeled modelled planned prioritized partnered collaborated facilitated advised consulted sold sourced
recruited onboarded`.split(/\s+/)
);

const WEAK_PHRASES = ['responsible for', 'duties included', 'duties include', 'worked on', 'helped with', 'assisted with', 'tasked with', 'involved in'];

// ---------- Job post parsing ----------

/**
  Skills listed as alternatives on one line, like "Jest, Playwright or Cypress" or "AWS/GCP".
  Plain lists ("React, TypeScript and Node") are not alternatives: every item counts.
*/
const alternativeGroups = (jobLines: string[], skills: Array<{ name: string; aliases: string[] }>) => {
  const groups: string[][] = [];
  for (const line of jobLines) {
    const hits: Array<{ name: string; start: number; end: number }> = [];
    for (const s of skills) {
      for (const a of s.aliases) {
        const m = termRegex(a).exec(line);
        if (m) {
          hits.push({ name: s.name, start: m.index, end: m.index + m[0].length });
          break;
        }
      }
    }
    hits.sort((x, y) => x.start - y.start);
    let run = hits.slice(0, 1);
    let hasOr = false;
    const flush = () => {
      if (run.length > 1 && hasOr) groups.push(run.map((h) => h.name));
    };
    for (let i = 1; i < hits.length; i += 1) {
      const gap = line.slice(hits[i - 1].end, hits[i].start);
      if (/^\s*(,|\/|,?\s*or|,?\s*ou)\s*$/i.test(gap)) {
        run.push(hits[i]);
        if (/\/|\bor\b|\bou\b/i.test(gap)) hasOr = true;
      } else {
        flush();
        run = [hits[i]];
        hasOr = false;
      }
    }
    flush();
  }
  return groups;
};

const guessJobTitle = (job: string) => {
  const first = lines(job).find((l) => l.length > 3 && l.length < 90 && !/^(about|company|we are|who we are)/i.test(l));
  return (first || '').replace(/^(job title|position|role)\s*[:-]\s*/i, '').trim();
};

const yearsRequired = (job: string): number | null => {
  const m = job.match(/(\d{1,2})\s*\+?\s*(?:-\s*\d{1,2}\s*)?(?:years?|yrs?)(?:\s+of)?(?:\s+\w+){0,4}\s+experience/i);
  return m ? Number(m[1]) : null;
};

// Importance of a term: look at the section and the line it appears in.
const importanceFor = (term: string, jobLines: string[]): Importance => {
  const re = termRegex(term);
  let section: Importance = 'mentioned';
  let found: Importance | null = null;
  let count = 0;
  for (const line of jobLines) {
    const isHeading = line.length < 60 && !/[.,;]$/.test(line);
    if (isHeading) {
      if (PREFERRED_CUES.test(line)) section = 'preferred';
      else if (REQUIRED_CUES.test(line)) section = 'required';
    }
    if (re.test(line)) {
      count += 1;
      const lineLevel: Importance = PREFERRED_CUES.test(line) ? 'preferred' : REQUIRED_CUES.test(line) ? 'required' : section;
      if (found === null || lineLevel === 'required') found = lineLevel;
    }
  }
  if (found === 'mentioned' && count >= 2) return 'required';
  return found ?? 'mentioned';
};

// Repeated multi-word phrases and capitalized tool names that the dictionary does not know.
const extraPhrases = (job: string, known: Set<string>): string[] => {
  const out = new Map<string, number>();

  // Brand-shaped tool names the dictionary does not know, like "HubSpot", "NetSuite" or "GA4".
  // Plain capitalized words are skipped: they are usually the employer's name or a sentence start.
  for (const line of lines(job)) {
    for (const raw of line.split(/\s+/)) {
      const w = raw.replace(/[^A-Za-z0-9+#.]/g, '').replace(/\.$/, '');
      const brandLike = /^[A-Z][a-z]+[A-Z][A-Za-z]*$/.test(w) || /^[A-Za-z]{2,}\d+$/.test(w);
      if (brandLike && !known.has(w.toLowerCase())) out.set(w, (out.get(w) ?? 0) + 1);
    }
  }

  // Repeated two and three word phrases
  const tokens = job
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+#.\-\s]/gu, ' ') // keep accented letters, so "expérience" stays one word
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ''))
    .filter(Boolean);
  for (const n of [3, 2]) {
    for (let i = 0; i + n <= tokens.length; i += 1) {
      const gram = tokens.slice(i, i + n);
      if (gram.some((t) => STOP.has(t) || t.length < 3 || /^\d+$/.test(t))) continue;
      if (gram.filter((t) => GENERIC.has(t)).length > 0) continue;
      const p = gram.join(' ');
      out.set(p, (out.get(p) ?? 0) + 1);
    }
  }

  return Array.from(out.entries())
    // skip phrases the dictionary already covers word by word, like "b2b saas"
    .filter(([p, c]) => c >= 2 && !known.has(p.toLowerCase()) && !p.toLowerCase().split(' ').every((w) => known.has(w)))
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .map(([p]) => p)
    // drop phrases contained in a longer kept phrase
    .filter((p, i, arr) => !arr.slice(0, i).some((q) => q.toLowerCase().includes(p.toLowerCase())))
    .slice(0, 8);
};

// ---------- Resume parsing ----------

const SECTION_PATTERNS: Record<string, RegExp> = {
  experience: /^(work |professional )?(experience|employment|work history|career history)\b|^exp[ée]rience/i,
  education: /^(education|academic|qualifications|formation)\b/i,
  skills: /^(skills|technical skills|core skills|competencies|technologies|tools|comp[ée]tences)\b/i,
  summary: /^(summary|profile|about|professional summary|objective|profil)\b/i,
};

const findSections = (resumeLines: string[]) => {
  const found: Record<string, boolean> = {};
  for (const l of resumeLines) {
    if (l.length > 40) continue;
    for (const [k, re] of Object.entries(SECTION_PATTERNS)) if (re.test(l)) found[k] = true;
  }
  return found;
};

const isBullet = (l: string) => /^[•\-–▪●◦*·]\s*/.test(l) || (l.length > 40 && ACTION_VERBS.has(l.split(/\s+/)[0]?.toLowerCase()));

const EDU_LINE = /(university|universit[eé]|college|school|[ée]cole|institute|bachelor|master|degree|diploma|dipl[oô]me|\bb\.?sc\b|\bm\.?sc\b|\bba\b|\bbs\b|\bma\b|\bmba\b|\bphd\b|licence)/i;

const estimateYears = (resume: string): number | null => {
  const now = new Date().getFullYear();
  // Ignore date ranges on education lines so study years do not count as experience
  const workText = lines(resume).filter((l) => !EDU_LINE.test(l)).join('\n');
  const ranges = [
    ...workText.matchAll(
      /((?:19|20)\d{2})\s*(?:[–—-]|to)\s*((?:19|20)\d{2}|present|current|now|aujourd.hui|today)/gi
    ),
  ];
  if (!ranges.length) return null;
  let min = now;
  let max = 0;
  for (const r of ranges) {
    const a = Number(r[1]);
    const b = /\d/.test(r[2]) ? Number(r[2]) : now;
    if (a <= b && b <= now + 1) {
      min = Math.min(min, a);
      max = Math.max(max, b);
    }
  }
  return max > 0 ? Math.max(0, max - min) : null;
};

// ---------- Main ----------

const invalid = (error: string): AnalysisResult => ({
  isValidResume: false,
  error,
  score: 0,
  breakdown: { keywords: 0, roleFit: 0, impact: 0, structure: 0 },
  jobTitle: '',
  requirements: [],
  checks: [],
  suggestions: [],
  stats: { words: 0, bullets: 0, quantified: 0, weakPhrases: [], yearsResume: null, yearsRequired: null },
});

export const analyzeResume = (resume: string, job: string): AnalysisResult => {
  const resumeText = resume.trim();
  const jobText = job.trim();
  const words = resumeText.split(/\s+/).filter(Boolean).length;

  if (words < 40) {
    return invalid('There is too little text to score. If you uploaded a PDF it may be a scanned image: paste the text instead.');
  }
  const resumeLines = lines(resumeText);
  const sections = findSections(resumeLines);
  const hasDates = /(19|20)\d{2}/.test(resumeText);
  if (!sections.experience && !sections.education && !sections.skills && !hasDates) {
    return invalid('This does not look like a resume: no experience, education or skills section and no dates were found.');
  }
  if (jobText.split(/\s+/).length < 25) {
    return invalid('The job post is too short. Paste the full post, including the requirements.');
  }

  const jobLines = lines(jobText);

  // Requirements from the dictionary
  const jobSkills = findSkills(jobText);
  const known = new Set(SKILLS.flatMap((s) => s.aliases));
  const requirements: Requirement[] = jobSkills.map((s) => {
    const matchText = matchSkill(s, resumeText);
    const evidence = matchText ? resumeLines.find((l) => termRegex(matchText).test(l)) : undefined;
    const jobAlias = s.aliases.find((a) => termRegex(a).test(jobText));
    return {
      term: s.name,
      kind: 'skill',
      category: s.category,
      importance: importanceFor(jobAlias || s.name, jobLines),
      matched: !!matchText,
      matchText: matchText ?? undefined,
      jobText: jobAlias ? jobText.match(termRegex(jobAlias))?.[0] : undefined,
      evidence,
    };
  });

  // Alternatives: one covered item satisfies the group, otherwise the group is one requirement
  const drop = new Set<string>();
  for (const group of alternativeGroups(jobLines, jobSkills)) {
    const members = requirements.filter((r) => group.includes(r.term) && !drop.has(r.term));
    if (members.length < 2) continue;
    const hit = members.find((m) => m.matched);
    if (hit) {
      members.filter((m) => m !== hit).forEach((m) => drop.add(m.term));
    } else {
      const [first, ...rest] = members;
      rest.forEach((m) => drop.add(m.term));
      first.term = members.map((m) => m.term).join(' or ');
    }
  }
  for (let i = requirements.length - 1; i >= 0; i -= 1) if (drop.has(requirements[i].term)) requirements.splice(i, 1);

  // Extra phrases the dictionary does not know. The job title is scored under role fit, so it is skipped here.
  const titleLower = guessJobTitle(jobText).toLowerCase();
  for (const p of extraPhrases(jobText, known)) {
    if (titleLower.includes(p.toLowerCase())) continue;
    const re = termRegex(p);
    const m = resumeText.match(re);
    requirements.push({
      term: p,
      kind: 'phrase',
      category: 'other',
      importance: importanceFor(p, jobLines),
      matched: !!m,
      matchText: m?.[0],
      jobText: jobText.match(re)?.[0],
      evidence: m ? resumeLines.find((l) => re.test(l)) : undefined,
    });
  }

  // Without anything to look for, any score would be made up
  if (!requirements.length) {
    return invalid('No skills, tools or requirements could be found in this job post. Paste the full post, including the requirements section.');
  }

  // Soft skills count less unless the post leans on them
  const weightOf = (r: Requirement) =>
    (r.importance === 'required' ? 3 : r.importance === 'preferred' ? 1 : 2) * (r.category === 'soft' ? 0.5 : 1);

  const order: Record<Importance, number> = { required: 0, mentioned: 1, preferred: 2 };
  requirements.sort((a, b) => order[a.importance] - order[b.importance] || Number(a.matched) - Number(b.matched));

  const total = requirements.reduce((s, r) => s + weightOf(r), 0);
  const got = requirements.filter((r) => r.matched).reduce((s, r) => s + weightOf(r), 0);
  const keywords = total > 0 ? Math.round((got / total) * 100) : 50;

  // Role fit: title words and years of experience
  const jobTitle = guessJobTitle(jobText);
  const titleWords = jobTitle
    .toLowerCase()
    .split(/[^\p{L}\p{N}+#]+/u)
    .filter((w) => w.length > 2 && !STOP.has(w) && !['senior', 'junior', 'lead', 'remote', 'hybrid', 'mid', 'level', 'the'].includes(w));
  const titleHits = titleWords.filter((w) => termRegex(w).test(resumeText)).length;
  const titleScore = titleWords.length ? (titleHits / titleWords.length) * 100 : 70;
  const yrsReq = yearsRequired(jobText);
  const yrsRes = estimateYears(resumeText);
  let yearsScore = 75;
  if (yrsReq !== null && yrsRes !== null) yearsScore = yrsRes >= yrsReq ? 100 : clamp(100 - (yrsReq - yrsRes) * 20, 20, 100);
  const roleFit = Math.round(titleScore * 0.6 + yearsScore * 0.4);

  // Impact: quantified bullets, action verbs, weak phrases
  const bullets = resumeLines.filter(isBullet);
  const bulletPool = bullets.length >= 3 ? bullets : resumeLines.filter((l) => l.length > 50);
  const quantified = bulletPool.filter((l) => /\d/.test(l.replace(/(19|20)\d{2}/g, '')) || /%|\$|€|£/.test(l)).length;
  const verbStarts = bulletPool.filter((l) => ACTION_VERBS.has(l.replace(/^[•\-–▪●◦*·]\s*/, '').split(/\s+/)[0]?.toLowerCase())).length;
  const lower = resumeText.toLowerCase();
  const weakPhrases = WEAK_PHRASES.filter((p) => lower.includes(p));
  const qRatio = bulletPool.length ? quantified / bulletPool.length : 0;
  const vRatio = bulletPool.length ? verbStarts / bulletPool.length : 0;
  const impact = Math.round(clamp(qRatio * 100 * 0.6 + vRatio * 100 * 0.4 + (qRatio >= 0.4 ? 10 : 0) - weakPhrases.length * 6));

  // Structure checks that matter to applicant tracking systems and recruiters
  const email = /[\w.+-]+@[\w-]+\.[\w.]+/.test(resumeText);
  const phone = /(\+?\d[\d\s().-]{7,}\d)/.test(resumeText);
  const link = /(linkedin\.com|github\.com|behance\.net|dribbble\.com|https?:\/\/|www\.)/i.test(resumeText);
  const firstPerson = (resumeText.match(/\b(I|my|me)\b/g) || []).length;
  const junk = (resumeText.match(/[�□]/g) || []).length;

  const checks: Check[] = [
    { id: 'email', label: 'Email address', pass: email, weight: 3, detail: email ? 'Found' : 'Add an email address near your name' },
    { id: 'phone', label: 'Phone number', pass: phone, weight: 2, detail: phone ? 'Found' : 'Add a phone number with country code' },
    { id: 'link', label: 'LinkedIn or portfolio link', pass: link, weight: 1, detail: link ? 'Found' : 'Add your LinkedIn URL or a portfolio link' },
    {
      id: 'sections',
      label: 'Standard section headings',
      pass: !!(sections.experience && sections.education && sections.skills),
      weight: 3,
      detail:
        sections.experience && sections.education && sections.skills
          ? 'Experience, Education and Skills found'
          : `Missing: ${['experience', 'education', 'skills'].filter((s) => !sections[s]).map((s) => s[0].toUpperCase() + s.slice(1)).join(', ')}. Use plain headings so parsers can find them`,
    },
    { id: 'dates', label: 'Dates on roles', pass: hasDates, weight: 2, detail: hasDates ? 'Found' : 'Add start and end dates to each role' },
    {
      id: 'length',
      label: 'Length',
      pass: words >= 250 && words <= 1100,
      weight: 1,
      detail: words < 250 ? `${words} words, which is thin. Most resumes land between 400 and 800` : words > 1100 ? `${words} words. Cut to the roles and results that matter for this job` : `${words} words`,
    },
    {
      id: 'quantified',
      label: 'Results with numbers',
      pass: qRatio >= 0.3,
      weight: 2,
      detail: `${quantified} of ${bulletPool.length} bullets include a number`,
    },
    {
      id: 'weak',
      label: 'No passive phrasing',
      pass: weakPhrases.length === 0,
      weight: 1,
      detail: weakPhrases.length ? `Found "${weakPhrases.join('", "')}". Start with what you did instead` : 'None found',
    },
    {
      id: 'person',
      label: 'No first person',
      pass: firstPerson <= 2,
      weight: 1,
      detail: firstPerson <= 2 ? 'None found' : `"I" or "my" used ${firstPerson} times. Resumes usually drop the pronoun`,
    },
    {
      id: 'clean',
      label: 'Text reads cleanly',
      pass: junk === 0,
      weight: 2,
      detail: junk === 0 ? 'No unreadable characters' : 'Some characters could not be read. Tables, icons or special fonts may confuse ATS parsers',
    },
  ];

  const checkTotal = checks.reduce((s, c) => s + c.weight, 0);
  const structure = Math.round((checks.filter((c) => c.pass).reduce((s, c) => s + c.weight, 0) / checkTotal) * 100);

  const score = Math.round(keywords * 0.45 + roleFit * 0.2 + impact * 0.15 + structure * 0.2);

  // Suggestions in order of what moves the score most
  const suggestions: string[] = [];
  const missingRequired = requirements.filter((r) => !r.matched && r.importance === 'required');
  const missingOther = requirements.filter((r) => !r.matched && r.importance !== 'required');
  if (missingRequired.length) {
    suggestions.push(
      `The post asks for ${missingRequired.slice(0, 3).map((r) => r.term).join(', ')}${missingRequired.length > 3 ? ` and ${missingRequired.length - 3} more` : ''}. If you have this experience, name it in a bullet or your skills section`
    );
  }
  if (titleWords.length && titleHits < titleWords.length && jobTitle) {
    suggestions.push(`Your resume does not use the job title "${jobTitle}". Mirror it in your headline or summary if it fits your experience`);
  }
  if (yrsReq !== null && yrsRes !== null && yrsRes < yrsReq) {
    suggestions.push(`The post asks for ${yrsReq}+ years and your dates show about ${yrsRes}. Lead with the most relevant work to close that gap`);
  }
  if (qRatio < 0.3) suggestions.push('Add numbers to more bullets: team size, users, revenue, time saved or percentages');
  if (weakPhrases.length) suggestions.push(`Replace "${weakPhrases[0]}" with an action verb that says what you did`);
  for (const c of checks) if (!c.pass && c.weight >= 2 && !['quantified', 'weak'].includes(c.id)) suggestions.push(c.detail);
  if (!missingRequired.length && missingOther.length) {
    suggestions.push(`Nice to have and still missing: ${missingOther.slice(0, 3).map((r) => r.term).join(', ')}`);
  }

  return {
    isValidResume: true,
    score: clamp(score),
    breakdown: { keywords, roleFit, impact, structure },
    jobTitle,
    requirements,
    checks,
    suggestions: suggestions.slice(0, 6),
    stats: { words, bullets: bulletPool.length, quantified, weakPhrases, yearsResume: yrsRes, yearsRequired: yrsReq },
  };
};

/** The label shown next to a score */
export const scoreWord = (score: number) =>
  score >= 80 ? 'Strong match' : score >= 65 ? 'Good match' : score >= 45 ? 'Partial match' : 'Weak match';
