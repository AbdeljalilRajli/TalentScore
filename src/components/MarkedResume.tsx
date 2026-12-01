import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Requirement } from '../utils/analysis';

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isHeading = (line: string) => {
  const t = line.trim();
  return t.length < 34 && /^[A-ZÀ-Ý][A-Za-zÀ-ÿ &/]+$/.test(t) && !/[.,;:]/.test(t);
};

const IMPORTANCE: Record<Requirement['importance'], string> = {
  required: 'Required',
  mentioned: 'Mentioned',
  preferred: 'Nice to have',
};

interface Props {
  text: string;
  requirements: Requirement[];
  /** Draw the highlighter in sequence when the parent gets the is-in class */
  animate?: boolean;
  /** Milliseconds between marks when animating */
  stagger?: number;
  /** Delay before the first mark */
  delay?: number;
  size?: 'sm' | 'md';
  /** No paper sheet around it, for use inside another frame */
  bare?: boolean;
  className?: string;
}

interface Tip {
  x: number;
  y: number;
  term: string;
  importance: Requirement['importance'];
  /** Slide from the previous mark instead of appearing in place */
  glide: boolean;
}

/**
  One tooltip per sheet. Moving between marks slides it across and morphs its width
  to the new label, instead of a fresh tooltip popping up for every word.
*/
const MarkTooltip = ({ tip, visible }: { tip: Tip | null; visible: boolean }) => {
  const inner = useRef<HTMLSpanElement>(null);
  const [w, setW] = useState<number | undefined>(undefined);

  useLayoutEffect(() => {
    if (inner.current) setW(inner.current.offsetWidth);
  }, [tip?.term, tip?.importance]);

  if (!tip) return null;
  const motion = tip.glide ? 'transition-[transform,opacity] duration-200 ease-out' : 'transition-opacity duration-150';

  return (
    <div
      role="tooltip"
      aria-hidden={!visible}
      className={`pointer-events-none absolute left-0 top-0 z-30 ${motion} ${visible ? 'opacity-100' : 'opacity-0'}`}
      style={{ transform: `translate(${tip.x}px, ${tip.y}px) translate(-50%, calc(-100% - 8px))` }}
    >
      <div
        className={`overflow-hidden rounded-md bg-neutral-900 shadow-strong ${tip.glide ? 'transition-[width] duration-200 ease-out' : ''}`}
        style={{ width: w }}
      >
        <span ref={inner} className="inline-flex items-center gap-1.5 whitespace-nowrap h-7 px-2.5 text-[12px] leading-none text-paper">
          <span className="w-1.5 h-1.5 rounded-[1px] bg-highlight" />
          <span className="text-paper/60">Covers</span>
          <span className="font-medium">{tip.term}</span>
          <span className="text-paper/60">· {IMPORTANCE[tip.importance]}</span>
        </span>
      </div>
      <span className="absolute left-1/2 -bottom-1 -ml-1 w-2 h-2 rotate-45 bg-neutral-900" />
    </div>
  );
};

/** A resume rendered as a sheet of paper, with every term that covers a requirement highlighted. */
const MarkedResume: React.FC<Props> = ({ text, requirements, animate = false, stagger = 90, delay = 0, size = 'md', bare = false, className = '' }) => {
  const { re, lookup } = useMemo(() => {
    const terms = new Map<string, Requirement>();
    for (const r of requirements) if (r.matched && r.matchText) terms.set(r.matchText.toLowerCase(), r);
    const keys = [...terms.keys()].sort((a, b) => b.length - a.length);
    return {
      re: keys.length ? new RegExp(`(?<![a-z0-9])(${keys.map(escapeRe).join('|')})(?![a-z0-9])`, 'gi') : null,
      lookup: terms,
    };
  }, [requirements]);

  const root = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const [visible, setVisible] = useState(false);
  const hideTimer = useRef<number | undefined>(undefined);

  const onOver = (e: React.MouseEvent) => {
    const mark = (e.target as HTMLElement).closest<HTMLElement>('mark[data-key]');
    if (!mark || !root.current?.contains(mark)) return;
    const req = lookup.get(mark.dataset.key ?? '');
    if (!req) return;
    window.clearTimeout(hideTimer.current);
    setTip({
      // Offsets are relative to the sheet, so this also works on the rotated hero sheet
      x: mark.offsetLeft + mark.offsetWidth / 2,
      y: mark.offsetTop,
      term: req.term,
      importance: req.importance,
      glide: visible,
    });
    setVisible(true);
  };

  const onOut = (e: React.MouseEvent) => {
    const to = (e.relatedTarget as HTMLElement | null)?.closest?.('mark[data-key]');
    if (to && root.current?.contains(to)) return;
    window.clearTimeout(hideTimer.current);
    // A short grace period so moving between nearby marks keeps one tooltip gliding
    hideTimer.current = window.setTimeout(() => setVisible(false), 140);
  };

  let markIndex = 0;
  const sizing = bare
    ? 'text-[13px] leading-[1.7]'
    : size === 'sm'
      ? 'px-6 py-6 sm:px-7 sm:py-7 text-[12.5px] leading-[1.65]'
      : 'px-6 py-7 sm:px-10 sm:py-10 text-[13.5px] leading-[1.7]';

  return (
    <div
      ref={root}
      onMouseOver={onOver}
      onMouseOut={onOut}
      className={`relative ${bare ? '' : 'sheet'} ${sizing} text-neutral-700 whitespace-pre-wrap break-words ${className}`}
    >
      {text.split('\n').map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-3" />;
        const parts = re ? line.split(re) : [line];
        const first = i === 0;
        return (
          <div
            key={i}
            className={
              first
                ? 'text-[1.3em] font-semibold text-neutral-900 leading-tight'
                : isHeading(line)
                  ? 'mt-3 mb-1 font-medium text-neutral-900'
                  : ''
            }
          >
            {parts.map((p, j) => {
              if (j % 2 === 0) return <React.Fragment key={j}>{p}</React.Fragment>;
              const d = delay + markIndex++ * stagger;
              return (
                <mark
                  key={j}
                  data-key={p.toLowerCase()}
                  className={`hl bg-transparent cursor-default ${animate ? 'hl-draw' : ''}`}
                  style={animate ? ({ '--d': `${d}ms` } as React.CSSProperties) : undefined}
                >
                  {p}
                </mark>
              );
            })}
          </div>
        );
      })}
      <MarkTooltip tip={tip} visible={visible} />
    </div>
  );
};

export default MarkedResume;
