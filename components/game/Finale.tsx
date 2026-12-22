'use client';

import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import s from './Finale.module.css';

export interface FinaleInfo {
  win: boolean;
  /** Wielki napis, każdy element w osobnej linii. */
  lines: string[];
  sub?: string;
  /** Bez końca: licznik serii przeskakuje z poprzedniej wartości. */
  streak?: number;
  record?: boolean;
  /** Ile skrawków papieru: im szybciej trafione, tym więcej. */
  scraps?: number;
}

export const FINALE_MS = { win: 1700, loss: 1650 } as const;

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function makeScraps(n: number): Vars[] {
  return Array.from({ length: n }, (_, i) => {
    const up = i % 3 !== 0;
    return {
      '--x0': `${rnd(4, 96)}vw`,
      '--dx': `${rnd(-16, 24)}vw`,
      '--peak': `${up ? rnd(-34, -14) : rnd(-8, 2)}vh`,
      '--r': `${rnd(-420, 420)}deg`,
      '--w': `${rnd(9, 26)}px`,
      '--h': `${rnd(6, 15)}px`,
      '--d': `${rnd(0, 170)}ms`,
      '--c': ['var(--lv)', 'var(--ink)', 'var(--lv)', 'var(--line)'][i % 4],
    };
  });
}

/** Rozmiar pisma tak, żeby najdłuższa linia zmieściła się na ekranie. */
const fit = (lines: string[], vw: number, max: number): string =>
  `min(${(vw / (Math.max(...lines.map((l) => l.length)) * 0.52)).toFixed(1)}vw, ${max}px)`;

/**
 * Koniec rundy w stylu plakatów na klatce.
 * Trafienie: pas podartego papieru w kolorze poziomu i skrawki. Przegrana: plakat odkleja się i spada.
 * Dotknięcie albo klawisz pomija animację.
 */
export default function Finale({ info, onDone }: { info: FinaleInfo; onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  const scraps = useMemo(() => makeScraps(info.win ? info.scraps || 14 : 0), [info]);

  useEffect(() => {
    const t = setTimeout(() => done.current(), info.win ? FINALE_MS.win : FINALE_MS.loss);
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.key === 'Tab') return;
      e.preventDefault();
      done.current();
    };
    addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      removeEventListener('keydown', onKey);
    };
  }, [info]);

  const spoken = [info.lines.join(' '), info.sub, info.streak !== undefined && `seria ${info.streak}`].filter(Boolean).join(', ');

  if (!info.win)
    return (
      <div className={`${s.over} ${s.dim}`} onPointerDown={() => done.current()}>
        <p className="visually-hidden" role="status">
          {spoken}
        </p>
        <div className={s.drop} aria-hidden="true">
          <div className={s.poster}>
            <i className={`${s.tape} ${s.tl}`} />
            <div className={s.big} style={{ fontSize: fit(info.lines, 60, 118) }}>
              {info.lines.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </div>
            {info.sub && <small>{info.sub}</small>}
          </div>
        </div>
        <i className={`${s.tape} ${s.loose}`} aria-hidden="true" />
      </div>
    );

  let n = 0;
  return (
    <div className={s.over} onPointerDown={() => done.current()}>
      <p className="visually-hidden" role="status">
        {spoken}
      </p>
      {/* przed pasem w kodzie = pod pasem na ekranie, więc nie zasłaniają liter */}
      <div aria-hidden="true">
        {scraps.map((v, i) => (
          <span key={i} className={s.scrap} style={v}>
            <i />
          </span>
        ))}
      </div>
      <div className={s.band} aria-hidden="true">
        <div className={s.in}>
          <div className={s.big} style={{ fontSize: fit(info.lines, 86, 210) }}>
            {info.lines.map((l) => (
              <span key={l}>
                {[...l].map((ch, i) => (
                  <i key={i} style={{ '--i': n++ } as Vars}>
                    {ch}
                  </i>
                ))}
              </span>
            ))}
          </div>
          {info.streak !== undefined ? (
            <div className={s.streak}>
              seria
              <span className={s.roll}>
                <b>{info.streak - 1}</b>
                <b>{info.streak}</b>
              </span>
              {info.record && <em>nowy rekord</em>}
            </div>
          ) : (
            info.sub && <div className={s.streak}>{info.sub}</div>
          )}
        </div>
      </div>
    </div>
  );
}
