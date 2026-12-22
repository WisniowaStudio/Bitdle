import { DAY0, TIME_ZONE } from './constants';
import type { DayInfo } from './types';

const MONTHS = [
  'stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca',
  'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia',
];

/** Data RRRR-MM-DD w strefie Europe/Warsaw. */
export function warsawDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

const toUTC = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

const fromUTC = (t: number) => new Date(t).toISOString().slice(0, 10);

export function dayInfo(now: Date = new Date()): DayInfo {
  const date = warsawDate(now);
  const t = toUTC(date);
  const [, m, d] = date.split('-').map(Number);
  return {
    date,
    yesterday: fromUTC(t - 864e5),
    no: Math.round((t - toUTC(DAY0)) / 864e5) + 1,
    pretty: `${d} ${MONTHS[m - 1]}`,
  };
}

/** Sekundy do najbliższej północy w Warszawie (do nagłówków cache). */
export function secondsToWarsawMidnight(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0);
  const passed = get('hour') * 3600 + get('minute') * 60 + get('second');
  return Math.max(1, 86400 - passed);
}
