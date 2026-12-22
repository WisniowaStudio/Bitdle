import { LIB, mainsOf, trackFor } from './data';
import { norm } from './text';
import type { Track } from './types';

/** Wybór wykonawców i albumów (tylko Bez końca). Klucz: „wykonawca|album”, gdzie album to też „Single” albo „Featy”. */
export const akey = (artist: string, album: string): string => norm(artist) + '|' + album.toLowerCase().trim();

/**
 * Gdzie utwór leży w wyborze: na albumie wykonawcy (także wspólnym, jak OIO), w jego singlach
 * albo w Featach (gościnnie u kogoś).
 */
function placesOf(t: Track): { artist: string; album: string }[] {
  const has = (l: string[], a: string) => l.some((x) => norm(x) === norm(a));
  const people = [...mainsOf(t), ...(t.feat || [])];
  const owners = (t.album && LIB.albumOwners?.[t.album]) || [];
  const out: { artist: string; album: string }[] = [];
  for (const a of LIB.artists) {
    if (!has(people, a)) continue;
    const own = norm(t.artist) === norm(a);
    out.push({ artist: a, album: t.album && has(owners, a) ? t.album : own ? 'Single' : 'Featy' });
  }
  return out;
}

/** Klucze, pod które podpada utwór (albo wpis tekstu po tytule). */
export function keysOf(x: { title: string; artist: string }): string[] {
  const t = trackFor(x);
  if (!t) return [akey(x.artist, 'Single')];
  return placesOf(t).map((p) => akey(p.artist, p.album));
}

export const allowedBy = (filter: Set<string> | null) => (x: { title: string; artist: string }) =>
  !filter || keysOf(x).some((k) => filter.has(k));

export interface AlbumGroup {
  album: string;
  count: number;
  year?: number;
  image?: string;
}

const IMG = 'https://api.deezer.com';
export const artistImage = (name: string): string | undefined => {
  const id = LIB.artistIds?.[name];
  return id ? `${IMG}/artist/${id}/image?size=medium` : undefined;
};
/** Okładka albumu (nie singla, który wyszedł przed nim). */
export const albumImage = (album: string): string | undefined => {
  const id = LIB.albumIds?.[album];
  return id ? `${IMG}/album/${id}/image?size=medium` : undefined;
};

/** Wykonawca → albumy (od najnowszego), potem Single, potem Featy. */
export function groups(): Map<string, AlbumGroup[]> {
  const g = new Map<string, Map<string, number>>();
  for (const t of LIB.tracks)
    for (const { artist, album } of placesOf(t)) {
      if (!g.has(artist)) g.set(artist, new Map());
      const m = g.get(artist)!;
      m.set(album, (m.get(album) || 0) + 1);
    }
  const rank = (x: string) => (x === 'Single' ? 1 : x === 'Featy' ? 2 : 0);
  const out = new Map<string, AlbumGroup[]>();
  for (const ar of LIB.artists) {
    const m = g.get(ar);
    if (!m) continue;
    out.set(
      ar,
      [...m]
        .map(([album, count]) => ({ album, count, year: LIB.albumYears[album], image: albumImage(album) }))
        .sort((a, b) => rank(a.album) - rank(b.album) || (b.year || 0) - (a.year || 0)),
    );
  }
  return out;
}

export const allKeys = (): string[] =>
  [...groups()].flatMap(([ar, list]) => list.map((x) => akey(ar, x.album)));

/** Podpis filtra do haszowania (różne wybory = różne rekordy). */
export const filterSig = (f: Set<string> | null): string => (f ? [...f].sort().join(',') : '');
