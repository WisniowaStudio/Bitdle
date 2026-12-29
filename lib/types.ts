export type Mode = 'daily' | 'endless';
export type Kind = 'audio' | 'okladka' | 'niepasuje' | 'tekst' | 'wers';
export type Level = 'easy' | 'mid' | 'hard';
export type EndlessLevel = Level | 'mix';

/** Parametry syntezatora dla utworów demo (zmyślone, generowane w przeglądarce). */
export interface DemoSynth {
  bpm: number;
  k: string;
  s: string;
  h: string;
  bass: number[];
  lead: number[];
  wave: OscillatorType;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  /** Brak = Single (utwór spoza albumów). */
  album?: string;
  albumYear?: number;
  feat?: string[];
  /** Wszyscy wykonawcy z pierwszego planu, gdy jest ich kilku (artist = pierwszy z nich). */
  mains?: string[];
  /** Cudzy album, z którego jest feat (do pokazania, nie do wyboru). */
  from?: string;
  /** Miejsce we wspólnym rankingu wszystkich utworów (0 = najpopularniejszy). */
  pos: number;
  deezerId?: number;
  cover?: string;
  link?: string;
  /** Ręczne przesunięcie startu fragmentu w ms; ma pierwszeństwo przed wykrywaniem ciszy. */
  startMs?: number;
  synth?: DemoSynth;
}

export interface TekstEntry {
  title: string;
  artist: string;
  text: string;
  pos?: number;
}

export interface WersEntry {
  title: string;
  artist: string;
  line: string;
  answer: string;
  next: string;
  pos?: number;
}

/** Wydanie do trybu Okładka. */
export interface CoverItem {
  /** id wydania na Deezerze */
  cover: number;
  title: string;
  artist: string;
  mains?: string[];
  /** Goście (tylko single). */
  feat?: string[];
  /** Wykonawcy z listy bazowej, którzy są na wydaniu. */
  artists: string[];
  type: 'album' | 'single';
  year?: number;
}

export interface Library {
  updated?: string;
  /** Wykonawcy z listy bazowej (karty w wyborze). */
  artists: string[];
  /** Progi poziomów: pos < easy → łatwy, pos < mid → średni, reszta → trudny. */
  top: { easy: number; mid: number };
  albumYears: Record<string, number>;
  /** id Deezera – zdjęcia i okładki ładujemy wprost z api.deezer.com/…/image, bez zapisywania. */
  artistIds?: Record<string, number>;
  albumIds?: Record<string, number>;
  /** Album → jego wykonawcy z bazy, którzy go robili (np. OIO: OKI i Otsochodzi). */
  albumOwners?: Record<string, string[]>;
  tracks: Track[];
}

export type TryResult = 'ok' | 'wrong' | 'half' | 'skip';
export interface Try {
  r: TryResult;
  label?: string;
  /** Nie pasuje: wskazane pole i czas odpowiedzi w sekundach. */
  i?: number;
  s?: number;
}

export interface DayInfo {
  /** RRRR-MM-DD w strefie Europe/Warsaw. */
  date: string;
  yesterday: string;
  no: number;
  /** np. „21 grudnia”. */
  pretty: string;
}
