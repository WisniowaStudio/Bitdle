import audioJson from '@/data/dni-audio.json';
import okladkaJson from '@/data/dni-okladka.json';
import { norm } from './text';
import type { Level } from './types';

interface Entry<I> {
  id: I;
  artist: string;
  title: string;
}
type Days<I> = Record<string, Record<Level, Entry<I>>>;

const AUDIO = audioJson.dni as Days<string>;
const OKLADKA = okladkaJson.dni as Days<number>;

const find = <I, T extends { artist: string; title: string }>(e: Entry<I> | undefined, list: T[], idOf: (x: T) => I): T | null =>
  e
    ? list.find((x) => idOf(x) === e.id) ||
      // po odświeżeniu bazy ten sam utwór może mieć id innego wydania
      list.find((x) => norm(x.title) === norm(e.title) && norm(x.artist) === norm(e.artist)) ||
      null
    : null;

/** Zagadka z kalendarza (scripts/build-daily.mjs). null = brak wpisu, wtedy gra losuje z bazy. */
export const plannedTrack = <T extends { id: string; artist: string; title: string }>(date: string, l: Level, list: T[]): T | null =>
  find(AUDIO[date]?.[l], list, (x) => x.id);
export const plannedCover = <T extends { cover: number; artist: string; title: string }>(date: string, l: Level, list: T[]): T | null =>
  find(OKLADKA[date]?.[l], list, (x) => x.cover);
