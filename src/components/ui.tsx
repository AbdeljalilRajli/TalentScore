import React, { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';

export const Spinner = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export const PageHeader = ({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) => (
  <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 pt-12 md:pt-16 pb-8 md:pb-10">
    <div className="max-w-2xl">
      <h1 className="text-[34px] md:text-[42px] tracking-[-0.02em] leading-[1.08]">{title}</h1>
      {description && <p className="mt-3 text-[17px] text-neutral-600">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2 shrink-0">{actions}</div>}
  </div>
);

export const Segmented = <T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string }>;
}) => {
  // One white pill that slides to the selected option, with a slight spring at the end
  const ref = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number; glide: boolean } | null>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const measure = (glide: boolean) => {
      const el = root.querySelector<HTMLElement>('[aria-selected="true"]');
      if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth, glide });
    };
    measure(pill !== null);
    // Fonts loading or the container resizing change the option widths
    let first = true; // observe() reports once straight away, skip it so the glide is not cut short
    const ro = new ResizeObserver(() => {
      if (first) first = false;
      else measure(false);
    });
    ro.observe(root);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, options.length]);

  return (
    <div ref={ref} className="relative inline-flex rounded-lg bg-neutral-900/[0.06] p-0.5" role="tablist">
      {pill && (
        <span
          aria-hidden="true"
          className={`absolute top-0.5 bottom-0.5 left-0 rounded-md bg-white shadow-soft ${
            pill.glide ? 'transition-[transform,width] duration-300 ease-[cubic-bezier(0.34,1.3,0.64,1)]' : ''
          }`}
          style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
        />
      )}
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`relative h-8 px-3 rounded-md text-sm transition-colors duration-200 ${
            value === o.value ? 'text-neutral-900' : 'text-neutral-600 hover:text-neutral-900'
          } ${!pill && value === o.value ? 'bg-white shadow-soft' : ''}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
};

export const Modal = ({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[60] bg-neutral-950/40 flex items-end sm:items-center justify-center p-0 sm:p-6 animate-fade-in"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${width} max-h-[90vh] flex flex-col bg-paper rounded-t-2xl sm:rounded-2xl border border-neutral-900/10 shadow-strong`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-neutral-900/10">
          <div>
            <h2 className="text-lg font-medium tracking-normal leading-snug">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-neutral-500">{description}</p>}
          </div>
          <button onClick={onClose} className="-mr-2 h-8 w-8 inline-flex items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-900/5 hover:text-neutral-900" aria-label="Close">
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
        {footer && <div className="px-6 py-4 border-t border-neutral-900/10 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
};

export const Field = ({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) => (
  <label className="block">
    <span className="label">
      {label}
      {hint && <span className="ml-1.5 font-normal text-neutral-500">{hint}</span>}
    </span>
    {children}
  </label>
);

export const EmptyState = ({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  text: string;
  action?: ReactNode;
}) => (
  <div className="flex flex-col items-center text-center py-16 px-6">
    <Icon className="w-6 h-6 text-neutral-400" strokeWidth={1.5} />
    <p className="mt-4 text-[17px] font-medium text-neutral-900">{title}</p>
    <p className="mt-1.5 max-w-sm text-[15px] text-neutral-600">{text}</p>
    {action && <div className="mt-6">{action}</div>}
  </div>
);

/** A score from 0 to 100 drawn as a thin bar, accent only on the fill */
export const Meter = ({ value, className = '' }: { value: number; className?: string }) => (
  <div className={`h-1.5 rounded-full bg-neutral-900/10 overflow-hidden ${className}`}>
    <div className="h-full rounded-full bg-primary-500 transition-[width] duration-500 ease-out" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
  </div>
);
