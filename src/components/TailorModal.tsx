import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Copy } from 'lucide-react';
import { Modal } from './ui';
import { DrawnCheck } from './motion-ui';
import { analyzeResume } from '../utils/analysis';
import { applyTailoring, locateLine, mentions } from '../utils/tailor';
import { useCountUp } from '../hooks/motion';
import type { ReviewResult } from '../utils/ai';

/** A row you switch on or off, with a checkbox that draws its tick */
const Toggle = ({ on, disabled, onClick, children }: { on: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={on}
    disabled={disabled}
    onClick={onClick}
    className={`w-full text-left grid grid-cols-[20px_minmax(0,1fr)] gap-3 rounded-xl border p-4 transition-colors duration-150 ${
      disabled
        ? 'border-neutral-900/[0.06] bg-neutral-50 cursor-not-allowed'
        : on
          ? 'border-primary-500/40 bg-primary-50/60'
          : 'border-neutral-900/10 bg-white hover:border-neutral-900/20'
    }`}
  >
    <span
      className={`mt-0.5 h-5 w-5 rounded-md inline-flex items-center justify-center transition-colors duration-150 ${
        on ? 'bg-primary-500 text-paper' : 'border border-neutral-900/20 bg-white'
      }`}
    >
      {on && <DrawnCheck className="w-3.5 h-3.5" />}
    </span>
    <span className="min-w-0">{children}</span>
  </button>
);

/**
  Turn the AI review into a tailored copy of the resume.
  Each change can be switched on or off, and the match score is recalculated in the browser as you go.
*/
const TailorModal = ({
  open,
  onClose,
  resumeText,
  job,
  jobTitle,
  review,
  baseScore,
  onUse,
  onOpenInBuilder,
}: {
  open: boolean;
  onClose: () => void;
  resumeText: string;
  job: string;
  jobTitle: string;
  review: ReviewResult;
  baseScore: number;
  onUse: (text: string, score: number) => void;
  onOpenInBuilder: (text: string) => void;
}) => {
  const lines = useMemo(() => resumeText.split('\n'), [resumeText]);

  // Rewrites whose original bullet can be found are switched on by default
  const rewrites = useMemo(
    () => (review.rewrites ?? []).map((r) => ({ ...r, placeable: locateLine(lines, r.before) >= 0 })),
    [review, lines]
  );
  // Keywords are off by default: only the person knows whether they really have the skill
  const keywords = useMemo(() => {
    const seen = new Set<string>();
    return (review.missing ?? []).filter((m) => {
      const k = m.keyword.trim();
      if (!k || k.length > 40 || seen.has(k.toLowerCase()) || mentions(resumeText, k)) return false;
      seen.add(k.toLowerCase());
      return true;
    });
  }, [review, resumeText]);

  const [onRewrites, setOnRewrites] = useState<Set<number>>(new Set());
  const [onKeywords, setOnKeywords] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setOnRewrites(new Set(rewrites.map((r, i) => (r.placeable ? i : -1)).filter((i) => i >= 0)));
    setOnKeywords(new Set());
  }, [open, rewrites]);

  const tailored = useMemo(
    () => applyTailoring(resumeText, rewrites.filter((_, i) => onRewrites.has(i)), [...onKeywords]),
    [resumeText, rewrites, onRewrites, onKeywords]
  );
  const newScore = useMemo(() => {
    const r = analyzeResume(tailored, job);
    return r.isValidResume ? r.score : baseScore;
  }, [tailored, job, baseScore]);
  const shownScore = useCountUp(newScore, open, 500);
  const delta = newScore - baseScore;
  const changes = onRewrites.size + onKeywords.size;

  const flip = <T,>(set: Set<T>, value: T) => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return next;
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Tailor for ${jobTitle || 'this job'}`}
      description="Pick the changes you agree with. The score updates as you go, and your original stays as it is"
      width="max-w-3xl"
      footer={
        <>
          <button
            onClick={() => {
              navigator.clipboard.writeText(tailored);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className={`btn-ghost mr-auto ${copied ? 'text-primary-600' : ''}`}
          >
            {copied ? <DrawnCheck className="w-4 h-4" /> : <Copy className="w-4 h-4" strokeWidth={1.5} />}
            {copied ? 'Copied' : 'Copy text'}
          </button>
          <button onClick={() => onOpenInBuilder(tailored)} disabled={!changes} className="btn-secondary h-10">
            Open in builder
          </button>
          <button onClick={() => onUse(tailored, newScore)} disabled={!changes} className="btn-primary h-10">
            Use this version
            <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </>
      }
    >
      {/* Score, before and after */}
      <div className="flex items-end justify-between gap-6 rounded-xl bg-neutral-50 border border-neutral-900/[0.06] px-5 py-4">
        <div>
          <p className="text-xs text-neutral-500">Match score</p>
          <p className="mt-1 font-mono text-neutral-900 tabular leading-none">
            <span className="text-[22px] text-neutral-400">{baseScore}</span>
            <span className="mx-3 text-neutral-300">→</span>
            <span className="text-[40px]">{shownScore}</span>
          </p>
        </div>
        <p className={`font-mono text-sm tabular ${delta > 0 ? 'text-primary-600' : 'text-neutral-500'}`}>
          {delta > 0 ? `+${delta}` : delta === 0 ? 'no change' : delta} · {changes} {changes === 1 ? 'change' : 'changes'}
        </p>
      </div>

      {rewrites.length > 0 && (
        <section className="mt-6">
          <h3 className="text-[15px] font-medium tracking-normal mb-3">Bullet rewrites</h3>
          <div className="space-y-2.5">
            {rewrites.map((r, i) => (
              <Toggle key={i} on={onRewrites.has(i)} disabled={!r.placeable} onClick={() => setOnRewrites((s) => flip(s, i))}>
                <span className="block text-sm text-neutral-500 line-through decoration-neutral-300">{r.before}</span>
                <span className="mt-1.5 block text-[15px] text-neutral-900">{r.after}</span>
                <span className="mt-1.5 block text-xs text-neutral-500">
                  {r.placeable ? r.why : 'This bullet could not be found in your resume text, so it cannot be applied here. Copy it by hand if you want it.'}
                </span>
              </Toggle>
            ))}
          </div>
        </section>
      )}

      {keywords.length > 0 && (
        <section className="mt-6">
          <h3 className="text-[15px] font-medium tracking-normal">Keywords you can add</h3>
          <p className="mt-1 mb-3 text-sm text-neutral-500">Only switch on the ones you really have. They are added to your skills line.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {keywords.map((k) => (
              <Toggle key={k.keyword} on={onKeywords.has(k.keyword)} onClick={() => setOnKeywords((s) => flip(s, k.keyword))}>
                <span className="block text-[15px] text-neutral-900">I have {k.keyword}</span>
                <span className="mt-0.5 block text-xs text-neutral-500">{k.where}</span>
              </Toggle>
            ))}
          </div>
        </section>
      )}

      {rewrites.length === 0 && keywords.length === 0 && (
        <p className="mt-6 text-sm text-neutral-600">The review has no changes that can be applied automatically. Run the AI review again for new suggestions.</p>
      )}
    </Modal>
  );
};

export default TailorModal;
