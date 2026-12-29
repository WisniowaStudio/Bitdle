'use client';

import { useEffect, useRef } from 'react';
import { credit, trackFor } from '@/lib/data';
import type { OddItem } from '@/lib/niepasuje';
import { num, plural, sek } from '@/lib/text';
import Fit from '../Fit';
import s from './OddClue.module.css';

interface Props {
  q: OddItem;
  /** Sekundy na odpowiedź. */
  limit: number;
  /** Kiedy ruszył zegar (Date.now()). Brak = tytuły są jeszcze zakryte. */
  t0?: number;
  done: boolean;
  /** Wskazane pole; null = skończył się czas. */
  picked: number | null;
  /** Ile sekund zajęła odpowiedź. */
  took?: number;
  onStart: () => void;
  onPick: (i: number, sec: number) => void;
  onTimeout: () => void;
}

/** Tyle ms po starcie nie przyjmujemy odpowiedzi, żeby podwójne kliknięcie „Start” niczego nie wybrało. */
const GUARD = 400;

export default function OddClue({ q, limit, t0, done, picked, took, onStart, onPick, onTimeout }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const no = useRef<HTMLElement>(null);
  const cb = useRef({ onPick, onTimeout });
  cb.current = { onPick, onTimeout };
  const running = !!t0 && !done;

  const pick = (i: number) => {
    if (!running) return;
    const ms = Date.now() - t0;
    if (ms < GUARD || ms >= limit * 1000) return;
    cb.current.onPick(i, Math.max(0.1, Math.round(ms / 100) / 10));
  };
  const pickRef = useRef(pick);
  pickRef.current = pick;

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const paint = () => {
      const left = Math.max(0, limit - (Date.now() - t0) / 1000);
      if (no.current) no.current.textContent = num(+Math.min(limit, left).toFixed(1)).replace(/^(\d+)$/, '$1,0');
      box.current?.style.setProperty('--left', String(Math.min(1, left / limit)));
      raf = requestAnimationFrame(paint);
    };
    paint();
    // osobny licznik: w karcie w tle animacja stoi, a czas ma lecieć dalej
    const end = setTimeout(() => cb.current.onTimeout(), Math.max(0, t0 + limit * 1000 - Date.now()));
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"]')) return;
      const i = '1234'.indexOf(e.key);
      if (i >= 0 && e.key) pickRef.current(i);
    };
    addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(end);
      removeEventListener('keydown', onKey);
    };
  }, [running, t0, limit]);

  // mały ekran: zegar już leci, więc cztery tytuły i przycisk pod nimi mają być widoczne bez przewijania
  useEffect(() => {
    const el = list.current;
    if (!running || !el) return;
    const need = el.getBoundingClientRect().bottom + 84 - innerHeight;
    if (need > 0) scrollBy({ top: need, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [running]);

  const shown = done ? (picked === null ? 0 : (took ?? 0)) : limit;
  const left = done ? (picked === null ? 0 : Math.max(0, 1 - (took ?? 0) / limit)) : 1;

  return (
    <div ref={box} style={running ? undefined : ({ '--left': left } as React.CSSProperties)}>
      <div className={s.top}>
        <h2 className={s.ask}>
          Trzy są jednego wykonawcy. <span>Który nie pasuje?</span>
        </h2>
        <div className={s.clock} role="timer" aria-label={`Czas na odpowiedź: ${limit} ${plural(limit, 'sekunda', 'sekundy', 'sekund')}`}>
          {/* w trakcie rundy cyfry wpisuje animacja, stąd osobny klucz */}
          <b ref={no} key={running ? 'leci' : 'stoi'}>
            {running ? '' : num(shown)}
          </b>
          <small>{running ? 'sekund' : sek(shown)}</small>
        </div>
      </div>
      <div className={s.bar} aria-hidden="true">
        <i />
      </div>

      <div className={s.wrap}>
      <ol ref={list} className={s.list}>
        {q.four.map((t, i) => {
          const state = !done ? '' : i === q.odd ? s.odd : i === picked ? s.bad : s.same;
          return (
            <li key={i}>
              {t0 || done ? (
                <button type="button" className={`${s.opt} ${state}`} disabled={done} onClick={() => pick(i)}>
                  <span className={s.no}>{i + 1}</span>
                  <span className={s.tx}>
                    <Fit className="disp">{t.title}</Fit>
                    {done && (
                      <span className={s.by}>
                        <small>{credit(trackFor(t) || t)}</small>
                        {(i === q.odd || i === picked) && <em>{i === q.odd ? 'nie pasuje' : 'pudło'}</em>}
                      </span>
                    )}
                  </span>
                </button>
              ) : (
                <div className={`${s.opt} ${s.hidden}`}>
                  <span className={s.no}>{i + 1}</span>
                  <i style={{ width: `${[62, 44, 74, 52][i]}%` }} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {!t0 && !done && (
        <button type="button" className={s.go} onClick={onStart}>
          Start
        </button>
      )}
      </div>
    </div>
  );
}
