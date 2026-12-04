// Compilación: un vídeo hecho de varios tramos («¿Conoces estas canciones?», «¿Cuál suena mejor?»),
// cada uno con su canción, su instrumento y su aspecto, numerados y con rótulo. Es el formato que
// mejor funciona en las cuentas de «music ball» (vídeos de 60 s con 6–8 melodías conocidas).
import { hitsDuration, scoreToHits } from './music/hits.ts';
import type { SceneStyle } from './scene/style.ts';
import type { Hit, MusicSettings, Note, Score, SoundSettings } from './types.ts';

export interface Segment {
  id: string;
  /** nombre de la canción o del instrumento (lo que se enseña como rótulo) */
  name: string;
  /** partitura recortada al tramo (solo las notas que suenan) */
  score: Score;
  source: { kind: 'midi' | 'transcription' | 'audio'; file?: string } | null;
  music: MusicSettings;
  sound: SoundSettings;
  style: SceneStyle;
}

export type LabelMode = 'numero' | 'numero+nombre' | 'nombre' | 'nada';

export interface Compilation {
  /** exportar la compilación (si no, el vídeo es la canción actual, como siempre) */
  enabled: boolean;
  segments: Segment[];
  /** rótulo fijo arriba («¿Cuál suena mejor?»); vacío = ninguno */
  title: string;
  labels: LabelMode;
  /** fundido entre tramos */
  transition: 'corte' | 'blanco' | 'negro';
  /** silencio entre tramos (s) */
  gap: number;
  /** cola tras la última nota de cada tramo (s) */
  tail: number;
  /** texto final (vacío = sin cierre) y cuánto dura */
  outro: string;
  outroSeconds: number;
  /** variar la bola, las teclas y los carriles en cada tramo */
  vary: boolean;
}

export const DEFAULT_COMPILATION: Compilation = {
  enabled: false,
  segments: [],
  title: '¿Cuál suena mejor?',
  labels: 'numero',
  transition: 'blanco',
  gap: 0.35,
  tail: 1.4,
  outro: '¿Cuál es tu favorita?\nComenta el número 👇',
  outroSeconds: 2.5,
  vary: true,
};

/** Duración por defecto del trozo de canción de un tramo (s): el estribillo, lo justo para reconocerla. */
export const SEGMENT_SECONDS = 8;

export function normalizeCompilation(c: Partial<Compilation> | null | undefined): Compilation {
  const d = { ...DEFAULT_COMPILATION, segments: [] as Segment[] };
  if (!c) return d;
  return {
    ...d,
    ...c,
    segments: Array.isArray(c.segments) ? c.segments.filter((s) => s && s.score && s.music && s.style) : [],
  };
}

/** Notas de la partitura que caen dentro del tramo elegido (con un pequeño margen), para guardar poco. */
export function trimScore(score: Score, music: MusicSettings): Score {
  const end = music.duration > 0 ? music.start + music.duration * music.speed : Infinity;
  const notes: Note[] = score.notes.filter((n) => n.time >= music.start - 0.05 && n.time < end + 0.05);
  return { ...score, notes, tracks: score.tracks.map((t) => ({ ...t })) };
}

const VARY_BALLS: SceneStyle['ballStyle3d'][] = ['canica', 'cromo', 'cristal', 'brillo', 'mate', 'neon'];
const VARY_COLORS = ['#2f6bff', '#ff4d6d', '#ffb703', '#3ddc84', '#b388ff', '#ff7a1a', '#00d4ff'];
const VARY_KEYS: SceneStyle['keyLook'][] = ['neon', 'madera', 'metal', 'pastel'];

/** Estilo con el que se dibuja el tramo k: el suyo, y si se pide variar, bola, teclas y carriles distintos. */
export function segmentStyle(comp: Compilation, seg: Segment, k: number): SceneStyle {
  if (!comp.vary) return seg.style;
  return {
    ...seg.style,
    ballStyle3d: VARY_BALLS[k % VARY_BALLS.length],
    ballColor3d: 'fija',
    ballColorFixed: VARY_COLORS[k % VARY_COLORS.length],
    ballColor2: k % 2 ? '#ffe9a8' : '#ffffff',
    railColor: VARY_COLORS[(k + 3) % VARY_COLORS.length],
    keyLook: VARY_KEYS[k % VARY_KEYS.length],
    seed: (seg.style.seed + 7919 * (k + 1)) % 100000,
  };
}

export interface TimelineSegment {
  k: number;
  start: number; // s en el vídeo
  duration: number; // s del tramo (sin el hueco)
  hits: Hit[];
  style: SceneStyle;
  seg: Segment;
}

export interface Timeline {
  segments: TimelineSegment[];
  /** duración total del vídeo (tramos, huecos y cierre) */
  duration: number;
  outroStart: number;
}

/** Coloca los tramos uno tras otro: choques de cada uno (desde su propio 0) y dónde empiezan en el vídeo. */
export function buildTimeline(comp: Compilation): Timeline {
  const segments: TimelineSegment[] = [];
  let t = 0;
  comp.segments.forEach((seg, k) => {
    const hits = scoreToHits(seg.score, seg.music);
    const duration = hits.length ? hitsDuration(hits, comp.tail) : 2;
    segments.push({ k, start: t, duration, hits, style: segmentStyle(comp, seg, k), seg });
    t += duration + comp.gap;
  });
  if (segments.length) t -= comp.gap;
  const outroStart = t;
  if (comp.outro.trim()) t += comp.outroSeconds;
  return { segments, duration: t, outroStart };
}

/** Tramo que se ve en el instante t: en el hueco entre dos, ya el siguiente (parado en su primer fotograma); en el cierre, el último. */
export function segmentAt(tl: Timeline, t: number): TimelineSegment | null {
  if (!tl.segments.length) return null;
  for (const s of tl.segments) if (t < s.start + s.duration) return s;
  return tl.segments[tl.segments.length - 1];
}

/** Resumen legible de la compilación (para la interfaz). */
export function describeTimeline(tl: Timeline): string {
  const n = tl.segments.length;
  if (!n) return 'Sin tramos todavía.';
  const secs = Math.round(tl.duration);
  return `${n} tramo${n === 1 ? '' : 's'} · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} en total`;
}

let counter = 0;
export function segmentId(): string {
  counter++;
  return `${Date.now().toString(36)}-${counter.toString(36)}`;
}
