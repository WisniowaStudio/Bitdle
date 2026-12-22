import { jsonp } from './jsonp';

/**
 * Dane utworu z Deezera pobierane w przeglądarce (JSONP, bo API Deezera nie ma CORS).
 * Linki do podglądów wygasają, więc nie trzymamy ich w bazie – bierzemy świeże przy każdej rundzie.
 */
export interface DeezerTrack {
  preview: string;
  cover?: string;
  link?: string;
}

const API = 'https://api.deezer.com';
const cache = new Map<number, Promise<DeezerTrack>>();
export function deezerTrack(id: number): Promise<DeezerTrack> {
  let p = cache.get(id);
  if (!p) {
    p = jsonp<{ preview?: string; link?: string; album?: { cover_medium?: string }; error?: unknown }>(
      `${API}/track/${id}?output=jsonp`,
    ).then(
      (t) => {
        if (t.error) throw new Error('deezer');
        return { preview: t.preview || '', cover: t.album?.cover_medium, link: t.link };
      },
    );
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}
