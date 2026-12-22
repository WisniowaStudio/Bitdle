import { initials } from '@/lib/text';
import Pic from './Pic';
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
              <Pic src={t.picture} alt={initials(t.name)} />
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
