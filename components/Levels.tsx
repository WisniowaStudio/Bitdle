import { ENDLESS_LEVELS, LEVEL_CAP, LEVELS } from '@/lib/constants';
import type { EndlessLevel, Level } from '@/lib/types';
import s from './Levels.module.css';

export type LevelMark = 'ok' | 'bad' | '';

/** Codzienna: „Utwór dnia #N · 21 grudnia” + Łatwy/Średni/Trudny z ✓/✕. */
export function DailyBar({
  label,
  dayNo,
  pretty,
  current,
  marks,
  onPick,
}: {
  label: 'Utwór dnia' | 'Okładka dnia' | 'Czwórka dnia' | 'Wersy dnia';
  dayNo: number;
  pretty: string;
  current: Level;
  marks: Record<Level, LevelMark>;
  /** Brak = poziomy tylko informacyjne (Dokończ wers idzie po kolei). */
  onPick?: (l: Level) => void;
}) {
  return (
    <div className={s.bar}>
      <div className={s.info}>
        <span>
          {label} <b>#{dayNo}</b> · {pretty}
        </span>
      </div>
      <div className={s.levels}>
        {LEVELS.map((l) => {
          const cls = [s.lv, marks[l] ? s[marks[l]] : ''].join(' ');
          return onPick ? (
            <button key={l} type="button" data-level={l} className={cls} aria-pressed={current === l} onClick={() => onPick(l)}>
              {LEVEL_CAP[l]}
              {marks[l] && <span className="visually-hidden">{marks[l] === 'ok' ? ' – trafione' : ' – pudło'}</span>}
            </button>
          ) : (
            <span key={l} data-level={l} className={cls} aria-current={current === l ? 'step' : undefined} data-cur={current === l && !marks[l]}>
              {LEVEL_CAP[l]}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Bez końca: „Seria 0 · rekord 0” + Łatwy/Średni/Trudny/Mix. */
export function EndlessBar({
  streak,
  best,
  current,
  onPick,
}: {
  streak: number;
  best: number;
  current: EndlessLevel;
  onPick: (l: EndlessLevel) => void;
}) {
  return (
    <div className={s.bar}>
      <div className={s.info}>
        <span>
          Seria{' '}
          <b key={streak} className={streak ? s.tick : ''}>
            {streak}
          </b>{' '}
          · rekord <b>{best}</b>
        </span>
      </div>
      <div className={s.levels}>
        {ENDLESS_LEVELS.map((l) => (
          <button key={l} type="button" data-level={l} className={s.lv} aria-pressed={current === l} onClick={() => onPick(l)}>
            {LEVEL_CAP[l]}
          </button>
        ))}
      </div>
    </div>
  );
}
