import { initials } from '@/lib/text';
import Pic from './Pic';
import s from './Cover.module.css';

/** Okładka: prawdziwa z Deezera (wprost z ich adresu) albo czarny kwadrat z inicjałami. */
export default function Cover({ title, src, size }: { title: string; src?: string; size: 'sm' | 'lg' }) {
  return (
    <div className={`${s.art} ${size === 'lg' ? s.lg : ''}`} aria-hidden="true">
      <Pic src={src} alt={initials(title)} />
    </div>
  );
}
