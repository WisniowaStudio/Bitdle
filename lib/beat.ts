/**
 * Pierwszy bit w podglądzie. Deezer daje 30 s ze środka utworu, często ucięte w pół taktu,
 * więc szukamy pierwszego mocnego uderzenia (stopa, bas) i od niego puszczamy fragment.
 */
const HOP = 0.01; // s
const SEARCH = 14; // s, dalej nie szukamy, bo po bicie musi zostać 15 s fragmentu

function envelope(d: Float32Array, rate: number): number[] {
  const n = Math.round(rate * HOP);
  const out: number[] = [];
  for (let i = 0; i + n <= d.length; i += n) {
    let s = 0;
    for (let j = i; j < i + n; j++) s += d[j] * d[j];
    out.push(Math.sqrt(s / n));
  }
  return out;
}

/** Sekunda, od której zacząć. `low` = sam dół pasma (stopa), `full` = całość. */
export function findBeat(low: Float32Array, full: Float32Array, rate: number): number {
  const env = envelope(low, rate);
  // skok głośności względem poprzednich 60 ms; początek pliku liczymy jak ciszę
  const rise = env.map((v, i) => {
    let base = 0;
    if (i) {
      const prev = env.slice(Math.max(0, i - 6), i);
      base = prev.reduce((a, b) => a + b, 0) / prev.length;
    }
    return Math.max(0, v - base);
  });
  // pierwsze 40 ms pomijamy: tam „skok” robi samo ucięcie pliku
  const skip = Math.round(0.04 / HOP);
  const top = Math.max(...rise.slice(skip));
  let hit = -1;
  if (top > 0.02)
    for (let i = skip; i < Math.min(rise.length, SEARCH / HOP); i++)
      if (rise[i] >= top * 0.45) {
        hit = i;
        break;
      }
  if (hit < 0) {
    // bez wyraźnego bitu: od pierwszego słyszalnego dźwięku
    const all = envelope(full, rate);
    const loud = Math.max(...all);
    hit = Math.max(0, all.findIndex((v) => v > loud * 0.1));
    return hit * HOP;
  }
  // cofamy do miejsca, gdzie uderzenie się zaczyna
  let k = hit;
  while (k > 0 && hit - k < 5 && env[k - 1] > env[hit] * 0.35) k--;
  return Math.max(0, k * HOP - 0.01);
}

type Ctx = typeof OfflineAudioContext;

/** Wycinek jako plik WAV: zaczyna się dokładnie na bicie, więc telefon nie musi nic przewijać. */
function wav(buf: AudioBuffer, from: number, seconds: number): Blob {
  const rate = buf.sampleRate;
  const ch = Math.min(2, buf.numberOfChannels);
  const start = Math.round(from * rate);
  const n = Math.max(0, Math.min(buf.length - start, Math.round(seconds * rate)));
  const v = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const text = (at: number, t: string) => [...t].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  v.setUint32(4, 36 + n * ch * 2, true);
  text(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, ch, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * ch * 2, true);
  v.setUint16(32, ch * 2, true);
  v.setUint16(34, 16, true);
  text(36, 'data');
  v.setUint32(40, n * ch * 2, true);
  const soft = rate * 0.003; // 3 ms narastania, żeby nie trzasnęło
  for (let c = 0; c < ch; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < n; i++) {
      const x = Math.max(-1, Math.min(1, d[start + i] * Math.min(1, i / soft)));
      v.setInt16(44 + (i * ch + c) * 2, x * 32767, true);
    }
  }
  return new Blob([v.buffer], { type: 'audio/wav' });
}

/** Podgląd (mp3) → fragment od pierwszego bitu o długości `seconds`. */
export async function clipFromBeat(data: ArrayBuffer, seconds: number): Promise<Blob> {
  const C: Ctx = window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext: Ctx }).webkitOfflineAudioContext;
  const buf = await new Promise<AudioBuffer>((ok, bad) => {
    // starsze Safari zna tylko wersję z funkcjami zwrotnymi
    const p = new C(1, 1, 44100).decodeAudioData(data, ok, bad);
    p?.catch?.(bad);
  });
  const len = Math.min(buf.length, Math.round(buf.sampleRate * (SEARCH + 1)));
  const ctx = new C(1, len, buf.sampleRate);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 140;
  src.connect(lp).connect(ctx.destination);
  src.start();
  const low = await new Promise<AudioBuffer>((ok, bad) => {
    ctx.oncomplete = (e) => ok(e.renderedBuffer);
    const p = ctx.startRendering() as Promise<AudioBuffer> | undefined;
    p?.catch?.(bad);
  });
  return wav(buf, findBeat(low.getChannelData(0), buf.getChannelData(0), buf.sampleRate), seconds);
}
