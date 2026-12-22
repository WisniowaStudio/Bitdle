import { jsonp } from './jsonp';
import { hash, norm } from './text';
import { TEKST_LIMIT } from './constants';
import type { Track } from './types';

/**
 * Teksty z oficjalnego API Musixmatch, pobierane w przeglądarce przy każdej rundzie.
 * Niczego nie zapisujemy w repo ani w localStorage. Gra pokazuje najwyżej 15 słów albo jeden wers,
 * do tego linijkę o prawach i piksel statystyk zwracane przez API.
 *
 * Klucz: sekret MUSIXMATCH_KEY w GitHubie (lokalnie NEXT_PUBLIC_MUSIXMATCH_KEY w .env.local).
 * Strona jest statyczna, więc klucz trafia do kodu strony i da się go podejrzeć.
 */
const KEY = process.env.NEXT_PUBLIC_MUSIXMATCH_KEY || '';
const API = 'https://api.musixmatch.com/ws/1.1/matcher.lyrics.get';
export const LYRICS_ON = KEY.length > 0;

interface Lyrics {
  lines: string[];
  copyright: string;
  pixel?: string;
}

export interface LyricItem {
  title: string;
  artist: string;
  copyright: string;
  pixel?: string;
  /** Tekst */
  text?: string;
  /** Dokończ wers */
  line?: string;
  answer?: string;
}

interface Reply {
  message?: {
    header?: { status_code?: number };
    body?: {
      lyrics?: {
        lyrics_body?: string;
        lyrics_copyright?: string;
        pixel_tracking_url?: string;
        instrumental?: number;
        restricted?: number;
      };
    };
  };
}

/** Same wersy: bez stopki Musixmatch, oznaczeń [Zwrotka] i dopisków w nawiasach. */
function cleanLines(body: string): string[] {
  return body
    .split(/\*{3,}/)[0]
    .split('\n')
    .map((l) => l.replace(/\[.*?\]|\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((l) => l && l !== '...' && !/^\(?\d+\)?$/.test(l));
}

const cache = new Map<string, Promise<Lyrics | null>>();

/** null = Musixmatch nie ma tego tekstu; wyjątek = problem z siecią, kluczem albo limitem. */
function fetchLyrics(t: Track): Promise<Lyrics | null> {
  let p = cache.get(t.id);
  if (!p) {
    const q = new URLSearchParams({ format: 'jsonp', q_track: t.title, q_artist: t.artist, apikey: KEY });
    p = jsonp<Reply>(`${API}?${q}`).then((r) => {
      const code = r.message?.header?.status_code;
      if (code === 404) return null;
      if (code !== 200) throw new Error('musixmatch ' + code);
      const l = r.message?.body?.lyrics;
      if (!l?.lyrics_body || l.instrumental || l.restricted) return null;
      return { lines: cleanLines(l.lyrics_body), copyright: l.lyrics_copyright || '', pixel: l.pixel_tracking_url };
    });
    p.catch(() => cache.delete(t.id));
    cache.set(t.id, p);
  }
  return p;
}

const wordsOf = (l: string) => l.split(' ').filter((w) => norm(w));

/** 15 kolejnych słów od początku któregoś wersu, bez tytułu w środku. */
export function makeTekst(lines: string[], title: string, seed: string): string | null {
  const nt = norm(title);
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const w = lines.slice(i).flatMap(wordsOf).slice(0, TEKST_LIMIT);
    if (w.length < TEKST_LIMIT) break;
    const text = w.join(' ');
    if (nt && ` ${norm(text)} `.includes(` ${nt} `)) continue;
    out.push(text);
  }
  return out.length ? out[hash(seed) % out.length] : null;
}

/** Wers z luką na końcu: 2 ostatnie słowa, a gdy są bardzo krótkie – 3. */
export function makeWers(lines: string[], seed: string): { line: string; answer: string } | null {
  const strip = (w: string) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  const seen = new Set<string>();
  const out: { line: string; answer: string }[] = [];
  for (const l of lines) {
    const w = wordsOf(l);
    if (w.length < 5 || w.length > 14 || seen.has(norm(l))) continue;
    seen.add(norm(l));
    let n = 2;
    if (w.slice(-2).join('').length < 7) n = 3;
    const answer = w.slice(-n).map(strip).join(' ');
    out.push({ line: w.slice(0, -n).join(' '), answer });
  }
  return out.length ? out[hash(seed) % out.length] : null;
}

/** Pierwszy utwór z listy, z którego da się zrobić rundę. Kolejność ustala wywołujący. */
export async function lyricRound(kind: 'tekst' | 'wers', candidates: Track[], seed: string): Promise<LyricItem | null> {
  for (const t of candidates.slice(0, 12)) {
    const l = await fetchLyrics(t);
    if (!l) continue;
    const base = { title: t.title, artist: t.artist, copyright: l.copyright, pixel: l.pixel };
    if (kind === 'tekst') {
      const text = makeTekst(l.lines, t.title, seed + t.id);
      if (text) return { ...base, text };
    } else {
      const w = makeWers(l.lines, seed + t.id);
      if (w) return { ...base, ...w };
    }
  }
  return null;
}

/** Stała kolejność dla danego ziarna – każdy gracz dostaje ten sam utwór dnia. */
export const seededOrder = (list: Track[], seed: string): Track[] =>
  list
    .map((t) => ({ t, h: hash(seed + t.id) }))
    .sort((a, b) => a.h - b.h || (a.t.id < b.t.id ? -1 : 1))
    .map((x) => x.t);
