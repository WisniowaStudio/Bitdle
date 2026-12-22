'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { fold, norm } from '@/lib/text';
import s from './GuessBar.module.css';

export interface Candidate {
  title: string;
  artist: string;
  /** Wszyscy wykonawcy do pokazania i wyszukiwania. */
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

export default function GuessBar({ wers, disabled, skipLabel, pool, onGuess, onSkip, shakeKey }: Props) {
  const [value, setValue] = useState('');
  const [sug, setSug] = useState<Candidate[]>([]);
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
    const q = norm(v);
    if (!q) return hide();
    // każde wpisane słowo musi gdzieś pasować („igi worki”), a trafienia w tytule idą na górę
    const words = v.split(/\s+/).map(norm).filter(Boolean);
    const hits = pool.filter((t) => {
      const all = norm(t.title) + ' ' + norm(t.by.replace(' ft. ', ' '));
      return all.includes(q) || words.every((w) => all.includes(w));
    });
    const inTitle = (t: Candidate) => norm(t.title).includes(q);
    const list = [...hits.filter(inTitle), ...hits.filter((t) => !inTitle(t))].slice(0, 7);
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

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const n = sug.length;
    if (e.key === 'ArrowDown' && open) {
      e.preventDefault();
      setSi((si + 1) % n);
    } else if (e.key === 'ArrowUp' && open) {
      e.preventDefault();
      setSi((si - 1 + n) % n);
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
          placeholder={wers ? 'Brakujące słowa…' : 'Tytuł albo wykonawca…'}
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
        >
          {sug.map((t, i) => (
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
                <Highlight text={t.by} q={value.trim()} />
              </small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
