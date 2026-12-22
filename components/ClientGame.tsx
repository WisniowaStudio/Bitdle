'use client';

import { useEffect, useState } from 'react';
import Game from './Game';
import { dayInfo } from '@/lib/day';
import { dailyPicks, type DailyPicks } from '@/lib/pick';
import { watchUpdates } from '@/lib/update';
import type { DayInfo } from '@/lib/types';

/**
 * Numer dnia i utwory dnia liczone w przeglądarce (strefa Europe/Warsaw), żeby strona
 * działała jako statyczny eksport na GitHub Pages, bez serwera. Wybór jest deterministyczny
 * z daty, więc każdy gracz dostaje te same utwory.
 */
export default function ClientGame() {
  const [state, setState] = useState<{ day: DayInfo; picks: DailyPicks } | null>(null);
  useEffect(() => {
    const day = dayInfo();
    setState({ day, picks: dailyPicks(day.date) });
    return watchUpdates(() => dayInfo().date !== day.date);
  }, []);
  if (!state) return null;
  return <Game day={state.day} picks={state.picks} />;
}
