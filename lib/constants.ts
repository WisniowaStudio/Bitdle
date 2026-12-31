import type { EndlessLevel, Kind, Level } from './types';

/** Długości fragmentów audio w sekundach (6 prób). */
export const STEPS = [0.1, 0.5, 1, 2, 5, 15] as const;
export const TEKST_LIMIT = 15;
export const WERS_TRIES = 4;

export const LEVELS: Level[] = ['easy', 'mid', 'hard'];
export const ENDLESS_LEVELS: EndlessLevel[] = ['easy', 'mid', 'hard', 'mix'];

/** Bez końca: tyle utworów na poziomie musi być, żeby nie powtarzały się w kółko. */
export const MIN_POOL = 12;

export const LEVEL_COLOR: Record<EndlessLevel, string> = {
  easy: '#16a34a',
  mid: '#eab308',
  hard: '#dc2626',
  mix: '#2563eb',
};

export const LEVEL_CAP: Record<EndlessLevel, string> = {
  easy: 'Łatwy',
  mid: 'Średni',
  hard: 'Trudny',
  mix: 'Mix',
};

export const LEVEL_LOWER: Record<EndlessLevel, string> = {
  easy: 'łatwy',
  mid: 'średni',
  hard: 'trudny',
  mix: 'mix',
};

export const KIND_LABEL: Record<Kind, string> = {
  audio: 'Audio',
  okladka: 'Okładka',
  niepasuje: 'Który nie pasuje',
  tekst: 'Tekst',
  wers: 'Dokończ wers',
};

/** Tryby widoczne w grze. Tekst i Dokończ wers są wyłączone: żeby wróciły, wystarczy dopisać je tutaj. */
export const KINDS: Kind[] = ['audio', 'okladka', 'niepasuje'];

/** Dzień #1 = 21.12.2026 (Europe/Warsaw). */
export const DAY0 = '2026-12-21';
export const TIME_ZONE = 'Europe/Warsaw';
