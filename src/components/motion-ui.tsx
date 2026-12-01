import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useStream } from '../hooks/motion';
import { Spinner } from './ui';

/* ---------- Check mark that draws itself ---------- */

export const DrawnCheck = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="tick-draw" />
  </svg>
);

/* ---------- Loading to success button ---------- */

type ActionButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  busy?: boolean;
  done?: boolean;
  icon?: ReactNode;
  label: ReactNode;
  busyLabel?: ReactNode;
  doneLabel?: ReactNode;
};

/**
  One button, three states stacked in the same cell so the width never jumps.
  While busy it stays at full strength instead of fading like a disabled button.
*/
export const ActionButton = ({
  busy = false,
  done = false,
  icon,
  label,
  busyLabel,
  doneLabel = 'Done',
  className = 'btn-primary',
  onClick,
  disabled,
  ...rest
}: ActionButtonProps) => {
  const state = done ? 'done' : busy ? 'busy' : 'idle';
  const layer = (s: typeof state) =>
    `[grid-area:1/1] inline-flex items-center justify-center gap-2 transition-[opacity,transform] duration-200 ease-out ${
      state === s ? 'opacity-100 translate-y-0' : s === 'idle' || (s === 'busy' && state === 'done') ? 'opacity-0 -translate-y-1.5' : 'opacity-0 translate-y-1.5'
    }`;

  return (
    <button
      {...rest}
      disabled={disabled && state === 'idle'}
      aria-busy={busy}
      onClick={state === 'idle' ? onClick : undefined}
      className={`${className} ${state !== 'idle' ? 'cursor-default' : ''} ${done ? 'is-done' : ''}`}
    >
      <span className="grid items-center justify-items-center" aria-live="polite">
        <span className={layer('idle')} aria-hidden={state !== 'idle'}>
          {icon}
          {label}
        </span>
        <span className={layer('busy')} aria-hidden={state !== 'busy'}>
          <Spinner />
          {busyLabel ?? label}
        </span>
        <span className={layer('done')} aria-hidden={state !== 'done'}>
          {done ? <DrawnCheck /> : <span className="w-4 h-4" />}
          {doneLabel}
        </span>
      </span>
    </button>
  );
};

/* ---------- Streaming text ---------- */

/**
  Text that arrives word by word. The part still to come is laid out invisibly,
  so the block has its final height from the first frame and nothing below it moves.
*/
export const Stream = ({
  text,
  active = true,
  delay = 0,
  onDone,
  className = '',
}: {
  text: string;
  active?: boolean;
  delay?: number;
  onDone?: () => void;
  className?: string;
}) => {
  const n = useStream(text, active, delay, onDone);
  const streaming = n < text.length;
  return (
    <span className={className}>
      {streaming && <span className="sr-only">{text}</span>}
      <span aria-hidden={streaming}>
        {text.slice(0, n)}
        {streaming && (
          <>
            {n > 0 && <span className="stream-caret" />}
            <span className="text-transparent select-none">{text.slice(n)}</span>
          </>
        )}
      </span>
    </span>
  );
};

/* ---------- AI thinking state ---------- */

/** What the AI is doing, cycling through steps, over placeholder lines in the shape of the answer. */
export const Thinking = ({ steps, lines = [100, 92, 64], className = '' }: { steps: string[]; lines?: number[]; className?: string }) => {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((v) => Math.min(v + 1, steps.length - 1)), 1700);
    return () => clearInterval(t);
  }, [steps.length]);

  return (
    <div className={className} role="status">
      <div className="relative h-5 overflow-hidden">
        {steps.map((s, j) => (
          <p
            key={s}
            className={`absolute inset-x-0 top-0 text-sm font-medium shimmer-text transition-[opacity,transform] duration-300 ease-out ${
              j === i ? 'opacity-100 translate-y-0' : j < i ? 'opacity-0 -translate-y-3' : 'opacity-0 translate-y-3'
            }`}
            aria-hidden={j !== i}
          >
            {s}
          </p>
        ))}
      </div>
      <div className="mt-4 space-y-2.5" aria-hidden="true">
        {lines.map((w, j) => (
          <div key={j} className="h-2.5 rounded-full shimmer-line" style={{ width: `${w}%`, animationDelay: `${j * 120}ms` }} />
        ))}
      </div>
    </div>
  );
};

/* ---------- File drop ---------- */

const ACCEPT = ['pdf', 'docx', 'txt'];
const extOf = (name: string) => name.split('.').pop()?.toLowerCase() ?? '';

