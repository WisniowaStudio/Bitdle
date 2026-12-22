import { plannedTrack } from './calendar';
import { LEVELS } from './constants';
import { levelOf, LIB, posOf, TEKST, WERSY } from './data';
import { hash } from './text';
import type { EndlessLevel, Level } from './types';

/**
 * Pula na poziom; Mix = wszystko. Popularność liczymy wspólnie dla całej gry, więc mniej znany wykonawca
 * może mieć na poziomie tylko parę utworów. Wtedy dobieramy do `min` najbliższe popularnością.
 */
export function poolFor<T extends { title: string; pos?: number }>(src: T[], lvl: EndlessLevel, min = 1): T[] {
  if (lvl === 'mix') return src;
  const p = src.filter((x) => levelOf(x) === lvl);
  if (p.length >= min) return p;
  const { easy, mid } = LIB.top;
  // odległość od przedziału poziomu we wspólnym rankingu
  const away = (x: T) => {
    const n = posOf(x);
    return lvl === 'easy' ? n - easy : lvl === 'hard' ? mid - n : n < easy ? easy - n : n - mid;
  };
  const near = src.filter((x) => !p.includes(x)).sort((a, b) => away(a) - away(b));
  return [...p, ...near.slice(0, min - p.length)];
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
