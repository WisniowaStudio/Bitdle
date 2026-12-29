import dniJson from '@/data/dni-niepasuje.json';
import { MIN_POOL } from './constants';
import { LIB } from './data';
import { keysOf } from './filter';
import { makeFour, oddPool, random, seeded, type Four } from './odd';
import { poolFor } from './pick';
import { norm } from './text';
import type { EndlessLevel, Level, Track } from './types';

type Song = Pick<Track, 'title' | 'artist'> & Partial<Track>;

/** Runda „Nie pasuje”. title i artist = utwór, który nie pasuje (to jego pokazujemy po rundzie). */
export interface OddItem extends Four<Song> {
  title: string;
  artist: string;
}

/** Sekundy na odpowiedź. */
export const ODD_LIMIT: Record<EndlessLevel, number> = { easy: 10, mid: 7, hard: 5, mix: 7 };

const ODD: Track[] = oddPool(LIB.tracks, LIB.artists);

const toItem = (q: Four<Song>): OddItem => ({ ...q, title: q.four[q.odd].title, artist: q.four[q.odd].artist });

/** Utwór pod kluczem swojego głównego wykonawcy (nie jako feat u kogoś innego). */
const ownIn = (filter: Set<string>) => (t: Track) =>
  keysOf(t).some((k) => filter.has(k) && k.startsWith(norm(t.artist) + '|') && !k.endsWith('|featy'));

/** Bez końca: trójka zawsze z wybranych wykonawców, czwarty też, o ile wybrano więcej niż jednego. */
export function randomOdd(filter: Set<string> | null, lvl: EndlessLevel, used: Set<string>): OddItem | null {
  const mine = filter ? ODD.filter(ownIn(filter)) : ODD;
  const own = poolFor(mine, lvl, MIN_POOL);
  const all = poolFor(ODD, lvl, MIN_POOL);
  const avoid = (t: Track) => used.has(t.title);
  const q =
    makeFour({ pool: own, avoid, rnd: random }) ||
    makeFour({ pool: own, others: all, avoid, rnd: random }) ||
    // mało utworów: pozwalamy na powtórki, potem na sąsiednie poziomy
    makeFour({ pool: own, others: all, rnd: random }) ||
    makeFour({ pool: mine, others: ODD, rnd: random });
  if (!q) return null;
  // gdy świeżych utworów zaczyna brakować, zapominamy stare rundy
  if (q.four.some(avoid)) used.clear();
  q.four.forEach((t) => used.add(t.title));
  return toItem(q);
}

type Entry = Four<{ id: string; title: string; artist: string }>;
const DNI = dniJson.dni as unknown as Record<string, Record<Level, Entry>>;

/** Czwórka dnia z kalendarza, a bez wpisu z losowania po dacie. */
export function dailyOdd(date: string, l: Level): OddItem | null {
  const e = DNI[date]?.[l];
  if (e) return toItem(e);
  const q = makeFour({ pool: poolFor(ODD, l, MIN_POOL), rnd: seeded(date + 'niepasuje' + l) });
  return q && toItem(q);
}
