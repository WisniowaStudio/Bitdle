import Game from '@/components/Game';
import { dayInfo } from '@/lib/day';
import { dailyPicks } from '@/lib/pick';

// Numer dnia i utwory dnia liczone na serwerze przy każdym wejściu (Europe/Warsaw).
export const dynamic = 'force-dynamic';

export default function Page() {
  const day = dayInfo();
  return <Game day={day} picks={dailyPicks(day.date)} />;
}
