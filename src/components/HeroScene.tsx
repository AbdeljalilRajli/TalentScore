import React, { useEffect, useState } from 'react';
import MarkedResume from './MarkedResume';
import type { AnalysisResult } from '../utils/analysis';
import { useCountUp, prefersReducedMotion } from '../hooks/motion';

/*
  The homepage hero: a recruiter's desk.
  A job post lies behind, the resume on top of it with the highlighter marks,
  a score slip stapled to the corner and the highlighter itself resting on the page.
  Everything enters once, then the marks draw and the score counts up.
*/

const RESUME_EXCERPT = `Maya Okafor
Product Designer · Lisbon · maya.okafor@mail.com

Experience
Product Designer, Lumen Health  2021 - Present
• Led the redesign of patient onboarding, cutting drop-off by 31% through user research and weekly testing
• Built and maintained the design system used by 4 product squads
• Shipped interactive prototypes in Figma for every major release
UX Designer, Tidepool Studio  2018 - 2021
• Designed booking flows for 12 hospitality clients with accessibility reviews
• Ran stakeholder workshops to align scope before build

Education
BA Communication Design, University of Porto`;

const JOB_LINES = [
  ['5+ years in ', 'product design'],
  ['Expert in ', 'Figma', ' and ', 'prototyping'],
  ['', 'A/B testing', ' and experimentation'],
  ['', 'Stakeholder management'],
  ['', 'Accessibility', ' (WCAG) knowledge'],
  ['Nice to have: ', 'mentoring'],
];

const Highlighter = () => (
  <svg viewBox="0 0 320 48" className="w-full h-auto" aria-hidden="true">
    <defs>
      <linearGradient id="hs-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#173A50" />
        <stop offset="0.5" stopColor="#09324A" />
        <stop offset="1" stopColor="#05223A" />
      </linearGradient>
      <linearGradient id="hs-cap" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFD6B" />
        <stop offset="0.55" stopColor="#FFFB08" />
        <stop offset="1" stopColor="#D9D500" />
      </linearGradient>
      <linearGradient id="hs-collar" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ECEAE0" />
        <stop offset="1" stopColor="#B9B6A5" />
      </linearGradient>
    </defs>
    {/* cap */}
    <rect x="2" y="7" width="70" height="34" rx="8" fill="url(#hs-cap)" />
    <rect x="14" y="3" width="44" height="7" rx="3" fill="#E8E400" />
    <rect x="66" y="7" width="8" height="34" fill="#C9C500" opacity="0.6" />
    {/* body */}
    <rect x="72" y="8" width="176" height="32" rx="4" fill="url(#hs-body)" />
    <rect x="80" y="12" width="160" height="3" rx="1.5" fill="#FFFFFF" opacity="0.14" />
    <text x="98" y="29" fontFamily="Instrument Sans, sans-serif" fontSize="11" fontWeight="600" letterSpacing="0.5" fill="#F3F2EA" opacity="0.85">
      TalentScore
    </text>
    {/* collar and chisel tip */}
    <path d="M248 10 L272 14 L272 34 L248 38 Z" fill="url(#hs-collar)" />
    <path d="M272 16 L306 20 L310 24 L306 28 L272 32 Z" fill="url(#hs-cap)" />
    <path d="M300 20 L310 24 L300 28 Z" fill="#E8E400" />
  </svg>
);

const Enter = ({ d, className = '', children }: { d: number; className?: string; children: React.ReactNode }) => (
  <div className={`reveal ${className}`} style={{ '--d': `${d}ms` } as React.CSSProperties}>
    {children}
  </div>
);

