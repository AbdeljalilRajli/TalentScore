/*
  Who can use what, in one place.

  Today every feature is free. To launch a paid plan later, change a feature's
  `access` here (and add the plan check in `canUse`), instead of editing each page.

  - 'anyone'   works without an account
  - 'account'  needs a free account (saving, the tracker, the dashboard)
  - 'pro'      would need a paid plan. Nothing uses it yet.
*/

export type Access = 'anyone' | 'account' | 'pro';
export type Plan = 'free' | 'pro';

export const FEATURES = {
  score: { access: 'anyone', label: 'Resume scoring' },
  pdfExport: { access: 'anyone', label: 'PDF export' },
  saveResume: { access: 'account', label: 'Saving resumes' },
  tailor: { access: 'anyone', label: 'Tailor a resume to a job' },
  aiReview: { access: 'anyone', label: 'AI review' },
  tracker: { access: 'account', label: 'Application tracker' },
  skillGaps: { access: 'account', label: 'Skill gaps across applications' },
} as const satisfies Record<string, { access: Access; label: string }>;

export type Feature = keyof typeof FEATURES;

/** Whether this visitor can use a feature right now */
export const canUse = (feature: Feature, who: { signedIn: boolean; plan?: Plan }) => {
  const access: Access = FEATURES[feature].access;
  if (access === 'anyone') return true;
  if (access === 'account') return who.signedIn;
  return who.signedIn && who.plan === 'pro';
};
