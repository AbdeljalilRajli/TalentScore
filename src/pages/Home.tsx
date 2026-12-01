import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Plus, Minus, Check, X, LayoutTemplate, PenLine, KanbanSquare, Linkedin } from 'lucide-react';
import MarkedResume from '../components/MarkedResume';
import HeroScene from '../components/HeroScene';
import { Segmented } from '../components/ui';
import { analyzeResume, type AnalysisResult, type Requirement } from '../utils/analysis';
import { SAMPLES } from '../data/samples';
import { useInView, useCountUp, prefersReducedMotion } from '../hooks/motion';

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* ---------- Job post with requirements marked ---------- */

const MarkedJobPost = ({
  job,
  requirements,
  showMatch = true,
  className = '',
}: {
  job: string;
  requirements: Requirement[];
  showMatch?: boolean;
  className?: string;
}) => {
  const { re, byText } = useMemo(() => {
    const map = new Map<string, Requirement>();
    for (const r of requirements) if (r.jobText) map.set(r.jobText.toLowerCase(), r);
    const keys = [...map.keys()].sort((a, b) => b.length - a.length);
    return { re: keys.length ? new RegExp(`(?<![a-z0-9])(${keys.map(escapeRe).join('|')})(?![a-z0-9])`, 'gi') : null, byText: map };
  }, [requirements]);

  let i = 0;
  return (
    <div className={`text-[12.5px] leading-[1.65] text-neutral-600 whitespace-pre-wrap ${className}`}>
      {job.split('\n').map((line, li) => {
        if (!line.trim()) return <div key={li} className="h-2.5" />;
        const heading = li === 0 || (line.length < 40 && !/^[-•]/.test(line) && !/[.,]$/.test(line));
        const parts = re ? line.split(re) : [line];
        return (
          <div key={li} className={li === 0 ? 'text-[15px] font-medium text-neutral-900 mb-1' : heading ? 'mt-2 font-medium text-neutral-800' : ''}>
            {parts.map((p, j) => {
              if (j % 2 === 0) return <React.Fragment key={j}>{p}</React.Fragment>;
              const r = byText.get(p.toLowerCase());
              const d = { '--d': `${200 + i++ * 45}ms` } as React.CSSProperties;
              if (!showMatch) {
                return (
                  <span key={j} style={d} className="tick inline underline decoration-neutral-900/40 decoration-1 underline-offset-[3px] text-neutral-900">
                    {p}
                  </span>
                );
              }
              return r?.matched ? (
                <span key={j} className="text-neutral-900 underline decoration-mist-dark decoration-2 underline-offset-[3px]">{p}</span>
              ) : (
                <span key={j} style={d} className="text-neutral-900 underline decoration-wavy decoration-1 underline-offset-[3px] miss-draw">{p}</span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

/* ---------- Live demo across fields ---------- */

const Demo = ({ analyses }: { analyses: AnalysisResult[] }) => {
  // Start on a different sample than the hero shows
  const [idx, setIdx] = useState(2);
  const [run, setRun] = useState(0);
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.2 });
  const [on, setOn] = useState(false);
  const s = SAMPLES[idx];
  const a = analyses[idx];
  const score = useCountUp(a.score, on, 700);

  // Re-run the marks each time the sample changes
  useEffect(() => {
    if (!inView) return;
    setOn(false);
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setOn(true)));
    return () => cancelAnimationFrame(id);
  }, [inView, run]);

  const missing = a.requirements.filter((r) => !r.matched);

  return (
    <section className="section border-t border-neutral-900/10">
      <div className="container-premium" ref={ref}>
        <div className={`grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-6 items-end ${inView ? 'is-in' : ''}`}>
          <div className="max-w-xl reveal">
            <h2>Try it on a different field</h2>
            <p className="mt-4 text-neutral-600">
              Three sample resumes, scored live by the same code that scores yours. It knows the skills and tools of engineering,
              design, marketing, sales, finance, HR, healthcare and law.
            </p>
          </div>
          <div className="reveal" style={{ '--d': '80ms' } as React.CSSProperties}>
            <Segmented
              value={s.id}
              onChange={(v) => {
                setIdx(SAMPLES.findIndex((x) => x.id === v));
                setRun((r) => r + 1);
              }}
              options={SAMPLES.map((x) => ({ value: x.id, label: x.label }))}
            />
          </div>
        </div>

        <div className={`mt-10 grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-5 ${on ? 'is-in' : ''}`}>
          {/* Job post */}
          <div className="card p-5 sm:p-6 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-neutral-900">Job post</span>
              <span className="flex items-center gap-3 text-[11px] text-neutral-500">
                <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-mist-dark" />Covered</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-error-400" />Missing</span>
              </span>
            </div>
            <MarkedJobPost key={`job-${run}`} job={s.job} requirements={a.requirements} />
          </div>

          {/* Resume and result */}
          <div className="flex flex-col gap-5">
            <div className="card p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-x-8 gap-y-4 items-center">
              <div>
                <p className="text-[11px] text-neutral-500">{s.file}</p>
                <p className="font-mono text-[44px] leading-none text-neutral-900 tabular">
                  {score}
                  <span className="text-lg text-neutral-400">/100</span>
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-neutral-500 mb-1.5">
                  Missing {missing.length} of {a.requirements.length}
                </p>
                <p className="text-sm text-neutral-800 leading-relaxed">
                  {missing.length ? missing.slice(0, 5).map((m, i) => (
                    <React.Fragment key={m.term}>
                      {i > 0 && <span className="text-neutral-300">, </span>}
                      <span className="underline decoration-wavy decoration-1 underline-offset-4 decoration-error-400">{m.term}</span>
                      {m.importance === 'required' && <span className="text-neutral-400 text-xs"> req.</span>}
                    </React.Fragment>
                  )) : 'Nothing missing'}
                  {missing.length > 5 && <span className="text-neutral-500"> and {missing.length - 5} more</span>}
                </p>
              </div>
            </div>
            <MarkedResume key={`cv-${run}`} text={s.resume} requirements={a.requirements} animate stagger={55} delay={250} size="sm" />
          </div>
        </div>
      </div>
    </section>
  );
};

/* ---------- Scroll story: how a score is made ---------- */

const STEPS = [
  {
    label: 'Job post',
    title: 'It reads the job post first',
    text: 'Skills, tools and phrases the employer repeats are pulled out of the post and sorted into required, mentioned and nice to have, based on where they appear.',
  },
  {
    label: 'Resume',
    title: 'Then looks for each one in your resume',
    text: 'Every requirement you cover is highlighted where it appears. The rest are listed as missing, required ones first, so you know what to add before you apply.',
  },
  {
    label: 'ATS checks',
    title: 'It checks the file the way an ATS would',
    text: 'Contact details, standard headings, dates, length, numbers in your bullets and passive phrasing. These are what parsers and recruiters trip on.',
  },
  {
    label: 'AI review',
    title: 'The AI review fixes the weak spots',
    text: 'Optional. It rewrites bullets around what the job asks for, without inventing experience or numbers you do not have, and says where each missing keyword fits.',
  },
];

const d = (ms: number) => ({ '--d': `${ms}ms` }) as React.CSSProperties;

/** The body of one step. No chrome of its own: the frame around it never changes. */
const StoryBody = ({ step, a }: { step: number; a: AnalysisResult }) => {
  const s = SAMPLES[1];

  if (step === 0) {
    return <MarkedJobPost job={s.job} requirements={a.requirements} showMatch={false} className="!text-[13px] !leading-[1.7]" />;
  }

  if (step === 1) {
    const missing = a.requirements.filter((r) => !r.matched);
    return (
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_168px] gap-6 h-full">
        <MarkedResume text={s.resume} requirements={a.requirements} animate stagger={70} delay={200} bare />
        <div className="border-t pt-6 sm:border-t-0 sm:pt-0 sm:border-l border-neutral-900/10 sm:pl-6">
          <p className="text-xs text-neutral-500 mb-3">Missing</p>
          <ul className="space-y-2 text-[13px] text-neutral-900">
            {missing.slice(0, 6).map((m, i) => (
              <li key={m.term} className="tick" style={d(400 + i * 60)}>
                <span className="underline decoration-wavy decoration-1 underline-offset-4 decoration-error-400">{m.term}</span>
                {m.importance === 'required' && <span className="block text-[11px] text-neutral-500">Required</span>}
              </li>
            ))}
          </ul>
          {missing.length > 6 && (
            <p className="tick mt-3 text-xs text-neutral-500" style={d(800)}>and {missing.length - 6} more</p>
          )}
        </div>
      </div>
    );
  }

  if (step === 2) {
    return (
      <ul className="divide-y divide-neutral-900/[0.06]">
        {a.checks.map((c, i) => (
          <li key={c.id} className="tick grid grid-cols-[20px_1fr] gap-3 py-3 first:pt-0 text-[13px]" style={d(120 + i * 60)}>
            {c.pass ? (
              <Check className="w-4 h-4 mt-0.5 text-success-500" strokeWidth={2} />
            ) : (
              <X className="w-4 h-4 mt-0.5 text-error-500" strokeWidth={2} />
            )}
            <span>
              <span className="text-neutral-900">{c.label}</span>
              {!c.pass && <span className="block text-neutral-600 mt-0.5">{c.detail}</span>}
            </span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="space-y-6 text-[13px]">
      <div>
        <p className="text-xs text-neutral-500 mb-3">Bullet rewrite</p>
        <p className="tick text-neutral-500 line-through decoration-neutral-300" style={d(100)}>
          Responsible for social media and the company newsletter
        </p>
        <p className="tick mt-3 text-[15px] leading-relaxed text-neutral-900" style={d(400)}>
          Ran the company’s social channels and weekly newsletter for a{' '}
          <mark className="hl hl-draw bg-transparent" style={d(900)}>B2B SaaS</mark> audience, from content plan to reporting
        </p>
        <p className="tick mt-3 text-neutral-600" style={d(600)}>
          Starts with what was done instead of “responsible for”, and names the audience the post asks about. No new numbers added.
        </p>
      </div>
      <div className="tick border-t border-neutral-900/10 pt-6" style={d(800)}>
        <p className="text-xs text-neutral-500 mb-3">Where to add a missing keyword</p>
        <p className="text-neutral-900 font-medium">Google Analytics</p>
        <p className="mt-1 text-neutral-600">Skills section. If you track campaign results there, also name it in the Google Ads bullet.</p>
      </div>
    </div>
  );
};

/** One footer metric per step, always in the same slot */
const storyMetric = (step: number, a: AnalysisResult) => {
  const req = a.requirements;
  if (step === 0) return { value: String(req.length), label: 'requirements found' };
  if (step === 1) return { value: `${req.filter((r) => r.matched).length}/${req.length}`, label: 'covered' };
  if (step === 2) return { value: `${a.checks.filter((c) => c.pass).length}/${a.checks.length}`, label: 'checks passed' };
  return { value: `${a.score}`, label: 'match before fixes' };
};

const Progress = ({ active }: { active: number }) => (
  <div className="flex items-center gap-3">
    <div className="flex gap-1" aria-hidden="true">
      {STEPS.map((_, i) => (
        <span
          key={i}
          className={`h-1 w-6 rounded-full transition-colors duration-300 ${
            i === active ? 'bg-primary-500' : i < active ? 'bg-neutral-900/40' : 'bg-neutral-900/10'
          }`}
        />
      ))}
    </div>
    <span className="font-mono text-xs text-neutral-500 tabular">
      {String(active + 1).padStart(2, '0')}/{String(STEPS.length).padStart(2, '0')}
    </span>
  </div>
);

/**
  The frame stays put while you scroll: same surface, same header and footer.
  Only the step label, the body and the footer metric crossfade.
*/
const StoryFrame = ({ active, a, stacked = true }: { active: number; a: AnalysisResult; stacked?: boolean }) => {
  const steps = stacked ? STEPS.map((_, i) => i) : [active];
  const swap = (i: number) =>
    stacked
      ? `absolute inset-0 transition-[opacity,transform] duration-500 ease-out ${i === active ? 'opacity-100 translate-y-0 is-in' : 'opacity-0 translate-y-2 pointer-events-none'}`
      : 'is-in';

  return (
    <div className={`rounded-2xl border border-neutral-900/10 bg-paper overflow-hidden flex flex-col ${stacked ? 'h-[600px]' : ''}`}>
      <div className="h-12 shrink-0 px-6 flex items-center justify-between border-b border-neutral-900/10">
        <div className="relative h-5 flex-1">
          {steps.map((i) => (
            <span key={i} className={`text-sm font-medium text-neutral-900 ${stacked ? `absolute left-0 top-0 transition-opacity duration-300 ${i === active ? 'opacity-100' : 'opacity-0'}` : ''}`}>
              {STEPS[i].label}
            </span>
          ))}
        </div>
        <Progress active={active} />
      </div>

      <div className={`relative ${stacked ? 'flex-1' : ''}`}>
        {steps.map((i) => (
          <div key={i} aria-hidden={stacked && i !== active} className={`${swap(i)} p-6 overflow-hidden ${stacked ? '[mask-image:linear-gradient(to_bottom,black_calc(100%-48px),transparent)]' : ''}`}>
            <StoryBody step={i} a={a} />
          </div>
        ))}
      </div>

      <div className="h-12 shrink-0 px-6 flex items-center justify-between border-t border-neutral-900/10 bg-neutral-50/60">
        <span className="hidden sm:block font-mono text-xs text-neutral-500 truncate">
          {SAMPLES[1].file} · {a.jobTitle}
        </span>
        <span className="relative h-5 sm:min-w-[180px] text-right">
          {steps.map((i) => {
            const m = storyMetric(i, a);
            return (
              <span key={i} className={`text-xs text-neutral-500 whitespace-nowrap ${stacked ? `absolute right-0 top-0 transition-opacity duration-300 ${i === active ? 'opacity-100' : 'opacity-0'}` : ''}`}>
                <span className="font-mono text-sm text-neutral-900 tabular">{m.value}</span> {m.label}
              </span>
            );
          })}
        </span>
      </div>
    </div>
  );
};

const Story = ({ a }: { a: AnalysisResult }) => {
  const [active, setActive] = useState(0);
  const stepRefs = useRef<Array<HTMLLIElement | null>>([]);
  const head = useInView<HTMLDivElement>();

  useEffect(() => {
    const els = stepRefs.current.filter(Boolean) as HTMLLIElement[];
    if (!els.length || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
      },
      // A step is active while it crosses the vertical middle of the viewport
      { rootMargin: '-50% 0px -50% 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section id="how-it-works" className="section bg-paper border-y border-neutral-900/10 scroll-mt-16">
      <div className="container-premium">
        <div ref={head.ref} className={`max-w-xl ${head.inView ? 'is-in' : ''}`}>
          <h2 className="reveal">How a score is put together</h2>
          <p className="reveal mt-4 text-neutral-600" style={d(80)}>
            The same four steps run every time you score a resume. Here they are on the marketing sample.
          </p>
        </div>

        <div className="mt-16 grid grid-cols-1 lg:grid-cols-[5fr_7fr] gap-12 lg:gap-16 items-start">
          <ol className="min-w-0">
            {STEPS.map((st, i) => (
              <li
                key={st.title}
                ref={(el) => {
                  stepRefs.current[i] = el;
                }}
                data-step={i}
                className="lg:h-[600px] lg:pt-[72px] py-8 lg:pb-0 first:pt-0 lg:first:pt-[72px]"
              >
                <div
                  className={`border-l-2 pl-6 transition-[border-color,opacity] duration-300 ${
                    active === i ? 'border-primary-500 lg:opacity-100' : 'border-neutral-900/10 lg:opacity-40'
                  }`}
                >
                  <span className="font-mono text-sm text-primary-600">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="mt-2 text-2xl leading-tight">{st.title}</h3>
                  <p className="mt-3 text-[15px] max-w-sm">{st.text}</p>
                </div>
                <div className="lg:hidden mt-8">
                  <StoryFrame active={i} a={a} stacked={false} />
                </div>
              </li>
            ))}
          </ol>

          <div className="hidden lg:block sticky top-[calc(50vh-268px)]">
            <StoryFrame active={active} a={a} />
          </div>
        </div>
      </div>
    </section>
  );
};

/* ---------- After the score: tools with a board preview ---------- */

type BoardItem = { c: string; r: string; s: number; f?: string };

const BOARD: Array<{ col: string; items: BoardItem[] }> = [
  {
    col: 'Applied',
    items: [
      { c: 'Northwind Bank', r: 'Product Designer', s: 74, f: 'Follow up Dec 4' },
      { c: 'Orla Travel', r: 'UX Designer', s: 81 },
      { c: 'Fieldnote', r: 'Product Designer', s: 68, f: 'Follow up Dec 9' },
    ],
  },
  {
    col: 'Interviewing',
    items: [
      { c: 'Lumen Health', r: 'Senior Product Designer', s: 90, f: 'Panel Dec 6' },
      { c: 'Harbor & Co', r: 'Design Lead', s: 77 },
    ],
  },
  { col: 'Offer', items: [{ c: 'Tidepool Studio', r: 'Senior UX Designer', s: 86 }] },
];

/** A small copy of the tracker, framed like the walkthrough: header, body, footer */
const MiniBoard = () => {
  const all = BOARD.flatMap((c) => c.items);
  return (
    <div className="h-full rounded-2xl border border-neutral-900/10 bg-paper overflow-hidden flex flex-col" aria-hidden="true">
      <div className="h-12 shrink-0 px-5 flex items-center justify-between border-b border-neutral-900/10">
        <span className="text-sm font-medium text-neutral-900">Applications</span>
        <span className="font-mono text-xs text-neutral-500 tabular">{all.length} active</span>
      </div>

      <div className="flex-1 grid grid-cols-3 gap-3 p-4 bg-neutral-100/70">
        {BOARD.map((col, ci) => (
          <div key={col.col} className="min-w-0 flex flex-col">
            <p className="px-1 pb-3 flex justify-between text-[11px] text-neutral-600">
              {col.col}
              <span className="font-mono text-neutral-400">{col.items.length}</span>
            </p>
            <div className="space-y-2">
              {col.items.map((it, i) => (
                <div
                  key={it.c}
                  className="reveal rounded-lg bg-paper border border-neutral-900/10 p-3"
                  style={{ '--d': `${200 + ci * 120 + i * 80}ms` } as React.CSSProperties}
                >
                  <div className="flex justify-between gap-2">
                    <p className="text-[12px] font-medium text-neutral-900 truncate">{it.c}</p>
                    <span className="font-mono text-[11px] text-neutral-600 tabular">{it.s}</span>
                  </div>
                  <p className="text-[11px] text-neutral-500 truncate">{it.r}</p>
                  {it.f && <p className="mt-2 text-[11px] text-primary-600">{it.f}</p>}
                </div>
              ))}
            </div>
            <div className="mt-2 flex-1 min-h-[48px] rounded-lg border border-dashed border-neutral-900/10" />
          </div>
        ))}
      </div>

      <div className="h-12 shrink-0 px-5 flex items-center justify-between gap-4 border-t border-neutral-900/10">
        <span className="text-xs text-neutral-500 truncate">Saved from an analysis, the score stays with it</span>
        <span className="text-xs text-neutral-500 whitespace-nowrap">
          <span className="font-mono text-sm text-neutral-900 tabular">50%</span>{' '}response rate
        </span>
      </div>
    </div>
  );
};

const tools = [
  { icon: LayoutTemplate, title: 'Resume builder', text: 'Four ATS-safe layouts, drag and drop sections, PDF export. Import the resume you already have instead of retyping it.', href: '/templates' },
  { icon: PenLine, title: 'Cover letters', text: 'A first draft from your resume and the job post, in the tone you pick, saved to your account.', href: '/cover-letter' },
  { icon: KanbanSquare, title: 'Application tracker', text: 'Every application on one board, with the match score it had, follow-up dates and your response rate.', href: '/tracker' },
  { icon: Linkedin, title: 'LinkedIn profile', text: 'Headline, About and experience text built from a saved resume, with a profile strength check.', href: '/linkedin' },
];

const Tools = () => {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <section className="section">
      <div ref={ref} className={`container-premium ${inView ? 'is-in' : ''}`}>
        <div className="max-w-xl">
          <h2 className="reveal">After the score</h2>
          <p className="reveal mt-4 text-neutral-600" style={{ '--d': '80ms' } as React.CSSProperties}>
            Fix the resume, write the letter and keep every application in one place.
          </p>
        </div>
        <div className="mt-16 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-stretch">
          <div className="reveal" style={{ '--d': '120ms' } as React.CSSProperties}>
            <MiniBoard />
          </div>
          <ul className="flex flex-col divide-y divide-neutral-900/10 border-y border-neutral-900/10">
            {tools.map((t, i) => (
              <li key={t.href} className="reveal flex-1 flex" style={{ '--d': `${160 + i * 70}ms` } as React.CSSProperties}>
                <a href={t.href} className="group w-full grid grid-cols-[20px_1fr_auto] gap-4 items-start content-center py-6">
                  <t.icon className="w-5 h-5 mt-0.5 text-neutral-500" strokeWidth={1.5} />
                  <span>
                    <span className="block text-[17px] font-medium text-neutral-900">{t.title}</span>
                    <span className="block mt-1 text-[15px] text-neutral-600">{t.text}</span>
                  </span>
                  <ArrowRight className="w-4 h-4 mt-1.5 text-neutral-400 transition-[color,transform] duration-150 group-hover:text-neutral-900 group-hover:translate-x-0.5" strokeWidth={1.5} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

/* ---------- FAQ ---------- */

const faqs = [
  {
    q: 'How is the score calculated?',
    a: 'Keyword coverage counts for 45%, weighted so required items matter more than nice-to-haves. Role fit is 20%: whether your resume uses the job title and has the years the post asks for. Measurable results are 15%: bullets with numbers and strong verbs. Structure is 20%: the ATS checks. All of it runs in your browser without AI.',
  },
  {
    q: 'What does the AI do?',
    a: 'The AI review is optional. When you ask for it, your resume text and the job post are sent to Google Gemini, which suggests bullet rewrites and where to add missing keywords. It never runs on its own and has a daily limit. TalentScore uses the free Gemini tier, where Google may use what is sent to improve its models, so the Privacy page has the details.',
  },
  {
    q: 'Is my resume stored?',
    a: 'Scoring happens in your browser and nothing is saved. If you sign in and save a resume in the builder, or add applications to the tracker, those are stored in your account so you can open them on any device. You can delete them one by one, or delete your whole account from the account menu.',
  },
  {
    q: 'Which files work?',
    a: 'PDF, DOCX and TXT. A PDF needs real text in it: a scanned image of a resume cannot be read. If yours is scanned, export it again from Word or Google Docs, or paste the text instead.',
  },
  {
    q: 'Is it free?',
    a: 'Yes. Scoring, the builder and the tracker are free with no limit. AI features use a free model and have a daily cap per person.',
  },
];

const Faq = () => {
  const [open, setOpen] = useState<number | null>(0);
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <section className="section border-t border-neutral-900/10">
      <div ref={ref} className={`container-premium grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-12 lg:gap-20 ${inView ? 'is-in' : ''}`}>
        <h2 className="reveal">What happens to your resume</h2>
        <div className="reveal border-t border-neutral-900/15" style={{ '--d': '80ms' } as React.CSSProperties}>
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={f.q} className="border-b border-neutral-900/10">
                <button onClick={() => setOpen(isOpen ? null : i)} className="w-full flex items-center justify-between gap-6 py-5 text-left" aria-expanded={isOpen}>
                  <span className="text-[17px] font-medium text-neutral-900">{f.q}</span>
                  {isOpen ? <Minus className="w-4 h-4 shrink-0 text-neutral-500" strokeWidth={1.5} /> : <Plus className="w-4 h-4 shrink-0 text-neutral-500" strokeWidth={1.5} />}
                </button>
                <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                  <div className="overflow-hidden">
                    <p className="pb-6 pr-10 text-[15px]">{f.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/* ---------- Page ---------- */

const Home: React.FC = () => {
  const analyses = useMemo(() => SAMPLES.map((s) => analyzeResume(s.resume, s.job)), []);
  const closing = useInView<HTMLDivElement>();
  // Hero entrance: add is-in after the first paint so the transitions run
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => cancelAnimationFrame(id);
  }, []);
  const scrollToSteps = () => document.getElementById('how-it-works')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });

  return (
    <div className="bg-neutral-50">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-neutral-900/10">
        <div className="container-premium grid grid-cols-1 lg:grid-cols-[0.92fr_1.08fr] gap-12 lg:gap-12 lg:h-[clamp(640px,calc(100vh-64px),820px)]">
          <div className={`self-center pt-14 md:pt-20 lg:py-16 ${ready ? 'is-in' : ''}`}>
            <h1 className="reveal font-display font-normal text-[46px] leading-[1.02] md:text-[66px] tracking-[-0.02em] text-neutral-900">
              Score your resume against the{' '}
              <span className="hl hl-draw whitespace-nowrap" style={{ '--d': '350ms' } as React.CSSProperties}>exact job</span> you want
            </h1>
            <p className="reveal mt-6 text-lg text-neutral-600 max-w-[34rem]" style={{ '--d': '80ms' } as React.CSSProperties}>
              Paste a job post and upload your resume. See which requirements you cover, which are missing, and what an applicant
              tracking system will trip on, before you hit apply.
            </p>
            <div className="reveal mt-9 flex flex-wrap gap-3" style={{ '--d': '140ms' } as React.CSSProperties}>
              <a href="/analyze" className="btn-primary">
                Score my resume
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </a>
              <button onClick={scrollToSteps} className="btn-secondary">How a score works</button>
            </div>
            <dl className="reveal mt-10 grid grid-cols-3 max-w-md border-t border-neutral-900/10 pt-5" style={{ '--d': '200ms' } as React.CSSProperties}>
              {[
                ['Files', 'PDF, DOCX, TXT'],
                ['Runs', 'In your browser'],
                ['Account', 'Not needed'],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-neutral-500">{k}</dt>
                  <dd className="mt-1 text-sm text-neutral-900">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative pt-6 lg:pt-14 -mb-px">
            <HeroScene a={analyses[0]} ready={ready} />
          </div>
        </div>
      </section>

      <Demo analyses={analyses} />
      <Story a={analyses[1]} />
      <Tools />
      <Faq />

      {/* Closing: runs straight into the footer */}
      <section className="bg-neutral-900 text-neutral-50 border-b border-neutral-50/10">
        <div ref={closing.ref} className={`container-premium py-20 md:py-28 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-10 items-end ${closing.inView ? 'is-in' : ''}`}>
          <h2 className="reveal font-display font-normal text-neutral-50 text-[40px] md:text-[56px] leading-[1.02] max-w-2xl">
            Have a job post open in another tab?
          </h2>
          <div className="reveal" style={{ '--d': '100ms' } as React.CSSProperties}>
            <p className="text-neutral-300 max-w-xs mb-5">Paste it in and see where your resume stands before you apply.</p>
            <a href="/analyze" className="inline-flex h-11 items-center gap-2 px-5 rounded-lg bg-neutral-50 text-neutral-900 font-medium transition-[background-color,transform] hover:bg-white active:scale-[0.98]">
              Score my resume
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
