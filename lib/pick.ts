import { plannedTrack } from './calendar';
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

const pickIndex = <T extends { title: string; pos?: number }>(src: T[], lvl: Level, seed: string, taken: (number | null)[] = []): number | null => {
  // przy małej liczbie wpisów: najpierw poziom, potem cokolwiek, byle bez powtórki tego samego dnia
  const free = (l: T[]) => l.filter((x) => !taken.includes(src.indexOf(x)));
  const own = free(poolFor(src, lvl));
  const rest = own.length ? own : free(src);
  const p = rest.length ? rest : src;
  if (!p.length) return null;
  return src.indexOf(p[hash(seed) % p.length]);
};

/** Utwory dnia dla daty w strefie Europe/Warsaw: z kalendarza, a bez wpisu z losowania po dacie. */
export function dailyPicks(date: string): DailyPicks {
  const audio = {} as Record<Level, string | null>;
  const tekst = {} as Record<Level, number | null>;
  for (const l of LEVELS) {
    const ai = pickIndex(LIB.tracks, l, date + 'audio' + l);
    audio[l] = plannedTrack(date, l, LIB.tracks)?.id ?? (ai === null ? null : LIB.tracks[ai].id);
    tekst[l] = pickIndex(TEKST, l, date + 'tekst' + l, Object.values(tekst));
  }
  const wers: (number | null)[] = [];
  for (const l of LEVELS) wers.push(pickIndex(WERSY, l, date + 'w' + l, wers));
  return { date, audio, tekst, wers };
}
