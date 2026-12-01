import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BellRing, Check, ChevronDown, Clock, FileText, LayoutDashboard, PenLine, Plus } from 'lucide-react';
import { useAuth } from '../firebase/AuthContext';
import { getApplications, updateApplication, type JobApplication } from '../firebase/trackerService';
import { getResumes, type ResumeData } from '../firebase/resumeService';
import { listLetters, type SavedLetter } from '../firebase/coverLetterService';
import { resumeToText } from '../utils/resumeText';
import { findSkillGaps, type SkillGap } from '../utils/skillGaps';
import { PageHeader, Spinner, EmptyState } from '../components/ui';
import { ActionButton, DrawnCheck } from '../components/motion-ui';
import { useToast } from '../components/Toast';
import { firestoreMessage } from '../firebase/errors';
import { LivePage } from './Templates';

/* ---------- Helpers ---------- */

const go = (path: string) => {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
};

// Same day format as the tracker, so "due today" means the same thing on both pages
const today = () => new Date().toISOString().split('T')[0];
const addDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().split('T')[0];
const daysSince = (date: string) => Math.floor((Date.now() - new Date(date).getTime()) / 86400000);

const toDate = (ts: unknown) => {
  const t = ts as { toDate?: () => Date } | undefined;
  return t?.toDate ? t.toDate() : null;
};

const shortDate = (d: Date | number) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

const STALE_AFTER = 14;

type Attention = {
  key: string;
  app: JobApplication;
  kind: 'followup' | 'stale';
  title: string;
  meta: string;
};

/* ---------- Pieces ---------- */

const Panel = ({ title, meta, children, className = '' }: { title: string; meta?: React.ReactNode; children: React.ReactNode; className?: string }) => (
  <section className={`card p-5 sm:p-6 ${className}`}>
    <div className="flex items-baseline justify-between gap-4 mb-4">
      <h2 className="text-[17px] font-medium tracking-normal">{title}</h2>
      {meta && <span className="text-sm text-neutral-500">{meta}</span>}
    </div>
    {children}
  </section>
);

const d = (ms: number) => ({ '--d': `${ms}ms` }) as React.CSSProperties;

