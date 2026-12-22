import tracksJson from '@/data/tracks.json';
import tekstyJson from '@/data/teksty.json';
import artistsConfig from '@/config/artists.json';
import { norm } from './text';
import type { Level, Library, TekstEntry, Track, WersEntry } from './types';

const banned = new Set(artistsConfig.banned.map(norm));

/** Zasada Taco: wyrzucamy utwory, w których wykluczony wykonawca jest głównym (featy zostają). */
export const LIB: Library = {
  ...(tracksJson as unknown as Library),
  tracks: (tracksJson as unknown as Library).tracks.filter((t) => !banned.has(norm(t.artist))),
};
export const BANNED = banned;

const own = tekstyJson as { tekst: TekstEntry[]; wersy: WersEntry[] };
/** Teksty tylko z data/teksty.json (prawdziwe, z prawami). Pusta lista = tryb pokazuje „wkrótce”. */
export const TEKST: TekstEntry[] = own.tekst.filter((t) => !banned.has(norm(t.artist)));
export const WERSY: WersEntry[] = own.wersy.filter((t) => !banned.has(norm(t.artist)));

const byTitle = new Map<string, Track>();
for (const t of LIB.tracks) if (!byTitle.has(norm(t.title))) byTitle.set(norm(t.title), t);

/** Utwór z bazy dla wpisu (po znormalizowanym tytule). */
export const trackFor = (x: { title: string }): Track | undefined => byTitle.get(norm(x.title));

export const levelOfPos = (pos: number): Level =>
  pos < LIB.top.easy ? 'easy' : pos < LIB.top.mid ? 'mid' : 'hard';

/** Poziom: dopasowanie do utworu z bazy → pos z wpisu → „trudny”. */
export const levelOf = (x: { title: string; pos?: number }): Level => {
  const t = trackFor(x);
  if (t) return levelOfPos(t.pos);
  if (typeof x.pos === 'number') return levelOfPos(x.pos);
  return 'hard';
};

export const albumOf = (x: { title: string }): string => {
  const t = trackFor(x);
  return t ? t.album || 'Single' : '';
};

export const featOf = (x: { title: string }): string[] => trackFor(x)?.feat || [];
