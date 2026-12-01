import React, { useEffect, useRef, useState } from 'react';
import {
  X, Check, AlertCircle, Copy, ArrowRight, MessagesSquare, PenLine, KanbanSquare, RotateCcw, Wand2, Scissors,
} from 'lucide-react';
import { useAuth } from '../firebase/AuthContext';
import { addApplication } from '../firebase/trackerService';
import { useToast } from '../components/Toast';
import { Modal, Segmented, Spinner, Meter, Field } from '../components/ui';
import MarkedResume from '../components/MarkedResume';
import TailorModal from '../components/TailorModal';
import { ActionButton, DrawnCheck, FileDrop, Stream, Thinking } from '../components/motion-ui';
import { useCountUp, streamDuration, prefersReducedMotion } from '../hooks/motion';
import { analyzeResume, scoreWord, type AnalysisResult } from '../utils/analysis';
import { extractResumeText } from '../utils/extract';
import { aiReview, aiCoverLetter, aiInterview, getCached, type ReviewResult, type InterviewResult } from '../utils/ai';

const LAST_KEY = 'ts_last_analysis';

interface LastAnalysis {
  resume: string;
  job: string;
  source: string;
}

/* ---------- Small pieces ---------- */

const ScoreNumber = ({ value }: { value: number }) => <>{useCountUp(value, true)}</>;

// Adds is-in on the next frame so the highlighter transition runs after mount
const AnimatedSheet = ({ text, requirements }: { text: string; requirements: AnalysisResult['requirements'] }) => {
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(false);
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setOn(true)));
    return () => cancelAnimationFrame(id);
  }, [text, requirements]);
  return (
    <div className={on ? 'is-in' : ''}>
      <MarkedResume text={text} requirements={requirements} animate stagger={60} delay={150} />
    </div>
  );
};

const importanceLabel = { required: 'Required', mentioned: 'Mentioned', preferred: 'Nice to have' } as const;

const CopyButton = ({ text, label = 'Copy' }: { text: string; label?: string }) => {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className="btn-ghost h-8 px-2.5 text-xs"
    >
      {done ? <DrawnCheck className="w-3.5 h-3.5 text-primary-600" /> : <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />}
      {done ? 'Copied' : label}
    </button>
  );
};

const SidebarBlock = ({ title, meta, children }: { title: string; meta?: string; children: React.ReactNode }) => (
  <section className="py-6 border-t border-neutral-900/10 first:border-t-0 first:pt-0">
    <div className="flex items-baseline justify-between mb-3">
      <h2 className="text-[15px] font-medium tracking-normal">{title}</h2>
      {meta && <span className="font-mono text-xs text-neutral-500 tabular">{meta}</span>}
    </div>
    {children}
  </section>
);

/* ---------- Page ---------- */

