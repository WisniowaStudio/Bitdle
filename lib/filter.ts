import { LIB, trackFor } from './data';
import { norm } from './text';

/** Wybór wykonawców i albumów (tylko Bez końca). Klucz: „wykonawca|album”, gdzie album to też „Single” albo „Featy”. */
export const akey = (artist: string, album: string): string => norm(artist) + '|' + album.toLowerCase().trim();

const BASE = new Set(LIB.artists.map(norm));

/** Klucze, pod które podpada utwór (albo wpis tekstu po tytule). */
export function keysOf(x: { title: string; artist: string }): string[] {
  const t = trackFor(x);
  if (!t) return [akey(x.artist, 'Single')];
  const out: string[] = [];
  if (BASE.has(norm(t.artist))) out.push(akey(t.artist, t.album || 'Single'));
  for (const f of t.feat || []) if (BASE.has(norm(f))) out.push(akey(f, 'Featy'));
  if (!out.length) out.push(akey(t.artist, t.album || 'Single'));
  return out;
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
const albumImage = (album: string): string | undefined => {
  const id = LIB.albumIds?.[album];
  return id ? `${IMG}/album/${id}/image?size=medium` : undefined;
};

/** Wykonawca → albumy (od najnowszego), potem Single, potem Featy. */
export function groups(): Map<string, AlbumGroup[]> {
  const g = new Map<string, Map<string, number>>();
  const add = (ar: string, al: string) => {
    const name = LIB.artists.find((a) => norm(a) === norm(ar)) || ar;
    if (!g.has(name)) g.set(name, new Map());
    const m = g.get(name)!;
    m.set(al, (m.get(al) || 0) + 1);
  };
  for (const t of LIB.tracks) {
    if (BASE.has(norm(t.artist))) add(t.artist, t.album || 'Single');
    for (const f of t.feat || []) if (BASE.has(norm(f))) add(f, 'Featy');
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
