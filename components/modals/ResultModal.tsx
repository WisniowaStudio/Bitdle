'use client';

import { useState } from 'react';
import { plural, praise } from '@/lib/text';
import Cover from '../Cover';
import Fit from '../Fit';
import type { RevealInfo } from '../game/RevealCard';
import Modal, { CloseX } from './Modal';
import s from './Modal.module.css';

export type GridCell = 'ok' | 'wrong' | 'half' | 'skip' | '';

export type ResultView =
  | { kind: 'daily'; info: RevealInfo; win: boolean; triesText: string; lostText?: string; grid: GridCell[]; streak: number; best: number; next?: { label: string; level: string } }
  | { kind: 'endless-win'; info: RevealInfo; tries: number; max: number; streak: number; grid: GridCell[] }
  | { kind: 'endless-over'; info: RevealInfo; streak: number; best: number; grid: GridCell[] }
  | { kind: 'wers-round'; info: RevealInfo; win: boolean; tries: number; max: number; grid: GridCell[] }
  | { kind: 'wers-final'; date: string; total: number; grids: GridCell[][] };

interface Props {
  view: ResultView;
  onClose: () => void;
  onCopy: () => Promise<boolean>;
  /** Następna runda / nowa seria / następny wers. */
  onNext: () => void;
  onLevel: (level: string) => void;
}

function Grid({ cells }: { cells: GridCell[] }) {
  if (!cells.length) return null;
  return (
    <div className={s.grid} aria-hidden="true">
      {cells.map((c, i) => (
        <i key={i} className={c ? s[c] : ''} style={{ animationDelay: `${120 + i * Math.min(60, 420 / cells.length)}ms` }} />
      ))}
    </div>
  );
}

function Head({ info }: { info: RevealInfo }) {
  return (
    <div className={s.cov}>
      <Cover title={info.title} src={info.cover} size="sm" />
      <div>
        <Fit as="h2">{info.title}</Fit>
        <p className={s.k}>
          {info.artist}
          {info.feat.length > 0 && ` ft. ${info.feat.join(', ')}`}
          {info.album && ` · ${info.album}`}
        </p>
        {info.note && <p className={s.k}>{info.note}</p>}
        {info.link && (
          <a className={s.link} href={info.link} target="_blank" rel="noopener noreferrer">
            Posłuchaj na Deezerze
          </a>
        )}
      </div>
    </div>
  );
}

export default function ResultModal({ view, onClose, onCopy, onNext, onLevel }: Props) {
  const [copyLabel, setCopyLabel] = useState('Kopiuj wynik');
  const copy = async () => setCopyLabel((await onCopy()) ? 'Skopiowano' : 'Nie udało się');
  const copyBtn = (primary = false) => (
    <button type="button" className={primary ? s.p : s.s} onClick={copy} data-primary={primary || undefined}>
      {copyLabel}
    </button>
  );

  let body: React.ReactNode;
  let acts: React.ReactNode;
  let head: React.ReactNode = null;

  switch (view.kind) {
    case 'daily':
      head = <Head info={view.info} />;
      body = (
        <>
          <p className={s.k}>{view.win ? view.triesText : view.lostText || 'Tym razem nie'}</p>
          <Grid cells={view.grid} />
          <p className={s.k} style={{ marginTop: 10 }}>
            Passa {view.streak} {plural(view.streak, 'dzień', 'dni', 'dni')} · rekord {view.best}
          </p>
        </>
      );
      acts = (
        <>
          {copyBtn()}
          {view.next ? (
            <button type="button" className={s.p} data-primary onClick={() => onLevel(view.next!.level)}>
              {view.next.label}
            </button>
          ) : (
            <button type="button" className={s.p} data-primary onClick={onClose}>
              Zamknij
            </button>
          )}
        </>
      );
      break;
    case 'endless-win':
      head = <Head info={view.info} />;
      body = (
        <>
          <p className={s.k}>
            {praise(view.tries, view.max)}! Trafione w {view.tries}. próbie · seria {view.streak}
          </p>
          <Grid cells={view.grid} />
        </>
      );
      acts = (
        <button type="button" className={s.p} data-primary onClick={onNext}>
          Następny
        </button>
      );
      break;
    case 'endless-over':
      head = <Head info={view.info} />;
      body = (
        <>
          <p className={s.k}>Koniec gry</p>
          <div className={s.big}>{view.streak}</div>
          <p className={s.k} style={{ marginTop: 6 }}>
            seria · rekord {view.best}
          </p>
          <Grid cells={view.grid} />
        </>
      );
      acts = (
        <>
          {copyBtn()}
          <button type="button" className={s.p} data-primary onClick={onNext}>
            Zagraj od nowa
          </button>
        </>
      );
      break;
    case 'wers-round':
      head = <Head info={view.info} />;
      body = (
        <>
          <p className={s.k}>{view.win ? `${praise(view.tries, view.max)}! Trafione w ${view.tries}. próbie` : 'Tym razem nie'}</p>
          <Grid cells={view.grid} />
        </>
      );
      acts = (
        <button type="button" className={s.p} data-primary onClick={onNext}>
          Następny wers
        </button>
      );
      break;
    case 'wers-final':
      body = (
        <>
          <p className={s.k}>Dokończ wers · {view.date}</p>
          <p className={s.k}>Wynik dnia</p>
          <div className={s.big}>{view.total}/3</div>
          <p className={s.k} style={{ marginTop: 6 }}>
            trafione wersy
          </p>
          {view.grids.map((g, i) => (
            <Grid key={i} cells={g} />
          ))}
        </>
      );
      acts = (
        <>
          <button type="button" className={s.s} onClick={onClose}>
            Zamknij
          </button>
          {copyBtn(true)}
        </>
      );
      break;
  }

  return (
    <Modal onClose={onClose} label="Wynik" closeButton>
      {head}
      {body}
      <div className={s.acts}>{acts}</div>
    </Modal>
  );
}
