import type { ReactNode } from 'react';
import s from './TopBar.module.css';

interface Props {
  /** Ogień z serią obok logo. */
  children?: ReactNode;
  onRules: () => void;
  /** Brak = bez przycisku „wyniki” (na razie ukryty). */
  onStats?: () => void;
  onTheme: () => void;
}

export default function TopBar({ children, onRules, onStats, onTheme }: Props) {
  return (
    <header className={s.top}>
      <div className={s.logo} aria-label="bitdle">
        <span className="disp">bitdle</span>
        <i className={s.dot} aria-hidden="true" />
      </div>
      {children}
      <nav className={s.nav}>
        <button type="button" className={s.tl} onClick={onRules}>
          zasady
        </button>
        {onStats && (
          <button type="button" className={`${s.tl} ${s.st}`} onClick={onStats}>
            wyniki
          </button>
        )}
        <button type="button" className={s.ib} onClick={onTheme} aria-label="Przełącz motyw" title="Motyw">
          <svg className={s.sun} viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
          <svg className={s.moon} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20.5 13.5A8.5 8.5 0 1 1 10.5 3.5a6.6 6.6 0 0 0 10 10z" />
          </svg>
        </button>
      </nav>
    </header>
  );
}