const Analyze: React.FC = () => {
  const { showToast } = useToast();
  const { user, isAuthenticated } = useAuth();

  // Inputs
  const [mode, setMode] = useState<'file' | 'text'>('file');
  const [file, setFile] = useState<File | null>(null);
  const [pasted, setPasted] = useState('');
  const [job, setJob] = useState('');

  // Analysis
  const [busy, setBusy] = useState(false);
  const [scored, setScored] = useState(false);
  const [error, setError] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [source, setSource] = useState('');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [editing, setEditing] = useState(true);

  // AI
  const [review, setReview] = useState<ReviewResult | null>(null);
  // Only answers that just arrived are streamed in, not ones restored from the cache
  const [reviewLive, setReviewLive] = useState(false);
  const [letterLive, setLetterLive] = useState(false);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [letter, setLetter] = useState('');
  const [letterBusy, setLetterBusy] = useState(false);
  const [interview, setInterview] = useState<InterviewResult | null>(null);
  const [interviewBusy, setInterviewBusy] = useState(false);
  const [modal, setModal] = useState<'letter' | 'interview' | 'tracker' | 'tailor' | null>(null);

  // Tracker
  const [tracker, setTracker] = useState({ company: '', role: '', location: '', url: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const runAnalysis = (text: string, jobText: string, src: string) => {
    const res = analyzeResume(text, jobText);
    setResumeText(text);
    setSource(src);
    setResult(res);
    setEditing(!res.isValidResume);
    setReview(getCached<ReviewResult>('review', { resume: text, job: jobText }));
    setReviewLive(false);
    setAiError('');
    if (res.isValidResume) {
      localStorage.setItem('ts_scored_once', '1'); // ticks the dashboard checklist
      sessionStorage.setItem(LAST_KEY, JSON.stringify({ resume: text, job: jobText, source: src } satisfies LastAnalysis));
      setTracker((t) => ({ ...t, role: t.role || res.jobTitle }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Restore the last analysis in this tab, and a tracker form left before signing in
  const restored = useRef(false);
  useEffect(() => {
    // Runs once. React runs effects twice in development, and a second pass would
    // find the prefill already used and load the previous analysis instead.
    if (restored.current) return;
    restored.current = true;
    let last: LastAnalysis | null = null;
    try {
      last = JSON.parse(sessionStorage.getItem(LAST_KEY) || 'null') as LastAnalysis | null;
    } catch {
      last = null;
    }

    // A resume sent from the builder, My resumes or the dashboard: prefill it, keep the last job post if there is one
    const prefill = sessionStorage.getItem('ts_prefill_resume');
    if (prefill) {
      sessionStorage.removeItem('ts_prefill_resume');
      setPasted(prefill);
      setMode('text');
      if (last?.job) setJob(last.job);
      return;
    }
    try {
      if (last?.resume && last?.job) {
        setJob(last.job);
        setPasted(last.resume);
        setMode('text');
        runAnalysis(last.resume, last.job, last.source);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const pending = localStorage.getItem('pending_tracker_form');
    if (pending && isAuthenticated) {
      try {
        setTracker(JSON.parse(pending));
        setModal('tracker');
      } catch {
        // ignore
      }
      localStorage.removeItem('pending_tracker_form');
    }
  }, [isAuthenticated]);

  const canAnalyze = job.trim().length > 0 && (mode === 'file' ? !!file : pasted.trim().length >= 50);

  const handleAnalyze = async () => {
    if (!canAnalyze) return;
    setError('');
    setBusy(true);
    try {
      const text = mode === 'file' && file ? await extractResumeText(file) : pasted;
      setBusy(false);
      setScored(true);
      await new Promise((r) => setTimeout(r, prefersReducedMotion() ? 0 : 550));
      runAnalysis(text, job, mode === 'file' && file ? file.name : 'Pasted text');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      setScored(false);
    }
  };

  const handleReview = async (fresh = false): Promise<ReviewResult | null> => {
    setReviewBusy(true);
    setAiError('');
    try {
      const r = await aiReview(resumeText, job, { fresh });
      setReviewLive(true);
      setReview(r);
      return r;
    } catch (e) {
      setAiError(e instanceof Error ? e.message : String(e));
      return null;
    } finally {
      setReviewBusy(false);
    }
  };

  // Tailoring builds on the AI review, so run it first when there is none yet
  const handleTailor = async () => {
    const r = review ?? (await handleReview());
    if (r) setModal('tailor');
    else document.getElementById('ai-review')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleLetter = async () => {
    setLetterBusy(true);
    setModal('letter');
    try {
      setLetter(await aiCoverLetter(resumeText, job));
      setLetterLive(true);
    } catch (e) {
      setModal(null);
      showToast(e instanceof Error ? e.message : 'Could not write the letter', 'error');
    } finally {
      setLetterBusy(false);
    }
  };

  const handleInterview = async () => {
    setInterviewBusy(true);
    setModal('interview');
    try {
      setInterview(await aiInterview(resumeText, job));
    } catch (e) {
      setModal(null);
      showToast(e instanceof Error ? e.message : 'Could not prepare questions', 'error');
    } finally {
      setInterviewBusy(false);
    }
  };

  const handleSaveTracker = async () => {
    if (!isAuthenticated || !user) {
      localStorage.setItem('pending_tracker_form', JSON.stringify(tracker));
      localStorage.setItem('pending_tracker_redirect', 'true');
      showToast('Sign in to save applications to your tracker', 'info');
      window.history.pushState({}, '', '/login');
      window.dispatchEvent(new PopStateEvent('popstate'));
      return;
    }
    setSaving(true);
    try {
      await addApplication(user.uid, {
        company: tracker.company.trim(),
        role: tracker.role.trim(),
        location: tracker.location.trim() || undefined,
        url: tracker.url.trim() || undefined,
        notes: tracker.notes.trim() || undefined,
        status: 'applied',
        appliedDate: new Date().toISOString().split('T')[0],
        matchScore: result?.score,
        jobDescription: job.slice(0, 6000),
        resumeText: resumeText.slice(0, 8000),
      });
      localStorage.removeItem('pending_tracker_redirect');
      setSaving(false);
      setSaved(true);
      await new Promise((r) => setTimeout(r, 900));
      setModal(null);
      setSaved(false);
      setTracker({ company: '', role: result?.jobTitle || '', location: '', url: '', notes: '' });
      showToast('Saved to your tracker', 'success');
    } catch {
      showToast('Could not save the application. Try again', 'error');
    } finally {
      setSaving(false);
    }
  };

  const reqs = result?.requirements ?? [];
  const missing = reqs.filter((r) => !r.matched);
  const covered = reqs.filter((r) => r.matched);
  const showResults = result?.isValidResume && !editing;

  /* ---------- Inputs ---------- */

  const inputs = (
    <div className="pb-24">
      <div className="pt-12 md:pt-16 pb-8 md:pb-10 max-w-2xl">
        <h1 className="text-[34px] md:text-[42px] tracking-[-0.02em] leading-[1.08]">Score your resume against a job</h1>
        <p className="mt-3 text-[17px] text-neutral-600">
          Paste the job post and add your resume. Scoring runs in your browser and nothing is saved.
        </p>
      </div>

      {(error || (result && !result.isValidResume)) && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={1.5} />
          <span>{error || result?.error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Job post */}
        <div className="card p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between h-9 mb-4">
            <h2 className="text-[17px] font-medium tracking-normal">Job post</h2>
            <span className="font-mono text-xs text-neutral-500 tabular">{job.trim() ? job.trim().split(/\s+/).length : 0} words</span>
          </div>
          <textarea
            value={job}
            onChange={(e) => setJob(e.target.value)}
            placeholder="Paste the full job post, including the requirements"
            className="field flex-1 min-h-[300px] resize-y leading-relaxed"
          />
          <p className="mt-3 text-xs text-neutral-500">Include the title on the first line for a better role-fit check</p>
        </div>

        {/* Resume */}
        <div className="card p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between h-9 mb-4">
            <h2 className="text-[17px] font-medium tracking-normal">Your resume</h2>
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { value: 'file', label: 'Upload' },
                { value: 'text', label: 'Paste' },
              ]}
            />
          </div>

          {mode === 'file' ? (
            <FileDrop file={file} onFile={setFile} reading={busy} className="flex-1 min-h-[300px]" />
          ) : (
            <textarea
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              placeholder="Paste the text of your resume"
              className="field flex-1 min-h-[300px] resize-y leading-relaxed"
            />
          )}
          <p className="mt-3 text-xs text-neutral-500">Scanned PDFs cannot be read. Export a text PDF or paste instead</p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <ActionButton
          onClick={handleAnalyze}
          disabled={!canAnalyze}
          busy={busy}
          done={scored}
          label="Score resume"
          busyLabel={mode === 'file' ? 'Reading resume' : 'Scoring'}
          doneLabel="Scored"
          className="btn-primary min-w-[168px]"
        />
        {result?.isValidResume && (
          <button onClick={() => setEditing(false)} className="btn-ghost">
            Back to results
          </button>
        )}
      </div>
    </div>
  );

  if (!showResults || !result) {
    return <div className="container-premium">{inputs}</div>;
  }

  /* ---------- Results ---------- */

  const breakdown = [
    { label: 'Keyword coverage', value: result.breakdown.keywords, weight: '45%' },
    { label: 'Role fit', value: result.breakdown.roleFit, weight: '20%' },
    { label: 'Measurable results', value: result.breakdown.impact, weight: '15%' },
    { label: 'Structure', value: result.breakdown.structure, weight: '20%' },
  ];

  return (
    <div className="container-premium pb-24">
      {/* Context bar */}
      <div className="pt-10 md:pt-12 pb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-5">
        <div className="min-w-0">
          <p className="text-sm text-neutral-500 truncate">
            <span className="text-neutral-700">{source}</span>
            <span className="mx-2 text-neutral-300">/</span>
            {result.jobTitle || 'Job post'}
          </p>
          <h1 className="mt-2 text-[30px] md:text-[36px] tracking-[-0.02em] leading-tight">
            {scoreWord(result.score)} for this job
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setEditing(true)} className="btn-secondary h-10">
            <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
            Change inputs
          </button>
          <button onClick={() => setModal('tracker')} className="btn-primary h-10">
            <KanbanSquare className="w-4 h-4" strokeWidth={1.5} />
            Save to tracker
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-8 lg:gap-10 items-start">
        {/* Main column */}
        <div className="min-w-0 space-y-8 order-2 lg:order-1">
          {result.suggestions.length > 0 && (
            <section className="card p-5 sm:p-6">
              <h2 className="text-[17px] font-medium tracking-normal mb-4">What to change first</h2>
              <ol className="space-y-3">
                {result.suggestions.map((s, i) => (
                  <li key={i} className="grid grid-cols-[24px_1fr] gap-2 text-[15px] text-neutral-700">
                    <span className="font-mono text-sm text-neutral-400 tabular pt-px">{i + 1}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section>
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="text-[17px] font-medium tracking-normal">Your resume, marked up</h2>
              <span className="text-xs text-neutral-500">
                <span className="hl">Highlighted</span> text covers a requirement
              </span>
            </div>
            <AnimatedSheet text={resumeText} requirements={reqs} />
          </section>

          {/* AI review */}
          <section id="ai-review" className="card p-5 sm:p-6 scroll-mt-24">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <h2 className="text-[17px] font-medium tracking-normal">AI review</h2>
                <p className="mt-1 text-sm text-neutral-600 max-w-md">
                  Sends your resume and the job post to Gemini for bullet rewrites and where to add missing keywords. Optional.
                </p>
              </div>
              {!review && (
                <button onClick={() => handleReview()} disabled={reviewBusy} className="btn-secondary h-10 shrink-0">
                  {reviewBusy ? <Spinner /> : <Wand2 className="w-4 h-4" strokeWidth={1.5} />}
                  {reviewBusy ? 'Reviewing' : 'Run AI review'}
                </button>
              )}
            </div>

            {aiError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-error-50 border border-error-200 px-3.5 py-2.5 text-sm text-error-700">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={1.5} />
                {aiError}
              </div>
            )}

            {reviewBusy && !review && (
              <Thinking
                className="mt-6"
                steps={['Reading your resume', 'Comparing it with the job post', 'Drafting bullet rewrites', 'Checking where keywords fit']}
                lines={[100, 94, 72, 0, 88, 60]}
              />
            )}

            {review && (() => {
              // Timeline: the verdict streams, then each rewrite, then the rest rises in
              const live = reviewLive;
              const t0 = live && review.verdict ? streamDuration(review.verdict) : 0;
              const per = 650;
              const tEnd = t0 + (review.rewrites?.length ?? 0) * per;
              const d = (ms: number) => (live ? ({ '--d': `${ms}ms` } as React.CSSProperties) : undefined);
              const rise = live ? 'rise' : '';
              return (
              <div key={review.verdict} className="mt-6 space-y-8">
                {review.verdict && (
                  <p className="text-[15px] text-neutral-800 border-l-2 border-primary-500 pl-4">
                    <Stream text={review.verdict} active={live} />
                  </p>
                )}

                {review.rewrites?.length > 0 && (
                  <div>
                    <h3 className="text-[15px] font-medium tracking-normal mb-3">Bullet rewrites</h3>
                    <ul className="space-y-3">
                      {review.rewrites.map((r, i) => (
                        <li key={i} className={`rounded-xl border border-neutral-900/10 bg-white p-4 ${rise}`} style={d(t0 + i * per)}>
                          <p className="text-sm text-neutral-500 line-through decoration-neutral-300">{r.before}</p>
                          <p className="mt-2 text-[15px] text-neutral-900">
                            <Stream text={r.after} active={live} delay={t0 + i * per + 150} />
                          </p>
                          <div className="mt-2 flex items-center justify-between gap-3">
                            <p className="text-xs text-neutral-500">{r.why}</p>
                            <CopyButton text={r.after} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {review.missing?.length > 0 && (
                  <div className={rise} style={d(tEnd)}>
                    <h3 className="text-[15px] font-medium tracking-normal mb-3">Where to add missing keywords</h3>
                    <ul className="divide-y divide-neutral-900/10 border-y border-neutral-900/10">
                      {review.missing.map((m, i) => (
                        <li key={i} className="py-3 grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 sm:gap-4 text-sm">
                          <span className="font-medium text-neutral-900">{m.keyword}</span>
                          <span className="text-neutral-700">
                            <span className="text-neutral-500">{m.where}. </span>
                            {m.example}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {review.fixes?.length > 0 && (
                  <div className={rise} style={d(tEnd + 150)}>
                    <h3 className="text-[15px] font-medium tracking-normal mb-3">Other fixes</h3>
                    <ul className="space-y-2 text-sm text-neutral-700 list-disc pl-5 marker:text-neutral-300">
                      {review.fixes.map((f, i) => <li key={i}>{f}</li>)}
                    </ul>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl bg-neutral-50 border border-neutral-900/[0.06] p-4">
                  <div className="flex-1">
                    <p className="text-[15px] font-medium text-neutral-900">Apply these to a copy of your resume</p>
                    <p className="mt-0.5 text-sm text-neutral-600">Pick the changes you agree with and watch the score update.</p>
                  </div>
                  <button onClick={() => setModal('tailor')} className="btn-primary h-10 shrink-0">
                    <Scissors className="w-4 h-4" strokeWidth={1.5} />
                    Tailor this resume
                  </button>
                </div>

                <button onClick={() => handleReview(true)} disabled={reviewBusy} className="btn-ghost -ml-3 text-sm">
                  {reviewBusy ? <Spinner /> : <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />}
                  Run again
                </button>
              </div>
              );
            })()}
          </section>
        </div>

        {/* Sidebar */}
        <aside className="order-1 lg:order-2 lg:sticky lg:top-24 card p-5 sm:p-6">
          <SidebarBlock title="Match score">
            <p className="font-mono text-[56px] leading-none text-neutral-900 tabular">
              <ScoreNumber value={result.score} />
              <span className="text-xl text-neutral-400">/100</span>
            </p>
            <div className="mt-5 space-y-3.5">
              {breakdown.map((b) => (
                <div key={b.label}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-neutral-700">
                      {b.label} <span className="text-neutral-400 text-xs">{b.weight}</span>
                    </span>
                    <span className="font-mono text-neutral-900 tabular">{b.value}</span>
                  </div>
                  <Meter value={b.value} />
                </div>
              ))}
            </div>
          </SidebarBlock>

          <SidebarBlock title="Missing" meta={`${missing.length} of ${reqs.length}`}>
            {missing.length === 0 ? (
              <p className="text-sm text-neutral-600">Every requirement found in the post appears in your resume</p>
            ) : (
              <ul className="space-y-2">
                {missing.map((r) => (
                  <li key={r.term} className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="hl-missing text-neutral-900">{r.term}</span>
                    <span className="text-xs text-neutral-500 shrink-0">{importanceLabel[r.importance]}</span>
                  </li>
                ))}
              </ul>
            )}
          </SidebarBlock>

          {covered.length > 0 && (
            <SidebarBlock title="Covered" meta={`${covered.length}`}>
              <div className="flex flex-wrap gap-1.5">
                {covered.map((r) => (
                  <span key={r.term} className="inline-flex h-7 items-center rounded-md bg-mist-light px-2.5 text-[13px] text-neutral-800" title={r.evidence}>
                    {r.term}
                  </span>
                ))}
              </div>
            </SidebarBlock>
          )}

          <SidebarBlock title="ATS and structure" meta={`${result.checks.filter((c) => c.pass).length}/${result.checks.length}`}>
            <ul className="space-y-2.5">
              {result.checks.map((c) => (
                <li key={c.id} className="grid grid-cols-[16px_1fr] gap-2.5 text-sm">
                  {c.pass ? (
                    <Check className="w-4 h-4 mt-0.5 text-success-500" strokeWidth={2} />
                  ) : (
                    <X className="w-4 h-4 mt-0.5 text-error-500" strokeWidth={2} />
                  )}
                  <span>
                    <span className="text-neutral-900">{c.label}</span>
                    {!c.pass && <span className="block text-neutral-600 text-[13px] mt-0.5">{c.detail}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </SidebarBlock>

          <SidebarBlock title="Next">
            <div className="space-y-1 -mx-2">
              <button onClick={handleTailor} disabled={reviewBusy} className="w-full flex items-center gap-3 h-10 px-2 rounded-md text-sm text-neutral-800 hover:bg-neutral-900/5 transition-colors">
                {reviewBusy ? <Spinner className="w-4 h-4 text-neutral-500" /> : <Scissors className="w-4 h-4 text-neutral-500" strokeWidth={1.5} />}
                <span className="flex-1 text-left">Tailor this resume</span>
                <ArrowRight className="w-4 h-4 text-neutral-400" strokeWidth={1.5} />
              </button>
              <button onClick={handleLetter} disabled={letterBusy} className="w-full flex items-center gap-3 h-10 px-2 rounded-md text-sm text-neutral-800 hover:bg-neutral-900/5 transition-colors">
                {letterBusy ? <Spinner className="w-4 h-4 text-neutral-500" /> : <PenLine className="w-4 h-4 text-neutral-500" strokeWidth={1.5} />}
                <span className="flex-1 text-left">Write a cover letter</span>
                <ArrowRight className="w-4 h-4 text-neutral-400" strokeWidth={1.5} />
              </button>
              <button onClick={handleInterview} disabled={interviewBusy} className="w-full flex items-center gap-3 h-10 px-2 rounded-md text-sm text-neutral-800 hover:bg-neutral-900/5 transition-colors">
                {interviewBusy ? <Spinner className="w-4 h-4 text-neutral-500" /> : <MessagesSquare className="w-4 h-4 text-neutral-500" strokeWidth={1.5} />}
                <span className="flex-1 text-left">Prepare for the interview</span>
                <ArrowRight className="w-4 h-4 text-neutral-400" strokeWidth={1.5} />
              </button>
            </div>
          </SidebarBlock>
        </aside>
      </div>

      {/* Cover letter */}
      <Modal
        open={modal === 'letter'}
        onClose={() => setModal(null)}
        title="Cover letter draft"
        description="Edit it so it sounds like you before sending"
        width="max-w-2xl"
        footer={
          <>
            <a href="/cover-letter" className="btn-ghost">Open cover letters</a>
            {!letterBusy && <CopyButton text={letter} label="Copy letter" />}
          </>
        }
      >
        {letterBusy ? (
          <Thinking steps={['Reading the job post', 'Picking what to lead with', 'Writing the draft']} lines={[100, 96, 88, 0, 100, 92, 70]} className="py-2" />
        ) : (
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-neutral-800">
            <Stream text={letter} active={letterLive} onDone={() => setLetterLive(false)} />
          </p>
        )}
      </Modal>

      {/* Interview prep */}
      <Modal open={modal === 'interview'} onClose={() => setModal(null)} title="Interview preparation" description="Likely questions for this role, with an outline from your own experience" width="max-w-2xl">
        {interviewBusy && (
          <Thinking steps={['Reading the job post', 'Finding what they will ask about', 'Outlining answers from your resume']} lines={[90, 100, 64, 0, 86, 100, 58]} className="py-2" />
        )}
        <ol className={`space-y-6 ${interviewBusy ? 'hidden' : ''}`}>
          {interview?.questions?.map((q, i) => (
            <li key={i} className="grid grid-cols-[28px_1fr] gap-2 rise" style={{ '--d': `${i * 90}ms` } as React.CSSProperties}>
              <span className="font-mono text-sm text-neutral-400 tabular pt-0.5">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <p className="text-[15px] font-medium text-neutral-900">{q.question}</p>
                <p className="mt-1 text-xs text-neutral-500">{q.why}</p>
                <p className="mt-2 text-sm text-neutral-700">{q.answer}</p>
              </div>
            </li>
          ))}
        </ol>
      </Modal>

      {/* Tailor */}
      {review && (
        <TailorModal
          open={modal === 'tailor'}
          onClose={() => setModal(null)}
          resumeText={resumeText}
          job={job}
          jobTitle={result.jobTitle}
          review={review}
          baseScore={result.score}
          onUse={(text, score) => {
            const before = result.score;
            setModal(null);
            setPasted(text);
            runAnalysis(text, job, `${source.replace(/ · tailored$/, '')} · tailored`);
            showToast(score > before ? `Tailored version scores ${score}, up from ${before}` : 'Tailored version scored', 'success');
          }}
          onOpenInBuilder={(text) => {
            sessionStorage.setItem('ts_tailored_text', text);
            window.history.pushState({}, '', '/templates');
            window.dispatchEvent(new PopStateEvent('popstate'));
          }}
        />
      )}

      {/* Save to tracker */}
      <Modal
        open={modal === 'tracker'}
        onClose={() => setModal(null)}
        title="Save to tracker"
        description={`Saved with this match score of ${result.score}`}
        footer={
          <>
            <button onClick={() => setModal(null)} className="btn-ghost">Cancel</button>
            <ActionButton
              onClick={handleSaveTracker}
              disabled={!tracker.company.trim() || !tracker.role.trim()}
              busy={saving}
              done={saved}
              label="Save application"
              busyLabel="Saving"
              doneLabel="Saved"
              className="btn-primary h-10"
            />
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Company">
              <input className="field" value={tracker.company} onChange={(e) => setTracker({ ...tracker, company: e.target.value })} />
            </Field>
            <Field label="Role">
              <input className="field" value={tracker.role} onChange={(e) => setTracker({ ...tracker, role: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Location" hint="optional">
              <input className="field" value={tracker.location} onChange={(e) => setTracker({ ...tracker, location: e.target.value })} />
            </Field>
            <Field label="Job link" hint="optional">
              <input className="field" type="url" value={tracker.url} onChange={(e) => setTracker({ ...tracker, url: e.target.value })} />
            </Field>
          </div>
          <Field label="Notes" hint="optional">
            <textarea className="field h-20 resize-none" value={tracker.notes} onChange={(e) => setTracker({ ...tracker, notes: e.target.value })} />
          </Field>
          {!isAuthenticated && <p className="text-xs text-neutral-500">You will be asked to sign in first. The form is kept.</p>}
        </div>
      </Modal>
    </div>
  );
};

export default Analyze;
