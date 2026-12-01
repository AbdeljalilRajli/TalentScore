import { useEffect, useRef, useState } from 'react';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** True once the element has scrolled into view (fires once). */
export const useInView = <T extends Element>(options: { threshold?: number; rootMargin?: string } = {}) => {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  const { threshold = 0.25, rootMargin = '0px 0px -10% 0px' } = options;

  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [inView, threshold, rootMargin]);

  return { ref, inView };
};

/** Tweens a number from its previous value to `target` once `start` is true. */
export const useCountUp = (target: number, start: boolean, duration = 900) => {
  const [value, setValue] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    if (!start) return;
    if (prefersReducedMotion()) {
      setValue(target);
      from.current = target;
      return;
    }
    const begin = performance.now();
    const origin = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - begin) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(origin + (target - origin) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, start, duration]);

  return value;
};

/** How long a piece of text takes to stream in, so callers can stagger what follows. */
export const streamDuration = (text: string) => Math.min(2400, Math.max(450, text.length * 6));

/**
  Reveals `text` word by word, like a reply arriving.
  Returns how many characters are visible. When `active` is false the full text shows at once.
*/
export const useStream = (text: string, active: boolean, delay = 0, onDone?: () => void) => {
  const [count, setCount] = useState(active && !prefersReducedMotion() ? 0 : text.length);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (!active || prefersReducedMotion()) {
      setCount(text.length);
      return;
    }
    setCount(0);
    const duration = streamDuration(text);
    let raf = 0;
    let begin = 0;
    const timer = window.setTimeout(() => {
      begin = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - begin) / duration);
        let n = Math.round(text.length * t);
        // Finish the word so it never shows half of one
        while (n < text.length && !/\s/.test(text[n])) n++;
        setCount(n);
        if (t < 1) raf = requestAnimationFrame(step);
        else done.current?.();
      };
      raf = requestAnimationFrame(step);
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [text, active, delay]);

  return count;
};
