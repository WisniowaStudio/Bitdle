import type { CSSProperties, Ref } from 'react';
import { STEPS } from '@/lib/constants';
import { hash, num, sek } from '@/lib/text';
import s from './Clue.module.css';

const TOTAL = STEPS[STEPS.length - 1];

/** Wzór falki zależny od utworu (~56 słupków, wyższe w środku). */
function waveBars(seed: string, n = 56): number[] {
  let h = hash(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    h = (Math.imul(h ^ (h >>> 13), 1103515245) + 12345) >>> 0;
    const env = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, (i + 3) / n));
    out.push(Math.round((22 + ((h >>> 8) % 78)) * env));
  }
  return out;
}

interface Props {
  /** Indeks odblokowanego fragmentu (0–5). */
  step: number;
  seed: string;
  playing: boolean;
  onPlay: () => void;
  /** Element, na którym odtwarzacz ustawia --fill i --ring (postęp bez przerysowywania). */
  progressRef?: Ref<HTMLDivElement>;
}

export default function AudioClue({ step, seed, playing, onPlay, progressRef }: Props) {
  const c = STEPS[step];
  const pct = (c / TOTAL) * 100;
  const lab: CSSProperties =
    pct < 16 ? { left: 0 } : pct > 84 ? { right: 0 } : { left: `${pct}%`, transform: 'translateX(-50%)' };
  const bars = waveBars(seed).map((v, i) => <i key={i} style={{ height: `${v}%` }} />);

  return (
    <div ref={progressRef} className={s.audio}>
      <div className={s.clip}>
        <div className={s.lab} style={lab} aria-live="polite">
          <b>{num(c)}</b>
          <span>{sek(c)}</span>
        </div>
        <div className={s.tri} style={{ left: `${Math.max(pct, 1.2)}%` }} />
      </div>
      <div className={s.wave} aria-hidden="true">
        <div className={`${s.ly} ${s.base}`}>
          <div>{bars}</div>
        </div>
        <div className={`${s.ly} ${s.unl}`} style={{ width: `${pct}%` }}>
          <div>{bars}</div>
        </div>
        <div className={`${s.ly} ${s.fill}`}>
          <div>{bars}</div>
        </div>
        {STEPS.slice(0, -1).map((st) => (
          <span key={st} className={s.cut} style={{ left: `${(st / TOTAL) * 100}%` }} />
        ))}
        <div className={s.ends}>
          <span>0 s</span>
          <span>15 s</span>
        </div>
      </div>
      <div className={s.playw}>
        <button
          type="button"
          className={`${s.play} ${playing ? s.on : ''}`}
          onClick={onPlay}
          aria-label={playing ? 'Zatrzymaj' : 'Odtwórz fragment'}
        >
          <svg className={s.ring} viewBox="0 0 90 90" aria-hidden="true">
            <circle className={s.pr} cx="45" cy="45" r="42" />
          </svg>
          <svg className={s.ic} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 4.5v15l12.5-7.5z" />
          </svg>
          <svg className={s.ps} viewBox="0 0 24 24" aria-hidden="true">
            <rect x="6" y="5" width="4" height="14" rx="1" />
            <rect x="14" y="5" width="4" height="14" rx="1" />
          </svg>
        </button>
      </div>
    </div>
  );
}
