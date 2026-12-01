import React, { useEffect, useMemo, useState } from 'react';
import { Linkedin, Check, X, Wand2, ExternalLink, AlertCircle } from 'lucide-react';
import { useAuth } from '../firebase/AuthContext';
import { getResumes, type ResumeData } from '../firebase/resumeService';
import { resumeToText } from '../utils/resumeText';
import { aiLinkedIn } from '../utils/ai';
import { PageHeader, Spinner, EmptyState, Meter } from '../components/ui';
import { useToast } from '../components/Toast';

/* ---------- Text built from the resume, no AI ---------- */

const headlineFrom = (r: ResumeData) => {
  const title = r.professionalTitle || r.experience[0]?.role || '';
  const company = r.experience[0]?.company;
  const skills = r.skills.slice(0, 3).map((s) => s.name).filter(Boolean);
  return [title && company ? `${title} at ${company}` : title, skills.join(', ')].filter(Boolean).join(' · ');
};

const aboutFrom = (r: ResumeData) => {
  if (r.summary?.trim()) return r.summary.trim();
  const exp = r.experience.filter((e) => e.role);
  const parts: string[] = [];
  if (exp[0]) parts.push(`I work as ${/^[aeiou]/i.test(exp[0].role) ? 'an' : 'a'} ${exp[0].role}${exp[0].company ? ` at ${exp[0].company}` : ''}.`);
  const best = exp.flatMap((e) => e.bullets).filter((b) => /\d/.test(b)).slice(0, 2);
  if (best.length) parts.push(`Recent work: ${best.map((b) => b.replace(/\.$/, '')).join('; ')}.`);
  if (r.skills.length) parts.push(`I mostly work with ${r.skills.slice(0, 6).map((s) => s.name).join(', ')}.`);
  return parts.join('\n\n');
};

const experienceFrom = (r: ResumeData) =>
  r.experience
    .filter((e) => e.role || e.company)
    .map((e) => [`${e.role}${e.company ? ` · ${e.company}` : ''}`, ...e.bullets.filter(Boolean).slice(0, 3).map((b) => `• ${b}`)].join('\n'))
    .join('\n\n');

const checksFor = (r: ResumeData) => [
  { label: 'Headline names your role', pass: !!(r.professionalTitle || r.experience[0]?.role), points: 15 },
  { label: 'About section of 100+ characters', pass: (r.summary?.length || 0) >= 100, points: 20 },
  { label: 'At least 2 roles listed', pass: r.experience.filter((e) => e.role).length >= 2, points: 20 },
  { label: 'Results with numbers in your bullets', pass: r.experience.some((e) => e.bullets.some((b) => /\d/.test(b))), points: 15 },
  { label: '10 or more skills', pass: r.skills.filter((s) => s.name).length >= 10, points: 15 },
  { label: 'Education added', pass: r.education.some((e) => e.school), points: 10 },
  { label: 'Location set', pass: !!r.location, points: 5 },
];

/* ---------- Page ---------- */

const Section = ({
  title,
  hint,
  value,
  onChange,
  rows,
  limit,
  extra,
}: {
  title: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
  rows: number;
  limit?: number;
  extra?: React.ReactNode;
}) => {
  const { showToast } = useToast();
  return (
    <section className="py-6 border-t border-neutral-900/10 first:border-t-0 first:pt-0">
      <div className="flex items-center justify-between gap-3 mb-1">
        <h2 className="text-[17px] font-medium tracking-normal">{title}</h2>
        <div className="flex items-center gap-1">
          {extra}
          <button
            onClick={() => {
              navigator.clipboard.writeText(value);
              showToast(`${title} copied`, 'success');
            }}
            className="btn-secondary h-8 px-3 text-xs"
          >
            Copy
          </button>
        </div>
      </div>
      <p className="text-sm text-neutral-500 mb-3">{hint}</p>
      <textarea className="field resize-y leading-relaxed" rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
      {limit && (
        <p className={`mt-1.5 text-right font-mono text-xs tabular ${value.length > limit ? 'text-error-500' : 'text-neutral-400'}`}>
          {value.length}/{limit}
        </p>
      )}
    </section>
  );
};

