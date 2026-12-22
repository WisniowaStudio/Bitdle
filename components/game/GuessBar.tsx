'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { fold, norm } from '@/lib/text';
import s from './GuessBar.module.css';

export interface Candidate {
  title: string;
  artist: string;
  /** Wszyscy wykonawcy, tylko do pokazania: szukamy po samym tytule. */
  by: string;
}

interface Props {
  /** Dokończ wers: pole na całą szerokość, „Pomiń” i „Sprawdź” pod spodem, bez listy podpowiedzi. */
  wers: boolean;
  disabled: boolean;
  skipLabel: ReactNode;
  pool: Candidate[];
  /** Zwraca true, jeśli odpowiedź została przyjęta (pole się czyści). */
  onGuess: (text: string, selected: Candidate | null) => boolean;
  onSkip: () => void;
  /** Zmiana wartości = potrząśnięcie pola (pudło). */
  shakeKey: number;
}

function Highlight({ text, q }: { text: string; q: string }) {
  const fq = fold(q);
  const i = fq ? fold(text).indexOf(fq) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

/** Tyle podpowiedzi dokładamy naraz. */
const PAGE = 40;

export default function GuessBar({ wers, disabled, skipLabel, pool, onGuess, onSkip, shakeKey }: Props) {
  const [value, setValue] = useState('');
  const [sug, setSug] = useState<Candidate[]>([]);
  /** Ile wierszy jest już w liście: kolejne dochodzą przy przewijaniu, więc długa lista nie muli telefonu. */
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState(false);
  const [si, setSi] = useState(-1);
  const sel = useRef<Candidate | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // potrząśnięcie przy pudle
  const firstShake = useRef(true);
  useEffect(() => {
    if (firstShake.current) {
      firstShake.current = false;
      return;
    }
    const f = field.current;
    if (!f) return;
    f.classList.remove(s.shake);
    void f.offsetWidth;
    f.classList.add(s.shake);
    const done = () => f.classList.remove(s.shake);
    f.addEventListener('animationend', done, { once: true });
    return () => f.removeEventListener('animationend', done);
  }, [shakeKey]);

  // nowa runda / zmiana zakładki: czyste pole
  useEffect(() => {
    if (disabled) {
      setValue('');
      setOpen(false);
      sel.current = null;
    }
  }, [disabled]);

  const hide = () => setOpen(false);

  const update = (v: string) => {
    setValue(v);
    sel.current = null;
    if (wers) return hide();
    const raw = v.trim().toLowerCase();
    if (!raw) return hide();
    const q = norm(v);
    // Tylko tytuł: po wykonawcy nie da się szukać, bo lista zdradzałaby jego utwory.
    // Najpierw wpisany ciąg, potem same słowa w innej kolejności. Tytuły ze znaków, jak „:)”, porównujemy wprost.
    const words = v.split(/\s+/).map(norm).filter(Boolean);
    const exact = (t: Candidate) => (q ? norm(t.title).includes(q) : false) || t.title.toLowerCase().includes(raw);
    const loose = (t: Candidate) => words.length > 0 && words.every((w) => norm(t.title).includes(w));
    // na górę dokładny tytuł, potem zaczynające się od wpisanego tekstu
    const place = (t: Candidate) => {
      const n = norm(t.title);
      const low = t.title.toLowerCase();
      if (low === raw || (q && n === q)) return 0;
      if (low.startsWith(raw) || (q && n.startsWith(q))) return 1;
      return exact(t) ? 2 : 3;
    };
    const list = pool.filter((t) => exact(t) || loose(t)).sort((x, y) => place(x) - place(y));
    setShown(PAGE);
    if (listRef.current) listRef.current.scrollTop = 0;
    setSug(list);
    setSi(-1);
    setOpen(list.length > 0);
  };

  const submit = (text: string) => {
    if (disabled) return;
    const v = text.trim();
    if (!v && !sel.current) return;
    if (onGuess(v, sel.current)) {
      setValue('');
      hide();
    }
    sel.current = null;
  };

  const choose = (i: number) => {
    const t = sug[i];
    if (!t) return;
    sel.current = t;
    const v = `${t.by} · ${t.title}`;
    setValue(v);
    hide();
    submit(v);
  };

  // zaznaczony wiersz zawsze widoczny w liście
  useEffect(() => {
    if (si < 0) return;
    listRef.current?.children[si]?.scrollIntoView({ block: 'nearest' });
  }, [si]);

  const more = (upTo: number) => setShown((n) => (upTo >= n - 5 ? Math.max(n, upTo + 1) + PAGE : n));

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const n = sug.length;
    if (e.key === 'ArrowDown' && open) {
      e.preventDefault();
      const next = (si + 1) % n;
      more(next);
      setSi(next);
    } else if (e.key === 'ArrowUp' && open) {
      e.preventDefault();
      const next = si > 0 ? si - 1 : n - 1;
      more(next);
      setSi(next);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (open && (si >= 0 || n === 1)) choose(Math.max(si, 0));
      else submit(value);
    } else if (e.key === 'Escape') {
      if (open) e.stopPropagation();
      hide();
    }
  };

  return (
    <div className={`${s.guess} ${wers ? s.wrap : ''}`}>
      <div className={s.field} ref={field}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          value={value}
          onChange={(e) => update(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => setTimeout(hide, 150)}
          disabled={disabled}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint={wers ? 'done' : 'send'}
          placeholder={wers ? 'Brakujące słowa…' : 'Wpisz tytuł…'}
          aria-label="Twoja odpowiedź"
          role={wers ? undefined : 'combobox'}
          aria-expanded={wers ? undefined : open}
          aria-controls={wers ? undefined : 'bitdle-sug'}
          aria-autocomplete={wers ? undefined : 'list'}
          aria-activedescendant={open && si >= 0 ? `bitdle-sug-${si}` : undefined}
        />
      </div>
      <button type="button" className={s.btn2} onClick={onSkip} disabled={disabled}>
        {skipLabel}
      </button>
      {wers && (
        <button type="button" className={s.btn1} onClick={() => submit(value)} disabled={disabled}>
          Sprawdź
        </button>
      )}
      {!wers && (
        <div
          className={s.sug}
          id="bitdle-sug"
          role="listbox"
          ref={listRef}
          style={{ display: open ? 'block' : 'none' }}
          aria-label="Podpowiedzi"
          onMouseDown={(e) => e.preventDefault()}
          onScroll={(e) => {
            const l = e.currentTarget;
            if (l.scrollHeight - l.scrollTop - l.clientHeight < 400 && shown < sug.length) more(shown);
          }}
        >
          {sug.slice(0, shown).map((t, i) => (
            <div
              key={t.artist + t.title}
              id={`bitdle-sug-${i}`}
              role="option"
              aria-selected={i === si}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(i);
              }}
            >
              <span>
                <Highlight text={t.title} q={value.trim()} />
              </span>
              <small>
                {t.by}
              </small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
