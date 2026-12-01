import { analyzeResume, type Importance } from './analysis';

export interface GapJob {
  id: string;
  company: string;
  role: string;
  importance: Importance;
}

export interface SkillGap {
  term: string;
  /** Jobs that ask for it and the resume does not cover */
  jobs: GapJob[];
  /** How many of those jobs list it as required */
  required: number;
}

interface AppLike {
  id?: string;
  company: string;
  role: string;
  jobDescription?: string;
  resumeText?: string;
}

/**
  Skills that come up missing again and again across saved applications.
  Each job post is compared with `resume` when given (the latest saved resume),
  otherwise with the resume text saved alongside that application.
*/
export const findSkillGaps = (apps: AppLike[], resume?: string) => {
  const gaps = new Map<string, SkillGap>();
  let compared = 0;

  for (const a of apps) {
    const text = resume || a.resumeText;
    if (!a.id || !a.jobDescription || !text) continue;
    const result = analyzeResume(text, a.jobDescription);
    if (!result.isValidResume) continue;
    compared += 1;
    for (const r of result.requirements) {
      if (r.matched || r.kind !== 'skill') continue;
      const g = gaps.get(r.term) ?? { term: r.term, jobs: [], required: 0 };
      g.jobs.push({ id: a.id, company: a.company, role: a.role, importance: r.importance });
      if (r.importance === 'required') g.required += 1;
      gaps.set(r.term, g);
    }
  }

  const list = [...gaps.values()]
    // A pattern needs at least two jobs, unless only one could be compared
    .filter((g) => g.jobs.length >= (compared > 1 ? 2 : 1))
    .sort((x, y) => y.jobs.length - x.jobs.length || y.required - x.required || x.term.localeCompare(y.term));

  return { gaps: list, compared };
};
