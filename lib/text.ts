/** Normalizacja do porównań: małe litery, bez polskich znaków, bez nawiasów i „feat …”. */
export const norm = (s: string | undefined | null): string =>
  (s || '')
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(.*?\)|\[.*?\]/g, '')
    .replace(/\b(feat|ft)\b.*$/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Składanie znak po znaku (zachowuje długość) – do podświetlania wpisanego fragmentu. */
export const fold = (s: string): string =>
  [...s].map((c) => c.toLowerCase().replace('ł', 'l').normalize('NFD')[0]).join('');

export const levenshtein = (a: string, b: string): number => {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};

/** Wybaczane literówki: 0 dla ≤4 znaków, 1 dla 5–10, 2 dla >10; brak polskich znaków też przechodzi. */
export const closeEnough = (guess: string, answer: string): boolean => {
  const a = norm(guess);
  const b = norm(answer);
  return levenshtein(a, b) <= (b.length > 10 ? 2 : b.length > 4 ? 1 : 0);
};

export const plural = (n: number, one: string, few: string, many: string): string =>
  n === 1 ? one : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? few : many;

/** „sekunda / sekundy / sekund” dla długości fragmentu. */
export const sek = (n: number): string =>
  n === 1
    ? 'sekunda'
    : n % 1
      ? 'sekundy'
      : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100)
        ? 'sekundy'
        : 'sekund';

/** Liczba z przecinkiem dziesiętnym. */
export const num = (n: number): string => String(n).replace('.', ',');

export const initials = (s: string): string =>
  s
    .split(/\s+/)
    .map((w) => w[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

/** FNV-1a – ten sam hash co w prototypie (wybór utworu dnia, wzór falki). */
export const hash = (s: string): number => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};

/** Napis za trafienie: inny dla każdej próby, od najlepszego do ledwo udanego. */
const PRAISE = ['Legenda', 'Sztos', 'Klasa', 'Nieźle', 'Ledwo', 'Na styk'] as const;

/** Napis za szybkość: szósta część czasu na każdy napis. */
export const praiseTime = (sec: number, limit: number): string => PRAISE[Math.min(5, Math.floor((sec / limit) * 6))];

/** Pierwsza próba = pierwszy napis, ostatnia = ostatni; przy innej liczbie prób niż 6 środek się rozkłada. */
export function praise(n: number, max: number): string {
  if (n <= 1) return PRAISE[0];
  if (n >= max) return PRAISE[5];
  return PRAISE[1 + Math.floor(((n - 2) * 4) / (max - 2))];
}
