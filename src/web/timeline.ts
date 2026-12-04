// Trabajos de exportación: una canción suelta o una compilación de tramos, con la misma interfaz que
// consume export.ts (audio completo, preparación y dibujo del instante t).
import type { Instrument } from '@core/audio/instruments.ts';
import { renderHits } from '@core/audio/sampler.ts';
import {
  buildTimeline,
  segmentAt,
  type Compilation,
  type Timeline,
  type TimelineSegment,
} from '@core/compilation.ts';
import { getMode, type Mode } from '@core/modes/index.ts';
import { buildProject } from '@core/project.ts';
import { drawCompilationHud } from '@core/scene/compHud.ts';
import { prepareHud, type Ctx, type DrawEnv } from '@core/scene/draw.ts';
import type { SceneStyle } from '@core/scene/style.ts';
import { SAMPLE_RATE, type Hit, type SoundSettings } from '@core/types.ts';
import type { ExportJob } from './export.ts';

type Progress = (p: number) => void | Promise<void>;
type JobBase = Pick<ExportJob, 'duration' | 'renderAudio' | 'prepare' | 'draw'>;

/** Una canción: lo de siempre. */
export function singleJob(a: {
  hits: Hit[];
  duration: number;
  plan: unknown;
  style: SceneStyle;
  mode: Mode<unknown>;
  instrument: Instrument;
  sound: SoundSettings;
}): JobBase {
  return {
    duration: a.duration,
    renderAudio: (onProgress) =>
      renderHits(a.hits, a.instrument, a.sound, a.duration, SAMPLE_RATE, onProgress),
    async prepare(env) {
      await a.mode.prepare?.(env);
      await prepareHud(a.style, env);
    },
    draw(ctx, t, env) {
      a.mode.draw(ctx, t, a.plan, a.style, env);
    },
  };
}

interface BuiltSegment extends TimelineSegment {
  plan: unknown;
  mode: Mode<unknown>;
  drawStyle: SceneStyle;
}

/** Planes de cada tramo (la trayectoria se calcula con su propio estilo). */
export function buildSegments(comp: Compilation, tl: Timeline): BuiltSegment[] {
  return tl.segments.map((s) => {
    const style = s.style;
    const built = buildProject(
      {
        app: 'bolas-al-ritmo',
        version: 1,
        name: s.seg.name,
        source: s.seg.source,
        music: s.seg.music,
        sound: s.seg.sound,
        style,
      },
      s.seg.score,
    );
    // el rótulo de la compilación sustituye al título del estilo (el usuario sigue abajo)
    const drawStyle: SceneStyle = { ...style, title: '', subtitle: '' };
    return { ...s, hits: built.hits, plan: built.plan, mode: getMode(style.mode), drawStyle };
  });
}

/** Mezcla el audio de todos los tramos en una pista estéreo de toda la compilación. */
export async function renderTimelineAudio(
  comp: Compilation,
  tl: Timeline,
  segs: BuiltSegment[],
  instruments: Map<string, Instrument>,
  onProgress?: Progress,
): Promise<[Float32Array, Float32Array]> {
  const n = Math.ceil(tl.duration * SAMPLE_RATE);
  const out: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)];
  const fadeN = Math.round(0.5 * SAMPLE_RATE);
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const inst = instruments.get(s.seg.sound.instrument);
    if (!inst) continue;
    // cada tramo suena un poco más allá de su final (la cola de las notas cae en el hueco) y se apaga
    const len = s.duration + comp.gap + 0.4;
    const [L, R] = await renderHits(s.hits, inst, s.seg.sound, len, SAMPLE_RATE, async (p) => {
      if (onProgress) await onProgress((i + p) / segs.length);
    });
    const off = Math.round(s.start * SAMPLE_RATE);
    const m = Math.min(L.length, n - off);
    for (let j = 0; j < m; j++) {
      const g = j > m - fadeN ? (m - j) / fadeN : 1;
      out[0][off + j] += L[j] * g;
      out[1][off + j] += R[j] * g;
    }
  }
  return out;
}

/** Una compilación: tramos uno tras otro, con sus rótulos, fundidos y cierre. */
export function compilationJob(
  comp: Compilation,
  instruments: Map<string, Instrument>,
): JobBase & { timeline: Timeline } {
  const tl = buildTimeline(comp);
  const segs = buildSegments(comp, tl);
  const FPS_GUARD = 1 / 60;
  return {
    timeline: tl,
    duration: tl.duration,
    renderAudio: (onProgress) => renderTimelineAudio(comp, tl, segs, instruments, onProgress),
    async prepare(env) {
      for (const s of segs) {
        await s.mode.prepare?.(env);
        await prepareHud(s.drawStyle, env);
      }
    },
    draw(ctx: Ctx, t: number, env: DrawEnv) {
      const s = segmentAt(tl, t) as BuiltSegment | null;
      if (!s) return;
      const b = segs[s.k];
      // en el hueco entre tramos (y en el cierre) se queda el último fotograma del tramo
      const local = Math.min(t - b.start, b.duration - FPS_GUARD);
      b.mode.draw(ctx, Math.max(0, local), b.plan, b.drawStyle, env);
      drawCompilationHud(ctx, comp, tl, t);
    },
  };
}