/** First-run checklist, shown until all three steps are done */
const GettingStarted = ({ steps }: { steps: Array<{ done: boolean; title: string; text: string; href: string; cta: string }> }) => {
  const doneCount = steps.filter((s) => s.done).length;
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[17px] font-medium tracking-normal">Get set up</h2>
        <span className="font-mono text-xs text-neutral-500 tabular">{doneCount}/{steps.length}</span>
      </div>
      <div className="mt-3 h-1 rounded-full bg-neutral-900/10 overflow-hidden">
        <div className="h-full rounded-full bg-primary-500 transition-[width] duration-700 ease-out" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
      </div>
      <ol className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
        {steps.map((s, i) => (
          <li key={s.title} className={`rise rounded-xl border p-4 flex flex-col ${s.done ? 'border-neutral-900/10 bg-neutral-50' : 'border-neutral-900/15 bg-white'}`} style={d(i * 80)}>
            <div className="flex items-center gap-2.5">
              <span className={`h-6 w-6 rounded-full inline-flex items-center justify-center text-xs font-mono ${s.done ? 'bg-primary-500 text-paper' : 'border border-neutral-900/20 text-neutral-500'}`}>
                {s.done ? <DrawnCheck className="w-3.5 h-3.5" /> : i + 1}
              </span>
              <p className={`text-[15px] font-medium ${s.done ? 'text-neutral-500 line-through decoration-neutral-300' : 'text-neutral-900'}`}>{s.title}</p>
            </div>
            <p className="mt-2 text-sm text-neutral-600 flex-1">{s.text}</p>
            {!s.done && (
              <a href={s.href} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-neutral-900 group">
                {s.cta}
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" strokeWidth={1.5} />
              </a>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
};

/** Skills missing again and again across applications, most frequent first */
const SkillGaps = ({ gaps, compared, against }: { gaps: SkillGap[]; compared: number; against: string }) => {
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const shown = all ? gaps : gaps.slice(0, 6);

  return (
    <Panel title="Skill gaps" meta={<span>across <span className="font-mono tabular">{compared}</span> {compared === 1 ? 'job' : 'jobs'}</span>}>
      <p className="-mt-2 mb-4 text-sm text-neutral-500">
        Compared with {against}. Add the ones you have to your resume, or treat them as what to learn next.
      </p>
      {gaps.length === 0 ? (
        <div className="flex items-start gap-3 rounded-xl bg-neutral-50 border border-neutral-900/[0.06] px-4 py-4">
          <Check className="w-4 h-4 mt-0.5 text-success-500" strokeWidth={2} />
          <p className="text-sm text-neutral-600">No skill is missing from more than one of your applications.</p>
        </div>
      ) : (
        <ul className="divide-y divide-neutral-900/10 -my-1">
          {shown.map((g, i) => {
            const isOpen = open === g.term;
            return (
              <li key={g.term} className="rise" style={d(i * 50)}>
                <button
                  onClick={() => setOpen(isOpen ? null : g.term)}
                  aria-expanded={isOpen}
                  className="w-full grid grid-cols-[minmax(0,1fr)_auto_16px] items-center gap-4 py-3 text-left group"
                >
                  <span className="min-w-0">
                    <span className="block text-[15px] text-neutral-900 truncate">{g.term}</span>
                    <span className="mt-1.5 block h-1 rounded-full bg-neutral-900/[0.07] overflow-hidden">
                      <span
                        className="block h-full rounded-full bg-primary-500 transition-[width] duration-700 ease-out"
                        style={{ width: `${(g.jobs.length / compared) * 100}%` }}
                      />
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-mono text-sm text-neutral-900 tabular">
                      {g.jobs.length} of {compared}
                    </span>
                    <span className="block text-xs text-neutral-500">{g.required ? `required in ${g.required}` : 'nice to have'}</span>
                  </span>
                  <ChevronDown className={`w-4 h-4 text-neutral-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} strokeWidth={1.5} />
                </button>
                <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                  <ul className="overflow-hidden">
                    {g.jobs.map((j) => (
                      <li key={j.id} className="flex items-center justify-between gap-3 pb-2 text-sm first:pt-0">
                        <span className="min-w-0 truncate text-neutral-700">
                          {j.company} <span className="text-neutral-400">·</span> {j.role}
                        </span>
                        <span className="shrink-0 text-xs text-neutral-500">
                          {j.importance === 'required' ? 'Required' : j.importance === 'preferred' ? 'Nice to have' : 'Mentioned'}
                        </span>
                      </li>
                    ))}
                    <li className="pb-3" />
                  </ul>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {gaps.length > 6 && (
        <button onClick={() => setAll((v) => !v)} className="mt-3 text-sm text-neutral-700 hover:text-neutral-900">
          {all ? 'Show fewer' : `Show all ${gaps.length}`}
        </button>
      )}
    </Panel>
  );
};

/* ---------- Page ---------- */

const Dashboard: React.FC = () => {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [apps, setApps] = useState<JobApplication[]>([]);
  const [resumes, setResumes] = useState<ResumeData[]>([]);
  const [letters, setLetters] = useState<SavedLetter[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState('');
  const [hoverPreview, setHoverPreview] = useState(false);

  // Quick score
  const [pick, setPick] = useState('');
  const [job, setJob] = useState('');
  const [scoring, setScoring] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !user) {
      setLoading(false);
      return;
    }
    (async () => {
      // Each source loads on its own, so one failing does not blank the page
      const [a, r, l] = await Promise.allSettled([getApplications(user.uid), getResumes(user.uid), listLetters(user.uid)]);
      if (a.status === 'fulfilled') setApps(a.value);
      if (r.status === 'fulfilled') {
        setResumes(r.value);
        setPick(r.value[0]?.id ?? '');
      }
      if (l.status === 'fulfilled') setLetters(l.value);
      const what = ['load your applications', 'load your resumes', 'load your cover letters'];
      const firstError = [a, r, l].findIndex((x) => x.status === 'rejected');
      setFailed(firstError >= 0 ? firestoreMessage(([a, r, l][firstError] as PromiseRejectedResult).reason, what[firstError]) : '');
      setLoading(false);
    })();
  }, [authLoading, isAuthenticated, user]);

  const stats = useMemo(() => {
    const total = apps.length;
    const responded = apps.filter((a) => ['interview', 'offer', 'rejected'].includes(a.status)).length;
    const scored = apps.filter((a) => typeof a.matchScore === 'number');
    return [
      { label: 'Applied', value: String(total) },
      { label: 'Interviewing', value: String(apps.filter((a) => a.status === 'interview').length) },
      { label: 'Offers', value: String(apps.filter((a) => a.status === 'offer').length) },
      { label: 'Response rate', value: total ? `${Math.round((responded / total) * 100)}%` : '—' },
      { label: 'Average match', value: scored.length ? String(Math.round(scored.reduce((s, a) => s + (a.matchScore ?? 0), 0) / scored.length)) : '—' },
    ];
  }, [apps]);

  const attention = useMemo<Attention[]>(() => {
    const t = today();
    const items: Attention[] = [];
    for (const a of apps) {
      if (!a.id || !['applied', 'interview'].includes(a.status)) continue;
      if (a.followUpDate && a.followUpDate <= t) {
        const late = daysSince(a.followUpDate);
        items.push({
          key: `f-${a.id}`,
          app: a,
          kind: 'followup',
          title: `Follow up with ${a.company}`,
          meta: `${a.role} · ${late <= 0 ? 'due today' : late === 1 ? '1 day overdue' : `${late} days overdue`}`,
        });
      } else if (a.status === 'applied' && !a.followUpDate && a.appliedDate && daysSince(a.appliedDate) >= STALE_AFTER) {
        items.push({
          key: `s-${a.id}`,
          app: a,
          kind: 'stale',
          title: `No reply from ${a.company}`,
          meta: `${a.role} · applied ${daysSince(a.appliedDate)} days ago`,
        });
      }
    }
    // Overdue follow-ups first, then the oldest silences
    return items.sort((x, y) => (x.kind === y.kind ? 0 : x.kind === 'followup' ? -1 : 1));
  }, [apps]);

  const patch = async (a: JobApplication, data: Partial<JobApplication>, message: string) => {
    if (!user || !a.id) return;
    const before = apps;
    setApps((list) => list.map((x) => (x.id === a.id ? { ...x, ...data } : x)));
    try {
      await updateApplication(user.uid, a.id, data);
      showToast(message, 'success');
    } catch {
      setApps(before);
      showToast('Could not update the application', 'error');
    }
  };

  const latest = resumes[0];
  // Compared with the latest saved resume when there is one, so the gaps reflect the resume as it is now
  const gapData = useMemo(() => findSkillGaps(apps, latest ? resumeToText(latest) : undefined), [apps, latest]);
  const gapAgainst = latest ? `your latest resume, ${latest.fullName || 'untitled'}` : 'the resume saved with each application';
  const scoredOnce = apps.some((a) => typeof a.matchScore === 'number') || localStorage.getItem('ts_scored_once') === '1';
  const steps = [
    { done: resumes.length > 0, title: 'Save a resume', text: 'Build one from a layout or import the file you already have.', href: '/templates', cta: 'Open the builder' },
    { done: scoredOnce, title: 'Score it against a job', text: 'Paste a job post and see what is covered and what is missing.', href: '/analyze', cta: 'Score a resume' },
    { done: apps.length > 0, title: 'Track an application', text: 'Save it from the results so the score and job post stay with it.', href: '/tracker', cta: 'Open the tracker' },
  ];
  const settingUp = steps.some((s) => !s.done);

  const quickScore = () => {
    const r = resumes.find((x) => x.id === pick);
    if (!r || job.trim().length < 30) return;
    setScoring(true);
    sessionStorage.setItem('ts_last_analysis', JSON.stringify({ resume: resumeToText(r), job, source: `${r.fullName || 'Saved'} resume` }));
    go('/analyze');
  };

  const editResume = (r: ResumeData) => {
    localStorage.setItem('editResumeData', JSON.stringify(r));
    localStorage.setItem('editResumeId', r.id || '');
    go('/templates');
  };

  /* ---------- States ---------- */

  if (authLoading || loading) {
    return (
      <div className="flex-1 flex items-center justify-center py-32 text-neutral-500">
        <Spinner className="w-5 h-5" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="container-premium py-16">
        <EmptyState
          icon={LayoutDashboard}
          title="Sign in to see your dashboard"
          text="Follow-ups, saved resumes and your applications, in one place."
          action={<a href="/login" className="btn-primary">Sign in</a>}
        />
      </div>
    );
  }

  const dateLine = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const summary = settingUp
    ? 'Three steps and your dashboard fills itself in.'
    : attention.length
      ? `${attention.length} ${attention.length === 1 ? 'thing needs' : 'things need'} your attention.`
      : 'Nothing needs your attention today.';

  /* ---------- Page ---------- */

  return (
    <div className="container-premium pb-24">
      <PageHeader
        title="Your job search"
        description={
          <>
            <span className="font-mono text-sm text-neutral-500">{dateLine}</span>
            <span className="block mt-1">{summary}</span>
          </>
        }
        actions={
          <>
            <a href="/tracker" className="btn-secondary h-10">
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              Add application
            </a>
            <a href="/analyze" className="btn-primary h-10">
              Score a resume
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </a>
          </>
        }
      />

      {failed && (
        <p className="mb-6 rounded-lg border border-neutral-900/10 bg-neutral-100 px-4 py-3 text-sm text-neutral-700">
          {failed}
        </p>
      )}

      <div className="space-y-6">
        {settingUp && <GettingStarted steps={steps} />}

        {/* Numbers, one quiet row */}
        {apps.length > 0 && (
          <a
            href="/tracker"
            aria-label="Open the tracker"
            className="grid grid-cols-2 sm:grid-cols-5 gap-px rounded-2xl overflow-hidden border border-neutral-900/10 bg-neutral-900/10 transition-colors hover:border-neutral-900/20"
          >
            {stats.map((s, i) => (
              <div key={s.label} className={`bg-paper px-5 py-4 ${i === 4 ? 'col-span-2 sm:col-span-1' : ''}`}>
                <p className="text-xs text-neutral-500">{s.label}</p>
                <p className="mt-1 font-mono text-[26px] leading-none text-neutral-900 tabular">{s.value}</p>
              </div>
            ))}
          </a>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
          {/* Main column */}
          <div className="space-y-6 min-w-0">
            {apps.length > 0 && (
              <Panel title="Needs attention" meta={attention.length ? <span className="font-mono tabular">{attention.length}</span> : undefined}>
                {attention.length === 0 ? (
                  <div className="flex items-start gap-3 rounded-xl bg-neutral-50 border border-neutral-900/[0.06] px-4 py-4">
                    <Check className="w-4 h-4 mt-0.5 text-success-500" strokeWidth={2} />
                    <p className="text-sm text-neutral-600">
                      You are all caught up. Follow-up dates you set in the tracker and applications without a reply after {STALE_AFTER} days show
                      up here.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-neutral-900/10 -my-1">
                    {attention.slice(0, 6).map((it, i) => (
                      <li key={it.key} className="rise py-3.5 flex flex-col sm:flex-row sm:items-center gap-3" style={d(i * 60)}>
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <span className={`mt-0.5 h-7 w-7 shrink-0 rounded-lg inline-flex items-center justify-center ${it.kind === 'followup' ? 'bg-primary-50 text-primary-600' : 'bg-neutral-900/[0.05] text-neutral-500'}`}>
                            {it.kind === 'followup' ? <BellRing className="w-4 h-4" strokeWidth={1.5} /> : <Clock className="w-4 h-4" strokeWidth={1.5} />}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[15px] text-neutral-900 truncate">{it.title}</p>
                            <p className="text-sm text-neutral-500 truncate">{it.meta}</p>
                          </div>
                        </div>
                        <div className="flex gap-1 sm:shrink-0 pl-10 sm:pl-0">
                          {it.kind === 'followup' ? (
                            <>
                              <button onClick={() => patch(it.app, { followUpDate: '' }, `Marked ${it.app.company} as followed up`)} className="btn-ghost h-8 px-2.5 text-xs">
                                Done
                              </button>
                              <button onClick={() => patch(it.app, { followUpDate: addDays(3) }, 'Reminder moved to 3 days from now')} className="btn-ghost h-8 px-2.5 text-xs">
                                In 3 days
                              </button>
                            </>
                          ) : (
                            <>
                              <button onClick={() => patch(it.app, { status: 'ghosted' }, `Moved ${it.app.company} to closed`)} className="btn-ghost h-8 px-2.5 text-xs">
                                Mark no reply
                              </button>
                              <button onClick={() => patch(it.app, { followUpDate: today() }, 'Added a follow-up for today')} className="btn-ghost h-8 px-2.5 text-xs">
                                Follow up
                              </button>
                            </>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {attention.length > 6 && (
                  <a href="/tracker" className="mt-4 inline-flex items-center gap-1 text-sm text-neutral-700 hover:text-neutral-900">
                    {attention.length - 6} more in the tracker <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                  </a>
                )}
              </Panel>
            )}

            {gapData.compared > 0 && <SkillGaps gaps={gapData.gaps} compared={gapData.compared} against={gapAgainst} />}

            <Panel title="Score a saved resume" meta="Against a new job post">
              {resumes.length === 0 ? (
                <p className="text-sm text-neutral-600">
                  Save a resume in the <a href="/templates" className="text-neutral-900 underline underline-offset-4 decoration-neutral-900/30">builder</a> and you can score it here without uploading it again.
                </p>
              ) : (
                <div className="space-y-4">
                  {resumes.length > 1 && (
                    <label className="block">
                      <span className="label">Resume</span>
                      <select className="field" value={pick} onChange={(e) => setPick(e.target.value)}>
                        {resumes.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.fullName || 'Untitled resume'}{r.professionalTitle ? ` · ${r.professionalTitle}` : ''}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <label className="block">
                    <span className="label">Job post</span>
                    <textarea
                      className="field h-36 resize-y leading-relaxed"
                      value={job}
                      onChange={(e) => setJob(e.target.value)}
                      placeholder="Paste the full job post, title on the first line"
                    />
                  </label>
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-xs text-neutral-500 truncate">
                      {resumes.length === 1 && `Uses ${resumes[0].fullName || 'your saved resume'}`}
                    </p>
                    <ActionButton onClick={quickScore} disabled={job.trim().length < 30} busy={scoring} label="Score it" busyLabel="Scoring" className="btn-primary h-10" />
                  </div>
                </div>
              )}
            </Panel>
          </div>

          {/* Side column */}
          <div className="space-y-6">
            <Panel title="Latest resume" meta={latest ? <a href="/my-resumes" className="hover:text-neutral-900">{resumes.length > 1 ? `All ${resumes.length}` : 'My resumes'}</a> : undefined}>
              {latest ? (
                <>
                  <button
                    onClick={() => editResume(latest)}
                    onMouseEnter={() => setHoverPreview(true)}
                    onMouseLeave={() => setHoverPreview(false)}
                    className="group block w-full rounded-xl bg-neutral-100 overflow-hidden px-8 pt-6 h-[260px] text-left"
                    aria-label={`Edit ${latest.fullName || 'resume'}`}
                  >
                    <div className="h-full rounded-t-[4px] bg-white shadow-sheet transition-transform duration-500 ease-out group-hover:-translate-y-1">
                      <LivePage template={latest.template || 'modern'} data={latest as unknown as React.ComponentProps<typeof LivePage>['data']} order={latest.sectionOrder} playing={hoverPreview} />
                    </div>
                  </button>
                  <div className="mt-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium text-neutral-900 truncate">{latest.fullName || 'Untitled resume'}</p>
                      <p className="text-sm text-neutral-500 truncate">
                        {[latest.professionalTitle, toDate(latest.updatedAt) && `edited ${shortDate(toDate(latest.updatedAt)!)}`].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button onClick={() => editResume(latest)} className="btn-secondary h-9 text-sm">
                      <PenLine className="w-4 h-4" strokeWidth={1.5} />
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        sessionStorage.setItem('ts_prefill_resume', resumeToText(latest));
                        go('/analyze');
                      }}
                      className="btn-secondary h-9 text-sm"
                    >
                      Score
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center py-6">
                  <FileText className="mx-auto w-6 h-6 text-neutral-400" strokeWidth={1.5} />
                  <p className="mt-3 text-sm text-neutral-600">No saved resume yet</p>
                  <a href="/templates" className="mt-4 btn-secondary h-9 text-sm">Open the builder</a>
                </div>
              )}
            </Panel>

            <Panel title="Cover letters" meta={letters.length ? <a href="/cover-letter" className="hover:text-neutral-900">Open</a> : undefined}>
              {letters.length === 0 ? (
                <p className="text-sm text-neutral-600">
                  Drafts you write are saved here. <a href="/cover-letter" className="text-neutral-900 underline underline-offset-4 decoration-neutral-900/30">Write one</a>
                </p>
              ) : (
                <ul className="divide-y divide-neutral-900/10 -my-2">
                  {letters.slice(0, 4).map((l) => (
                    <li key={l.id}>
                      <a href="/cover-letter" className="flex items-center gap-3 py-2.5 group">
                        <span className="flex-1 min-w-0">
                          <span className="block text-sm text-neutral-900 truncate">{l.company}</span>
                          <span className="block text-xs text-neutral-500 truncate">{l.role}</span>
                        </span>
                        <span className="font-mono text-xs text-neutral-400 tabular shrink-0">{shortDate(l.createdAt)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
