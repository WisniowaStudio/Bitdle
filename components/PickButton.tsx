import { initials } from '@/lib/text';
import s from './PickButton.module.css';

export interface PickThumb {
  name: string;
  picture?: string;
}

/** Prostokąt wyboru wykonawców (tylko Bez końca). */
export default function PickButton({
  thumbs,
  sub,
  text,
  onClick,
}: {
  thumbs: PickThumb[];
  sub: string;
  text: string;
  onClick: () => void;
}) {
  return (
    <div className={s.wrap}>
      <button type="button" className={s.pick} onClick={onClick}>
        <span className={s.thumbs} aria-hidden="true">
          {thumbs.map((t) => (
            <i key={t.name}>
              {t.picture ? (
                // Obrazy wprost z adresów Deezera (bez pobierania i cache'owania).
                // eslint-disable-next-line @next/next/no-img-element
                <img src={t.picture} alt="" referrerPolicy="no-referrer" />
              ) : (
                initials(t.name)
              )}
            </i>
          ))}
        </span>
        <span className={s.pt}>
          <small>{sub}</small>
          <b>{text}</b>
        </span>
        <em>Zmień</em>
      </button>
    </div>
  );
}
