import { praise } from '@/lib/text';
import Cover from '../Cover';
import Fit from '../Fit';
import s from './RevealCard.module.css';

export interface RevealInfo {
  title: string;
  artist: string;
  feat: string[];
  album: string;
  cover?: string;
  link?: string;
  /** Dodatkowa linijka, np. czyje były pozostałe trzy. */
  note?: string;
}

interface Props {
  info: RevealInfo;
  win: boolean;
  tries: number;
  max: number;
  /** Napis nad tytułem zamiast „… · N. próba”. */
  status?: string;
  onResult: () => void;
  next?: { label: string; onClick: () => void };
}

/** Codzienna po rundzie: utwór pokazany zamiast pola odpowiedzi. */
export default function RevealCard({ info, win, tries, max, status, onResult, next }: Props) {
  return (
    <div className={s.reveal}>
      <Cover title={info.title} src={info.cover} size="lg" />
      <div className={s.rt}>
        <small className={win ? s.w : s.l}>{status || (win ? `${praise(tries, max)} · ${tries}. próba` : 'Tym razem nie')}</small>
        <Fit className="disp">{info.title}</Fit>
        <span>
          {info.artist}
          {info.feat.length > 0 && ` ft. ${info.feat.join(', ')}`}
          {info.album && ` · ${info.album}`}
        </span>
        {info.note && <span>{info.note}</span>}
        {info.link && (
          <a className={s.link} href={info.link} target="_blank" rel="noopener noreferrer">
            Posłuchaj na Deezerze
          </a>
        )}
      </div>
      <div className={s.rb}>
        <button type="button" onClick={onResult}>
          Pokaż wynik
        </button>
        {next && (
          <button type="button" className={s.p} onClick={next.onClick}>
            {next.label}
          </button>
        )}
      </div>
    </div>
  );
}
