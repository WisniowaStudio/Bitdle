'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import s from './Modal.module.css';

interface Props {
  onClose: () => void;
  children: ReactNode;
  /** Krzyżyk w prawym górnym rogu. */
  closeButton?: boolean;
  wide?: boolean;
  label: string;
}

export function CloseX({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button type="button" className={`${s.x} ${className || ''}`} onClick={onClick} aria-label="Zamknij">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
  );
}

/** Okno wyśrodkowane: ramka 2 px, bez cienia, Esc zamyka, fokus wraca na miejsce. */
export default function Modal({ onClose, children, closeButton, wide, label }: Props) {
  const sheet = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = sheet.current;
    const first =
      el?.querySelector<HTMLElement>('[data-autofocus]') ||
      el?.querySelector<HTMLElement>('[data-primary]') ||
      el?.querySelector<HTMLElement>('button');
    first?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close.current();
      }
      // fokus zostaje w oknie
      if (e.key === 'Tab' && el) {
        const items = [...el.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input')];
        if (!items.length) return;
        const a = items[0];
        const z = items[items.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div
      className={s.ov}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={sheet} className={`${s.sheet} ${wide ? s.wide : ''}`} role="dialog" aria-modal="true" aria-label={label}>
        {closeButton && <CloseX onClick={onClose} className={s.xr} />}
        {children}
      </div>
    </div>
  );
}

export { s as modalStyles };
