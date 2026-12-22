import { LEVELS } from './constants';
import { levelOf, LIB, TEKST, WERSY } from './data';
import { hash } from './text';
import type { EndlessLevel, Level } from './types';

/** Pula na poziom; Mix = wszystko. Pusty poziom → cała pula (jak w prototypie). */
export function poolFor<T extends { title: string; pos?: number }>(src: T[], lvl: EndlessLevel): T[] {
  if (lvl === 'mix') return src;
  const p = src.filter((x) => levelOf(x) === lvl);
  return p.length ? p : src;
}

export interface DailyPicks {
  date: string;
  /** id utworu na poziom */
  audio: Record<Level, string | null>;
  /** indeks w liście fragmentów tekstu */
  tekst: Record<Level, number | null>;
  /** indeksy trzech wersów dnia (łatwy → średni → trudny) */
  wers: (number | null)[];
}

const pickIndex = <T extends { title: string; pos?: number }>(src: T[], lvl: Level, seed: string): number | null => {
  const p = poolFor(src, lvl);
  if (!p.length) return null;
  return src.indexOf(p[hash(seed) % p.length]);
};

/** Utwory dnia – liczone na serwerze dla daty w strefie Europe/Warsaw. */
export function dailyPicks(date: string): DailyPicks {
  const audio = {} as Record<Level, string | null>;
  const tekst = {} as Record<Level, number | null>;
  for (const l of LEVELS) {
    const ai = pickIndex(LIB.tracks, l, date + 'audio' + l);
    audio[l] = ai === null ? null : LIB.tracks[ai].id;
    tekst[l] = pickIndex(TEKST, l, date + 'tekst' + l);
  }
  const wers = LEVELS.map((l) => pickIndex(WERSY, l, date + 'w' + l));
  return { date, audio, tekst, wers };
}
