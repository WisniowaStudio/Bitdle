import coversJson from '@/data/covers.json';
import { plannedCover } from './calendar';
import { LEVELS } from './constants';
import { BANNED } from './data';
import { akey } from './filter';
import { hash, norm } from './text';
import type { CoverItem, EndlessLevel, Level } from './types';

/** Wydania od najpopularniejszego (kolejność z pliku = popularność). */
export const COVERS: CoverItem[] = (coversJson.covers as CoverItem[]).filter((c) => !BANNED.has(norm(c.artist)));

/** Rozmiar siatki w kolejnych próbach: 6×6 pól → prawie ostro. Po rundzie pełna okładka. */
export const GRIDS = [6, 9, 14, 22, 36, 64] as const;

export const coverUrl = (c: CoverItem): string => `https://api.deezer.com/album/${c.cover}/image?size=big`;

/** Poziom = tercja listy popularności. */
export const coverLevel = (c: CoverItem): Level => LEVELS[Math.min(2, Math.floor((COVERS.indexOf(c) * 3) / COVERS.length))];

export const coverPool = (list: CoverItem[], lvl: EndlessLevel): CoverItem[] => {
  if (lvl === 'mix') return list;
  const p = list.filter((c) => coverLevel(c) === lvl);
  return p.length ? p : list;
};

export const coverAllowed = (filter: Set<string> | null) => (c: CoverItem) =>
  !filter ||
  c.artists.some((a) => {
    const own = norm(c.artist) === norm(a);
    return filter.has(akey(a, c.type === 'album' ? c.title : own ? 'Single' : 'Featy'));
  });

export const dailyCover = (date: string, l: Level): CoverItem | null => {
  const planned = plannedCover(date, l, COVERS);
  if (planned) return planned;
  const p = coverPool(COVERS, l);
  return p.length ? p[hash(date + 'okladka' + l) % p.length] : null;
};

/**
 * Mozaika na kafelek „Single” albo „Featy”: cztery popularne okładki, każda z innego roku
 * (single z jednej płyty mają często tę samą grafikę), a w featach także od innych wykonawców.
 */
export function collage(artist: string, album: 'Single' | 'Featy'): string[] {
  const n = norm(artist);
  const list = COVERS.filter((c) => c.type === 'single' && c.artists.some((a) => norm(a) === n) && (norm(c.artist) === n) === (album === 'Single'));
  const out: CoverItem[] = [];
  const add = (ok: (c: CoverItem) => boolean) => {
    for (const c of list) if (out.length < 4 && !out.includes(c) && ok(c)) out.push(c);
  };
  const newYear = (c: CoverItem) => !out.some((o) => o.year === c.year);
  if (album === 'Featy') add((c) => newYear(c) && !out.some((o) => o.artist === c.artist));
  add(newYear);
  add(() => true);
  // mniej niż cztery: dwie okładki idą w szachownicę, trzy powtarzają pierwszą na końcu
  const [a, b, c, d] = out;
  const four = d ? out : c ? [a, b, c, a] : b ? [a, b, b, a] : a ? [a] : [];
  return four.map((x) => `https://api.deezer.com/album/${x.cover}/image?size=medium`);
}