const LinkedInOptimizer: React.FC = () => {
  const { isAuthenticated, user, loading: authLoading } = useAuth();
  const [resumes, setResumes] = useState<ResumeData[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [headline, setHeadline] = useState('');
  const [about, setAbout] = useState('');
  const [experience, setExperience] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const list = await getResumes(user.uid);
        setResumes(list);
        if (list[0]?.id) setSelected(list[0].id);
      } finally {
        setLoading(false);
      }
    })();
  }, [user, authLoading]);

  const resume = resumes.find((r) => r.id === selected) || null;

  useEffect(() => {
    if (!resume) return;
    setHeadline(headlineFrom(resume));
    setAbout(aboutFrom(resume));
    setExperience(experienceFrom(resume));
    setAiError('');
  }, [resume]);

  const checks = useMemo(() => (resume ? checksFor(resume) : []), [resume]);
  const strength = checks.reduce((s, c) => s + (c.pass ? c.points : 0), 0);

  const writeWithAi = async () => {
    if (!resume) return;
    setAiBusy(true);
    setAiError('');
    try {
      const res = await aiLinkedIn(resumeToText(resume));
      if (res.headline) setHeadline(res.headline);
      if (res.about) setAbout(res.about);
    } catch (e) {
      setAiError(e instanceof Error ? e.message : 'AI request failed');
    } finally {
      setAiBusy(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex-1 flex items-center justify-center py-32 text-neutral-500">
        <Spinner className="w-5 h-5" />
      </div>
    );
  }

  const header = <PageHeader title="LinkedIn profile" description="Profile text built from a resume saved in your account. Edit it here, then paste it into LinkedIn." />;

  if (!isAuthenticated) {
    return (
      <div className="container-premium pb-24">
        {header}
        <div className="card">
          <EmptyState icon={Linkedin} title="Sign in to use your saved resumes" text="The profile text is built from a resume saved in the builder." action={<a href="/login" className="btn-primary">Sign in</a>} />
        </div>
      </div>
    );
  }

  if (!resume) {
    return (
      <div className="container-premium pb-24">
        {header}
        <div className="card">
          <EmptyState icon={Linkedin} title="No saved resume yet" text="Save a resume in the builder first, then come back to turn it into profile text." action={<a href="/templates" className="btn-primary">Open the builder</a>} />
        </div>
      </div>
    );
  }

  return (
    <div className="container-premium pb-24">
      <PageHeader
        title="LinkedIn profile"
        description="Profile text built from a resume saved in your account. Edit it here, then paste it into LinkedIn."
        actions={
          <a href="https://www.linkedin.com/in/me/" target="_blank" rel="noopener noreferrer" className="btn-secondary h-10">
            Open LinkedIn
            <ExternalLink className="w-4 h-4" strokeWidth={1.5} />
          </a>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8 items-start">
        <div className="card p-5 sm:p-6">
          {resumes.length > 1 && (
            <label className="flex items-center gap-3 pb-6 mb-6 border-b border-neutral-900/10">
              <span className="text-sm text-neutral-700 shrink-0">Resume</span>
              <select className="field max-w-xs" value={selected} onChange={(e) => setSelected(e.target.value)}>
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.fullName || 'Untitled'}{r.professionalTitle ? ` · ${r.professionalTitle}` : ''}
                  </option>
                ))}
              </select>
            </label>
          )}

          {aiError && (
            <div className="mb-6 flex items-start gap-2.5 rounded-lg bg-error-50 border border-error-200 px-3.5 py-2.5 text-sm text-error-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={1.5} />
              {aiError}
            </div>
          )}

          <Section
            title="Headline"
            hint="Shown under your name everywhere on LinkedIn. Role, specialty and one proof point work best."
            value={headline}
            onChange={setHeadline}
            rows={2}
            limit={220}
            extra={
              <button onClick={writeWithAi} disabled={aiBusy} className="btn-ghost h-8 px-2.5 text-xs">
                {aiBusy ? <Spinner className="w-3.5 h-3.5" /> : <Wand2 className="w-3.5 h-3.5" strokeWidth={1.5} />}
                Rewrite with AI
              </button>
            }
          />
          <Section title="About" hint="First person, short paragraphs. The first two lines show before “see more”." value={about} onChange={setAbout} rows={8} limit={2600} />
          <Section title="Experience" hint="Paste each block into the matching role on LinkedIn." value={experience} onChange={setExperience} rows={8} />
          <Section title="Skills" hint="LinkedIn allows up to 50. Put the ones recruiters search for first." value={resume.skills.map((s) => s.name).filter(Boolean).join(', ')} onChange={() => undefined} rows={3} />
        </div>

        <aside className="card p-5 sm:p-6 lg:sticky lg:top-24">
          <h2 className="text-[15px] font-medium tracking-normal">Profile strength</h2>
          <p className="mt-2 font-mono text-[44px] leading-none text-neutral-900 tabular">
            {strength}
            <span className="text-lg text-neutral-400">/100</span>
          </p>
          <Meter value={strength} className="mt-4" />
          <ul className="mt-5 space-y-2.5">
            {checks.map((c) => (
              <li key={c.label} className="grid grid-cols-[16px_1fr_auto] gap-2.5 text-sm items-start">
                {c.pass ? <Check className="w-4 h-4 mt-0.5 text-success-500" strokeWidth={2} /> : <X className="w-4 h-4 mt-0.5 text-error-500" strokeWidth={2} />}
                <span className={c.pass ? 'text-neutral-600' : 'text-neutral-900'}>{c.label}</span>
                <span className="font-mono text-xs text-neutral-400 tabular mt-0.5">{c.points}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 pt-5 border-t border-neutral-900/10 text-sm text-neutral-600">
            Missing items come from the resume itself. <a href="/my-resumes" className="text-neutral-900 underline underline-offset-4 decoration-neutral-900/30">Edit the resume</a> to fix them.
          </p>
        </aside>
      </div>
    </div>
  );
};

export default LinkedInOptimizer;
