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
let n = 0;

function jsonp<T>(path: string, timeoutMs = 8000): Promise<T> {
  return new Promise((resolve, reject) => {
    const cb = `__bitdle_dz${Date.now().toString(36)}${n++}`;
    const el = document.createElement('script');
    const w = window as unknown as Record<string, unknown>;
    const done = () => {
      clearTimeout(timer);
      delete w[cb];
      el.remove();
    };
    const timer = setTimeout(() => {
      done();
      reject(new Error('timeout'));
    }, timeoutMs);
    w[cb] = (data: T) => {
      done();
      resolve(data);
    };
    el.onerror = () => {
      done();
      reject(new Error('network'));
    };
    el.src = `${API}${path}${path.includes('?') ? '&' : '?'}output=jsonp&callback=${cb}`;
    document.head.appendChild(el);
  });
}

export function deezerTrack(id: number): Promise<DeezerTrack> {
  let p = cache.get(id);
  if (!p) {
    p = jsonp<{ preview?: string; link?: string; album?: { cover_medium?: string }; error?: unknown }>(`/track/${id}`).then(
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
