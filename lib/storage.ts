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
