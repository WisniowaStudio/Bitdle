import tracksJson from '@/data/tracks.json';
import tekstyJson from '@/data/teksty.json';
import artistsConfig from '@/config/artists.json';
import { norm } from './text';
import type { Level, Library, TekstEntry, Track, WersEntry } from './types';

const banned = new Set(artistsConfig.banned.map(norm));

/** Lista banned: wyrzucamy utwory, w których wykluczony wykonawca jest głównym (featy zostają). */
export const LIB: Library = {
  ...(tracksJson as unknown as Library),
  tracks: (tracksJson as unknown as Library).tracks.filter((t) => !banned.has(norm(t.artist))),
};
export const BANNED = banned;

const own = tekstyJson as { tekst: TekstEntry[]; wersy: WersEntry[] };
/** Teksty tylko z data/teksty.json (prawdziwe, z prawami). Pusta lista = tryb pokazuje „wkrótce”. */
export const TEKST: TekstEntry[] = own.tekst.filter((t) => !banned.has(norm(t.artist)));
export const WERSY: WersEntry[] = own.wersy.filter((t) => !banned.has(norm(t.artist)));

const titleKey = (t: string): string => norm(t) || t.toLowerCase().trim();
const byKey = new Map<string, Track>();
const byTitle = new Map<string, Track>();
for (const t of LIB.tracks) {
  byKey.set(norm(t.artist) + '|' + titleKey(t.title), t);
  if (!byTitle.has(titleKey(t.title))) byTitle.set(titleKey(t.title), t);
}

type Named = { title: string; artist?: string };

/** Utwór z bazy dla wpisu: wykonawca i tytuł, a gdy wykonawca nie pasuje – sam tytuł. */
export const trackFor = (x: Named): Track | undefined =>
  (x.artist && byKey.get(norm(x.artist) + '|' + titleKey(x.title))) || byTitle.get(titleKey(x.title));

/** Ten sam tytuł i wspólny wykonawca (główny albo feat). Sam tytuł nie wystarcza: różni raperzy mają takie same. */
export function sameSong(a: Named, b: Named): boolean {
  if (titleKey(a.title) !== titleKey(b.title)) return false;
  const people = (x: Named) => {
    const t = x.artist ? byKey.get(norm(x.artist) + '|' + titleKey(x.title)) : undefined;
    return [x.artist || '', ...(t?.mains || []), ...(t?.feat || [])].map(norm);
  };
  const pb = people(b);
  return people(a).some((n) => pb.includes(n));
}

export const levelOfPos = (pos: number): Level =>
  pos < LIB.top.easy ? 'easy' : pos < LIB.top.mid ? 'mid' : 'hard';

/** Poziom: dopasowanie do utworu z bazy → pos z wpisu → „trudny”. */
export const levelOf = (x: Named & { pos?: number }): Level => {
  const t = trackFor(x);
  if (t) return levelOfPos(t.pos);
  if (typeof x.pos === 'number') return levelOfPos(x.pos);
  return 'hard';
};

export const albumOf = (x: Named): string => {
  const t = trackFor(x);
  return t ? t.album || t.from || 'Singiel' : '';
};

export const featOf = (x: Named): string[] => trackFor(x)?.feat || [];

type Credited = { artist: string; mains?: string[]; feat?: string[] };

/** Główni wykonawcy: wszyscy, nie tylko pierwszy. */
export const mainsOf = (x: Credited): string[] => (x.mains?.length ? x.mains : [x.artist]);

/** „OKI, Young Igi, Otsochodzi ft. X, Y” */
export const credit = (x: Credited): string =>
  mainsOf(x).join(', ') + (x.feat?.length ? ` ft. ${x.feat.join(', ')}` : '');
