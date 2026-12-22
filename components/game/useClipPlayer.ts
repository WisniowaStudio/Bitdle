'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { clipFromBeat } from '@/lib/beat';
import { STEPS } from '@/lib/constants';

/** Tyle czekamy na znalezienie bitu; potem gramy od początku podglądu. */
const WAIT = 4000;
const TOTAL = STEPS[STEPS.length - 1];

/**
 * Odtwarza podgląd od pierwszego bitu przez dokładnie `seconds` sekund.
 * Koniec liczymy z audio.currentTime, a nie z zegara, więc 0,1 s to 0,1 s dźwięku,
 * nawet jeśli telefon chwilę buforuje. play() wołamy prosto z kliknięcia (wymóg iOS).
 */
export function useClipPlayer(src: string | null) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const progress = useRef<HTMLDivElement | null>(null);
  const raf = useRef(0);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);

  const setVars = (fill: number, ring: number) => {
    const el = progress.current;
    if (!el) return;
    el.style.setProperty('--fill', String(fill));
    el.style.setProperty('--ring', String(ring));
  };

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    const a = audio.current;
    if (a) {
      a.pause();
      try {
        a.currentTime = 0;
      } catch {
        /* jeszcze nie załadowane */
      }
    }
    setVars(0, 0);
    setPlaying(false);
  }, []);

  useEffect(() => {
    if (!audio.current) {
      const a = new Audio();
      a.preload = 'auto';
      audio.current = a;
    }
    const a = audio.current;
    stop();
    setReady(false);
    a.removeAttribute('src');
    if (!src) return;
    let open = true; // liczy się tylko pierwszy wynik: gotowy fragment albo upływ czasu
    let url = '';
    const use = (s: string) => {
      open = false;
      clearTimeout(timer);
      a.src = s;
      a.load();
      setReady(true);
    };
    const plain = () => open && use(src);
    const timer = setTimeout(plain, WAIT);
    fetch(src)
      .then((r) => r.arrayBuffer())
      .then((b) => clipFromBeat(b, TOTAL + 0.5))
      .then((clip) => {
        if (open) use((url = URL.createObjectURL(clip)));
      })
      .catch(plain);
    return () => {
      open = false;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [src, stop]);

  useEffect(() => () => stop(), [stop]);

  const play = useCallback(
    (seconds: number): boolean => {
      const a = audio.current;
      if (!a || !src || !ready) return false;
      if (playing) {
        stop();
        return true;
      }
      cancelAnimationFrame(raf.current);
      try {
        a.currentTime = 0;
      } catch {
        /* ok */
      }
      setPlaying(true);
      const tick = () => {
        const t = a.currentTime;
        setVars(Math.min(t, seconds) / TOTAL, Math.min(1, t / seconds));
        if (t >= seconds || a.ended) {
          stop();
          return;
        }
        raf.current = requestAnimationFrame(tick);
      };
      a.play().then(
        () => {
          raf.current = requestAnimationFrame(tick);
        },
        () => stop(),
      );
      return true;
    },
    [src, ready, playing, stop],
  );

  return { play, stop, playing, ready, progressRef: progress };
}
