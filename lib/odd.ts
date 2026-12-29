import { hash, norm } from './text.ts';

/**
 * „Nie pasuje”: trzy utwory jednego wykonawcy i jeden cudzy.
 * Ten sam kod układa czwórki w grze i w kalendarzu (scripts/build-daily.mjs).
 */
interface Song {
  title: string;
  artist: string;
  mains?: string[];
  feat?: string[];
}

export interface Four<T> {
  /** Cztery utwory w kolejności na ekranie. */
  four: T[];
  /** Miejsce tego, który nie pasuje (0–3). */
  odd: number;
  /** Wykonawca pozostałych trzech. */
  main: string;
}

/** Losowa liczba 0…n-1. */
export type Rnd = (n: number) => number;
export const random: Rnd = (n) => Math.floor(Math.random() * n);
/** Losowanie, które dla tego samego ziarna zawsze daje to samo. */
export const seeded = (seed: string): Rnd => {
  let i = 0;
  return (n) => (hash(`${seed}:${i++}:${seed}`) >>> 7) % n;
};

const people = (t: Song): string[] => [t.artist, ...(t.mains || []), ...(t.feat || [])].map(norm);
const words = (s: string): string[] => norm(s).split(' ').filter(Boolean);
/** „2115” i „Bedoes 2115”: ekipa i jej człowiek, więc obcy numer byłby naciągany. */
const kin = (a: string, b: string): boolean => {
  const [x, y] = [words(a), words(b)];
  return x.every((w) => y.includes(w)) || y.every((w) => x.includes(w));
};

const GENERIC = /^(intro|outro|interlude|interludium|skit|bonus|bonus track|wstep|prolog|epilog|przerywnik)( \d+)?$/;

/** Utwory, które nadają się do pytania o sam tytuł. */
export function oddPool<T extends Song>(tracks: T[], artists: string[]): T[] {
  const base = new Set(artists.map(norm));
  const owners = new Map<string, Set<string>>();
  const key = (t: Song) => norm(t.title) || t.title.toLowerCase().trim();
  for (const t of tracks) {
    if (!owners.has(key(t))) owners.set(key(t), new Set());
    owners.get(key(t))!.add(norm(t.artist));
  }
  return tracks.filter((t) => {
    const n = norm(t.title);
    return (
      base.has(norm(t.artist)) &&
      !GENERIC.test(n) &&
      // ten sam tytuł u dwóch raperów = dwie dobre odpowiedzi
      owners.get(key(t))!.size === 1 &&
      // ksywa w tytule zdradza odpowiedź
      !artists.some((a) => ` ${n} `.includes(` ${norm(a)} `))
    );
  });
}

interface Options<T> {
  /** Skąd bierzemy trzy pasujące. */
  pool: T[];
  /** Skąd bierzemy czwarty (domyślnie z tej samej puli). */
  others?: T[];
  /** Czego unikać: utwory z ostatnich rund i wykonawcy z ostatnich dni. */
  avoid?: (t: T) => boolean;
  avoidMain?: (artist: string) => boolean;
  rnd: Rnd;
}

/** null = z tej puli nie da się ułożyć pytania. */
export function makeFour<T extends Song>({ pool, others = pool, avoid = () => false, avoidMain = () => false, rnd }: Options<T>): Four<T> | null {
  const by = new Map<string, T[]>();
  for (const t of pool) if (!avoid(t)) by.set(t.artist, [...(by.get(t.artist) || []), t]);
  const free = others.filter((t) => !avoid(t));
  let mains = [...by.keys()].filter((a) => by.get(a)!.length >= 3);
  if (mains.some((a) => !avoidMain(a))) mains = mains.filter((a) => !avoidMain(a));

  while (mains.length) {
    // najpierw wykonawca, potem utwory: inaczej ciągle wypadaliby ci z największą dyskografią
    const [main] = mains.splice(rnd(mains.length), 1);
    const own = [...by.get(main)!];
    const three: T[] = [];
    while (three.length < 3 && own.length) {
      const [t] = own.splice(rnd(own.length), 1);
      if (!three.some((x) => norm(x.title) === norm(t.title))) three.push(t);
    }
    if (three.length < 3) continue;
    // obcy nie może mieć nikogo wspólnego z tamtymi trzema, nawet na feacie
    const known = new Set(three.flatMap(people));
    known.add(norm(main));
    const foreign = new Map<string, T[]>();
    for (const t of free)
      if (!kin(t.artist, main) && !people(t).some((p) => known.has(p)) && !three.some((x) => norm(x.title) === norm(t.title)))
        foreign.set(t.artist, [...(foreign.get(t.artist) || []), t]);
    const names = [...foreign.keys()];
    if (!names.length) continue;
    const list = foreign.get(names[rnd(names.length)])!;
    const stranger = list[rnd(list.length)];
    const odd = rnd(4);
    three.splice(odd, 0, stranger);
    return { four: three, odd, main };
  }
  return null;
}