/** A small sheet of paper, the drop zone's one illustration */
const SheetGlyph = ({ kind, lit, reading }: { kind?: string; lit?: boolean; reading?: boolean }) => (
  <div className="relative w-[64px] h-[84px] rounded-[3px] bg-white border border-neutral-900/10 shadow-sheet overflow-hidden">
    <div className="absolute inset-x-2.5 top-3 space-y-[7px]">
      <div className="h-[5px] w-[58%] rounded-full bg-neutral-900/70" />
      <div className="h-[3px] w-full rounded-full bg-neutral-900/10" />
      <div className="relative h-[3px] w-[82%] rounded-full bg-neutral-900/10">
        <span
          className="absolute -inset-y-[2px] left-0 rounded-[1px] bg-highlight transition-[width] duration-500 ease-out"
          style={{ width: lit ? '70%' : '0%', transitionDelay: lit ? '260ms' : '0ms' }}
        />
      </div>
      <div className="h-[3px] w-[90%] rounded-full bg-neutral-900/10" />
      <div className="relative h-[3px] w-[70%] rounded-full bg-neutral-900/10">
        <span
          className="absolute -inset-y-[2px] left-[20%] rounded-[1px] bg-highlight transition-[width] duration-500 ease-out"
          style={{ width: lit ? '55%' : '0%', transitionDelay: lit ? '420ms' : '0ms' }}
        />
      </div>
      <div className="h-[3px] w-[86%] rounded-full bg-neutral-900/10" />
    </div>
    {kind && (
      <span className="absolute bottom-1.5 right-1.5 rounded-[2px] bg-neutral-900 px-1 font-mono text-[8px] leading-[12px] text-paper uppercase">{kind}</span>
    )}
    {reading && <span className="absolute inset-x-0 top-0 h-px bg-primary-500 shadow-[0_0_0_3px_rgba(27,111,129,0.12)] scan-line" />}
  </div>
);

/**
  The resume drop zone. The sheet lifts while a file is held over it, lands when dropped,
  gets its highlighter marks once it is accepted and is scanned while it is read.
*/
export const FileDrop = ({
  file,
  onFile,
  reading = false,
  className = '',
}: {
  file: File | null;
  onFile: (f: File | null) => void;
  reading?: boolean;
  className?: string;
}) => {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const depth = useRef(0);
  const input = useRef<HTMLInputElement>(null);

  const take = (f?: File | null) => {
    if (!f) return;
    if (!ACCEPT.includes(extOf(f.name))) {
      setError('Only PDF, DOCX or TXT files');
      setShakeKey((k) => k + 1);
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setError('That file is over 5 MB');
      setShakeKey((k) => k + 1);
      return;
    }
    setError('');
    onFile(f);
  };

  return (
    <label
      onDragEnter={(e) => {
        e.preventDefault();
        depth.current += 1;
        setDragging(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        if (!depth.current) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        depth.current = 0;
        setDragging(false);
        take(e.dataTransfer.files?.[0]);
      }}
      className={`group relative flex flex-col items-center justify-center text-center rounded-xl cursor-pointer transition-colors duration-200 ${
        dragging ? 'is-dragging bg-primary-50 text-primary-500' : 'bg-neutral-50 text-neutral-900/20 hover:text-neutral-900/35'
      } ${className}`}
    >
      {/* Outline drawn in SVG so the dashes can march */}
      <svg className="absolute left-[0.5px] top-[0.5px] w-[calc(100%-1px)] h-[calc(100%-1px)] overflow-visible pointer-events-none" aria-hidden="true">
        <rect x="0" y="0" width="100%" height="100%" rx="11.5" fill="none" stroke="currentColor" strokeWidth="1" className="drop-ants" />
      </svg>

      <input
        ref={input}
        type="file"
        accept=".pdf,.docx,.txt"
        className="sr-only"
        onChange={(e) => {
          take(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <div key={shakeKey} className={`flex flex-col items-center ${shakeKey ? 'shake' : ''}`}>
        {/* Sheet, with a second one fanning out behind while dragging */}
        <div className="relative h-[100px] flex items-end">
          <div
            className={`absolute left-1/2 bottom-0 -ml-[32px] w-[64px] h-[84px] rounded-[3px] bg-white/70 border border-neutral-900/10 transition-[transform,opacity] duration-300 ease-out ${
              dragging ? 'opacity-100 translate-x-3 -translate-y-1 rotate-[8deg]' : 'opacity-0'
            }`}
          />
          <div
            key={file?.name ?? 'empty'}
            className={`relative transition-transform duration-300 ease-[cubic-bezier(0.3,1.3,0.5,1)] ${file ? 'land' : ''} ${
              dragging ? '-translate-y-3 -rotate-[4deg]' : 'group-hover:-translate-y-0.5'
            }`}
          >
            <SheetGlyph kind={file ? extOf(file.name) : undefined} lit={!!file} reading={reading} />
          </div>
        </div>

        {file ? (
          <>
            <p className="mt-4 text-[15px] font-medium text-neutral-900 max-w-[260px] truncate">{file.name}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-neutral-500">
              <span className="font-mono tabular">{Math.max(1, Math.round(file.size / 1024))} KB</span>
              <span className="text-neutral-300">·</span>
              {reading ? (
                <span className="shimmer-text">Reading</span>
              ) : (
                <span className="inline-flex items-center gap-1 text-primary-600">
                  <DrawnCheck className="w-3.5 h-3.5" />
                  Ready to score
                </span>
              )}
            </p>
            {!reading && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  onFile(null);
                }}
                className="mt-4 btn-ghost h-8 text-xs"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                Remove
              </button>
            )}
          </>
        ) : (
          <>
            <p className="mt-4 text-[15px] text-neutral-900">
              {dragging ? 'Release to add it' : (
                <>
                  Drop your resume here or <span className="underline underline-offset-4 decoration-neutral-900/30 group-hover:decoration-neutral-900">browse</span>
                </>
              )}
            </p>
            <p className={`mt-1 text-sm ${error ? 'text-error-600' : 'text-neutral-500'}`}>{error || 'PDF, DOCX or TXT, up to 5 MB'}</p>
          </>
        )}
      </div>
    </label>
  );
};
