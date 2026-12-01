import React, { useEffect, useState } from 'react';
import { AlertCircle, Download, RotateCcw, Trash2, PenLine, Upload } from 'lucide-react';
import { useAuth } from '../firebase/AuthContext';
import { listLetters, saveLetter, removeLetter, migrateLocalLetters, type SavedLetter } from '../firebase/coverLetterService';
import { aiCoverLetter } from '../utils/ai';
import { extractResumeText } from '../utils/extract';
import { PageHeader, Segmented, Spinner, Field, EmptyState } from '../components/ui';
import { ActionButton, DrawnCheck, Stream, Thinking } from '../components/motion-ui';
import { useToast } from '../components/Toast';

type Tone = 'warm' | 'direct' | 'formal';

const TONES: Record<Tone, string> = {
  warm: 'professional and warm',
  direct: 'direct and confident, short sentences',
  formal: 'formal and polished',
};

const CoverLetter: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const uid = user?.uid;

  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [job, setJob] = useState('');
  const [resume, setResume] = useState('');
  const [tone, setTone] = useState<Tone>('warm');
  const [hasLast, setHasLast] = useState(false);
  const [reading, setReading] = useState(false);

  const [letter, setLetter] = useState('');
  const [busy, setBusy] = useState(false);
  // A fresh draft streams onto the sheet, then becomes the editable textarea
  const [streaming, setStreaming] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<SavedLetter[]>([]);

  useEffect(() => {
    setHasLast(!!sessionStorage.getItem('ts_last_analysis'));
  }, []);

  useEffect(() => {
    (async () => {
      try {
        if (uid) await migrateLocalLetters(uid);
        setSaved(await listLetters(uid));
      } catch {
        setSaved([]);
      }
    })();
  }, [uid]);

  const useLast = () => {
    try {
      const last = JSON.parse(sessionStorage.getItem('ts_last_analysis') || 'null');
      if (last) {
        setResume(last.resume);
        setJob(last.job);
        const firstLine = String(last.job).split('\n').find((l: string) => l.trim());
        if (firstLine && firstLine.length < 90 && !role) setRole(firstLine.trim());
      }
    } catch {
      // ignore
    }
  };

  const onFile = async (f: File) => {
    setReading(true);
    try {
      setResume(await extractResumeText(f));
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not read the file', 'error');
    } finally {
      setReading(false);
    }
  };

  const canGenerate = resume.trim().length >= 100 && job.trim().length >= 50;

  const generate = async (fresh = false) => {
    if (!canGenerate) return;
    setBusy(true);
    setError('');
    try {
      const header = [company && `Company: ${company}`, role && `Role: ${role}`].filter(Boolean).join('\n');
      const text = await aiCoverLetter(resume, header ? `${header}\n\n${job}` : job, TONES[tone], { fresh });
      setLetter(text);
      setStreaming(true);
      try {
        const entry = await saveLetter(uid, { company: company || 'Untitled company', role: role || 'Untitled role', content: text });
        setSaved((s) => [entry, ...s.filter((l) => l.content !== text)]);
      } catch {
        showToast('The draft is ready but could not be saved to your account', 'warning');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not write the letter');
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    const blob = new Blob([letter], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Cover letter - ${company || 'company'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const remove = async (id: string) => {
    await removeLetter(uid, id);
    setSaved((s) => s.filter((l) => l.id !== id));
  };

  return (
    <div className="container-premium pb-24">
      <PageHeader
        title="Cover letters"
        description="A first draft written from your resume and the job post. Edit it until it sounds like you."
      />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-8 items-start">
        {/* Inputs */}
        <div className="card p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Company">
              <input className="field" value={company} onChange={(e) => setCompany(e.target.value)} />
            </Field>
            <Field label="Role">
              <input className="field" value={role} onChange={(e) => setRole(e.target.value)} />
            </Field>
          </div>

          <Field label="Job post">
            <textarea className="field h-40 resize-y" value={job} onChange={(e) => setJob(e.target.value)} placeholder="Paste the full job post" />
          </Field>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="label mb-0">Your resume</span>
              <div className="flex items-center gap-1">
                {hasLast && (
                  <button onClick={useLast} className="btn-ghost h-8 px-2.5 text-xs">
                    Use last analysis
                  </button>
                )}
                <label className="btn-ghost h-8 px-2.5 text-xs cursor-pointer">
                  {reading ? <Spinner className="w-3.5 h-3.5" /> : <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />}
                  Upload
                  <input type="file" accept=".pdf,.docx,.txt" className="sr-only" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
                </label>
              </div>
            </div>
            <textarea className="field h-40 resize-y" value={resume} onChange={(e) => setResume(e.target.value)} placeholder="Paste your resume text or upload the file" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-3">
              <span className="text-sm text-neutral-700">Tone</span>
              <Segmented
                value={tone}
                onChange={setTone}
                options={[
                  { value: 'warm', label: 'Warm' },
                  { value: 'direct', label: 'Direct' },
                  { value: 'formal', label: 'Formal' },
                ]}
              />
            </div>
            <ActionButton
              onClick={() => generate()}
              disabled={!canGenerate}
              busy={busy}
              label="Write draft"
              busyLabel="Writing"
              className="btn-primary h-10"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-lg bg-error-50 border border-error-200 px-3.5 py-2.5 text-sm text-error-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={1.5} />
              {error}
            </div>
          )}
        </div>

        {/* Letter */}
        <div className="space-y-8">
          {letter ? (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[17px] font-medium tracking-normal">Draft</h2>
                <div className="flex gap-1">
                  <button onClick={() => generate(true)} disabled={busy} className="btn-ghost h-8 px-2.5 text-xs">
                    <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Rewrite
                  </button>
                  <button onClick={download} className="btn-ghost h-8 px-2.5 text-xs">
                    <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Download
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(letter);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                    className={`btn-secondary h-8 px-3 text-xs min-w-[76px] ${copied ? 'is-done' : ''}`}
                  >
                    {copied && <DrawnCheck className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
              {busy ? (
                <div className="sheet min-h-[560px] px-8 py-9 sm:px-12 sm:py-12">
                  <Thinking steps={['Reading the job post', 'Picking what to lead with', 'Writing the draft']} lines={[100, 96, 88, 0, 100, 92, 70]} />
                </div>
              ) : streaming ? (
                <div className="sheet w-full min-h-[560px] px-8 py-9 sm:px-12 sm:py-12 text-[15px] leading-[1.75] text-neutral-800 whitespace-pre-wrap">
                  <Stream text={letter} onDone={() => setStreaming(false)} />
                </div>
              ) : (
                <textarea
                  value={letter}
                  onChange={(e) => setLetter(e.target.value)}
                  className="sheet w-full min-h-[560px] px-8 py-9 sm:px-12 sm:py-12 text-[15px] leading-[1.75] text-neutral-800 resize-y focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
              )}
            </div>
          ) : busy ? (
            <div className="sheet min-h-[420px] px-8 py-9 sm:px-12 sm:py-12">
              <Thinking steps={['Reading the job post', 'Picking what to lead with', 'Writing the draft']} lines={[100, 96, 88, 0, 100, 92, 70]} />
            </div>
          ) : (
            <div className="sheet min-h-[420px] flex items-center justify-center">
              <EmptyState
                icon={PenLine}
                title="Your draft appears here"
                text="Add the job post and your resume, pick a tone and write a draft. You can edit it right on the page."
              />
            </div>
          )}

          {saved.length > 0 && (
            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h2 className="text-[17px] font-medium tracking-normal">Saved letters</h2>
                <span className="text-xs text-neutral-500">{uid ? 'In your account' : 'In this browser. Sign in to keep them'}</span>
              </div>
              <ul className="divide-y divide-neutral-900/10 border-y border-neutral-900/10">
                {saved.map((l) => (
                  <li key={l.id} className="flex items-center gap-4 py-3">
                    <button onClick={() => { setLetter(l.content); setCompany(l.company); setRole(l.role); }} className="flex-1 min-w-0 text-left">
                      <span className="block text-[15px] text-neutral-900 truncate">{l.company}</span>
                      <span className="block text-sm text-neutral-500 truncate">{l.role}</span>
                    </button>
                    <span className="font-mono text-xs text-neutral-400 tabular shrink-0">
                      {new Date(l.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </span>
                    <button onClick={() => remove(l.id)} className="h-8 w-8 inline-flex items-center justify-center rounded-md text-neutral-400 hover:text-error-500 hover:bg-neutral-900/5" aria-label="Delete letter">
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CoverLetter;
