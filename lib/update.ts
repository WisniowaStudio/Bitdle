/**
 * Automatyczna aktualizacja: przeglądarka potrafi trzymać starą stronę przez kilka minut po wdrożeniu,
 * a otwarta karta nawet dłużej. Przy wejściu i po powrocie do karty pytamy o numer wersji i w razie
 * zmiany odświeżamy. Nigdy w trakcie serii w Bez końca, bo ona nie jest zapisywana.
 */
const BUILD = process.env.NEXT_PUBLIC_BUILD || '';
const BASE = process.env.NEXT_PUBLIC_BASE || '';

/** Gra ustawia true, gdy odświeżenie coś by zepsuło. */
export const busy = { now: false };

async function check(): Promise<void> {
  if (!BUILD || busy.now) return;
  try {
    const r = await fetch(`${BASE}/version.json?t=${Date.now()}`, { cache: 'no-store' });
    const { v } = (await r.json()) as { v?: string };
    if (!v || v === BUILD || busy.now) return;
    // jedna próba na wersję, żeby strona nie odświeżała się w kółko
    if (sessionStorage.getItem('bitdle:wersja') === v) return;
    sessionStorage.setItem('bitdle:wersja', v);
    location.reload();
  } catch {
    /* brak internetu albo pliku: gramy dalej */
  }
}

/** Pilnuje wersji i zmiany dnia (karta otwarta przez północ). */
export function watchUpdates(isNewDay: () => boolean): () => void {
  void check();
  const back = () => {
    if (document.visibilityState !== 'visible' || busy.now) return;
    if (isNewDay()) location.reload();
    else void check();
  };
  document.addEventListener('visibilitychange', back);
  return () => document.removeEventListener('visibilitychange', back);
}
