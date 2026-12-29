/** localStorage z prefiksem `bitdle:` i wartościami w JSON (klucze jak w spec, sekcja 8). */
const PREFIX = 'bitdle:';

export const store = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw === null) return fallback;
      const v = JSON.parse(raw);
      return (v ?? fallback) as T;
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown): void {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* tryb prywatny / brak miejsca */
    }
  },
};

export interface DailyResult {
  done: boolean;
  win: boolean;
  tries: import('./types').Try[];
  /** Nie pasuje: kiedy ruszył zegar. Odświeżenie strony go nie zatrzymuje. */
  t0?: number;
}

export interface WersDayRow {
  pts: number;
  g: string[];
  t: string;
  tr: import('./types').Try[];
}

export interface Stats {
  played: number;
  wins: number;
  streak: number;
  max: number;
  last: string;
}

/** Seria, która wciąż trwa: ostatnie trafienie dziś albo wczoraj. */
export const liveStreak = (st: Stats, today: string, yesterday: string): number =>
  st.last === today || st.last === yesterday ? st.streak : 0;

export const EMPTY_STATS: Stats = { played: 0, wins: 0, streak: 0, max: 0, last: '' };

/** Passa: dni z rzędu, w które trafiono co najmniej jedną rzecz – w dowolnym trybie, także w Bez końca. */
export interface Passa {
  n: number;
  max: number;
  last: string;
}

export function getPassa(today: string, yesterday: string): Passa & { live: number } {
  let p = store.get<Passa | null>('passa', null);
  if (!p) {
    // pierwszy raz po zmianie: przejmujemy najlepszą trwającą serię ze starych, osobnych liczników
    p = { n: 0, max: 0, last: '' };
    for (const k of ['audio', 'okladka', 'tekst', 'wers']) {
      const st = store.get<Stats>('stats:' + k, EMPTY_STATS);
      const live = liveStreak(st, today, yesterday);
      if (live > p.n || (live === p.n && st.last > p.last)) p = { ...p, n: live, last: live ? st.last : p.last };
      p.max = Math.max(p.max, st.max || 0);
    }
    store.set('passa', p); // od razu, bo stare liczniki żyją dalej własnym życiem
  }
  return { ...p, live: p.last === today || p.last === yesterday ? p.n : 0 };
}

/** Trafienie: pierwsze danego dnia wydłuża passę. Zwraca true, gdy wzrosła. */
export function hitPassa(today: string, yesterday: string): boolean {
  const { live, max, last } = getPassa(today, yesterday);
  if (last === today) return false;
  const n = live + 1;
  store.set('passa', { n, max: Math.max(max, n), last: today } satisfies Passa);
  return true;
}
