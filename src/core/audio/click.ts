// «Toc» de la bola al chocar (ASMR): un golpecito corto y sordo, generado (sin samples), que se mezcla
// bajo la nota. Es lo que da la textura de «satisfying» a los vídeos de bolas musicales.
let cached: { sr: number; data: Float32Array } | null = null;

/** Muestra mono del golpe a `sampleRate` Hz (unos 45 ms), con pico 1. */
export function makeClick(sampleRate: number): Float32Array {
  if (cached && cached.sr === sampleRate) return cached.data;
  const n = Math.round(0.045 * sampleRate);
  const out = new Float32Array(n);
  let seed = 12345;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296 - 0.5;
  };
  let lp = 0;
  const a = Math.exp((-2 * Math.PI * 3200) / sampleRate);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    // cuerpo: seno que baja de 2,1 kHz a 700 Hz en 12 ms y se apaga rápido
    const f = 700 + 1400 * Math.exp(-t / 0.006);
    phase += (2 * Math.PI * f) / sampleRate;
    const body = Math.sin(phase) * Math.exp(-t / 0.011);
    // ataque: ráfaga de ruido filtrada, 4 ms
    lp = a * lp + (1 - a) * rnd();
    const noise = lp * 6 * Math.exp(-t / 0.0025);
    out[i] = 0.8 * body + noise;
  }
  let peak = 1e-6;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
  for (let i = 0; i < n; i++) out[i] /= peak;
  cached = { sr: sampleRate, data: out };
  return out;
}

/** Ganancia del golpe de un choque según su fuerza (0..1) y el ajuste de sonido (0..1). */
export const clickGain = (click: number, strength: number): number => click * 0.55 * (0.45 + 0.55 * strength);
