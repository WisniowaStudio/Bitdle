'use client';

import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

/** Najmniejszy rozmiar tytułu, do którego schodzimy (px). */
const MIN = 13;

const useIsoLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Tytuł, który się nie łamie w środku słowa: gdy najdłuższe słowo nie mieści się
 * w szerokości, zmniejsza litery. Między słowami łamie się normalnie. Rozmiar wyjściowy bierze z CSS.
 */
export default function Fit({ as: Tag = 'b', className, children }: { as?: 'b' | 'h2'; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useIsoLayout(() => {
    const el = ref.current;
    if (!el) return;
    let width = 0;
    const fit = () => {
      el.style.fontSize = '';
      el.style.overflowWrap = 'normal';
      let size = parseFloat(getComputedStyle(el).fontSize);
      while (size > MIN && el.scrollWidth > el.clientWidth) el.style.fontSize = `${--size}px`;
      // ostateczność: słowo dłuższe niż cały ekran
      if (el.scrollWidth > el.clientWidth) el.style.overflowWrap = '';
      width = el.clientWidth;
    };
    fit();
    let live = true;
    document.fonts?.ready.then(() => live && fit());
    const ro = new ResizeObserver(() => el.clientWidth !== width && fit());
    ro.observe(el);
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [children]);

  return (
    <Tag ref={ref as never} className={className}>
      {children}
    </Tag>
  );
}