const HeroScene = ({ a, ready }: { a: AnalysisResult; ready: boolean }) => {
  const reqs = a.requirements;
  const matched = reqs.filter((r) => r.matched).length;
  const missing = reqs.filter((r) => !r.matched).slice(0, 3);

  const markStart = 750;
  const stagger = 120;
  const marksInExcerpt = 9;
  const doneAt = markStart + marksInExcerpt * stagger;

  const [scoring, setScoring] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setScoring(true), prefersReducedMotion() ? 0 : markStart);
    return () => clearTimeout(t);
  }, [ready]);

  const countFor = doneAt - markStart;
  const score = useCountUp(a.score, scoring, countFor);
  const count = useCountUp(matched, scoring, countFor);

  return (
    <div className={`relative w-full h-[460px] sm:h-[540px] lg:h-full ${ready ? 'is-in' : ''}`} aria-label="A resume marked up against a job post">
      {/* Job post, behind */}
      <Enter d={0} className="absolute left-0 top-[4%] w-[62%] z-10">
        <div className="-rotate-[5deg] origin-bottom-left rounded-[3px] bg-paper border border-neutral-900/10 shadow-sheet p-5 sm:p-6">
          <p className="font-mono text-[10px] text-neutral-500">Job post</p>
          <p className="mt-2 text-[15px] sm:text-[17px] font-medium text-neutral-900 leading-tight">Senior Product Designer</p>
          <p className="text-[11px] text-neutral-500">Lumen Health · Lisbon or remote</p>
          <p className="mt-4 text-[11px] font-medium text-neutral-800">Requirements</p>
          <ul className="mt-1.5 space-y-1 text-[11px] sm:text-[12px] text-neutral-600">
            {JOB_LINES.map((parts, i) => (
              <li key={i}>
                {parts.map((p, j) =>
                  j % 2 === 1 ? (
                    <span key={j} className="text-neutral-900 underline decoration-neutral-900/35 underline-offset-[3px]">{p}</span>
                  ) : (
                    <React.Fragment key={j}>{p}</React.Fragment>
                  )
                )}
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-1.5">
            <div className="h-1.5 w-[86%] rounded-full bg-neutral-900/[0.06]" />
            <div className="h-1.5 w-[70%] rounded-full bg-neutral-900/[0.06]" />
            <div className="h-1.5 w-[78%] rounded-full bg-neutral-900/[0.06]" />
          </div>
        </div>
      </Enter>

      {/* Resume, on top, running past the bottom of the hero */}
      <Enter d={120} className="absolute right-[3%] top-[30%] sm:top-[15%] -bottom-16 w-[80%] sm:w-[70%] z-20">
        <div className="rotate-[2deg] origin-top-right h-full">
          <MarkedResume
            text={RESUME_EXCERPT}
            requirements={reqs}
            animate
            delay={markStart}
            stagger={stagger}
            size="sm"
            className="h-full !rounded-[3px] !px-6 !pt-6 sm:!px-8 sm:!pt-8"
          />
        </div>
      </Enter>

      {/* The highlighter, resting across the page */}
      <Enter d={360} className="absolute z-30 left-[14%] sm:left-[22%] bottom-[12%] sm:bottom-[14%] w-[56%] sm:w-[48%] max-w-[320px]">
        <div className="-rotate-[22deg] [filter:drop-shadow(0_14px_12px_rgba(9,50,74,0.28))_drop-shadow(0_2px_2px_rgba(9,50,74,0.2))]">
          <Highlighter />
        </div>
      </Enter>

      {/* Score slip stapled to the corner */}
      <Enter d={260} className="absolute z-40 right-0 top-0 w-[148px] sm:w-[196px]">
        <div className="relative rotate-[4deg] rounded-[3px] bg-white border border-neutral-900/10 shadow-strong p-4">
          <span className="absolute -top-1 left-7 h-2 w-9 rounded-[2px] bg-gradient-to-b from-neutral-300 to-neutral-400 shadow-sm" aria-hidden="true" />
          <div className="flex items-baseline justify-between text-[10px] text-neutral-500">
            <span>Match</span>
            <span className="font-mono hidden sm:inline">maya-okafor.pdf</span>
          </div>
          <p className="mt-1 font-mono text-[34px] sm:text-[42px] leading-none text-neutral-900 tabular">
            {score}
            <span className="text-[14px] text-neutral-400">/100</span>
          </p>
          <div className="mt-3 h-1 rounded-full bg-neutral-900/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-primary-500 transition-[width] ease-out"
              style={{ width: `${scoring ? a.score : 0}%`, transitionDuration: `${countFor}ms` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-neutral-600 tabular">
            {count} of {reqs.length} requirements
          </p>
          <div className="mt-3 pt-3 border-t border-dashed border-neutral-900/15">
            <p className="text-[10px] text-neutral-500 mb-1">Missing</p>
            <ul className="space-y-0.5 text-[12px] text-neutral-800">
              {missing.map((m, i) => (
                <li
                  key={m.term}
                  className="w-fit underline decoration-wavy decoration-1 underline-offset-4 miss-draw"
                  style={{ '--d': `${doneAt + i * 140}ms` } as React.CSSProperties}
                >
                  {m.term}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Enter>
    </div>
  );
};

export default HeroScene;
