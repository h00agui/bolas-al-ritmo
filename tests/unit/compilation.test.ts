import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { parseMidi } from '@core/midi/parse.ts';
import { DEFAULT_MUSIC } from '@core/music/hits.ts';
import { DEFAULT_SOUND, renderHits } from '@core/audio/sampler.ts';
import { makeClick } from '@core/audio/click.ts';
import { DEFAULT_STYLE } from '@core/scene/style.ts';
import {
  buildTimeline,
  DEFAULT_COMPILATION,
  normalizeCompilation,
  segmentAt,
  segmentStyle,
  trimScore,
  type Compilation,
  type Segment,
} from '@core/compilation.ts';
import { transitionAlpha } from '@core/scene/compHud.ts';
import type { Instrument } from '@core/audio/instruments.ts';

const score = parseMidi(fs.readFileSync('public/demo/para-elisa.mid'), 'demo');

function seg(id: string, start: number, duration: number, instrument = 'piano'): Segment {
  const music = { ...DEFAULT_MUSIC, start, duration };
  return {
    id,
    name: `Tramo ${id}`,
    score: trimScore(score, music),
    source: { kind: 'midi' },
    music,
    sound: { ...DEFAULT_SOUND, instrument },
    style: { ...DEFAULT_STYLE, colors: [...DEFAULT_STYLE.colors] },
  };
}
const comp = (over: Partial<Compilation> = {}): Compilation => ({
  ...DEFAULT_COMPILATION,
  segments: [seg('a', 0, 8), seg('b', 10, 6, 'marimba'), seg('c', 20, 8, 'kalimba')],
  ...over,
});

describe('compilación de tramos', () => {
  it('recorta la partitura al tramo y conserva las notas que suenan', () => {
    const music = { ...DEFAULT_MUSIC, start: 10, duration: 6 };
    const t = trimScore(score, music);
    expect(t.notes.length).toBeGreaterThan(5);
    expect(t.notes.length).toBeLessThan(score.notes.length);
    for (const n of t.notes) {
      expect(n.time).toBeGreaterThanOrEqual(9.9);
      expect(n.time).toBeLessThan(16.1);
    }
  });
  it('coloca los tramos uno tras otro con el hueco y el cierre', () => {
    const c = comp();
    const tl = buildTimeline(c);
    expect(tl.segments.length).toBe(3);
    expect(tl.segments[0].start).toBe(0);
    for (let i = 1; i < 3; i++) {
      const prev = tl.segments[i - 1];
      expect(tl.segments[i].start).toBeCloseTo(prev.start + prev.duration + c.gap, 5);
      // cada tramo empieza desde su propio 0 (lead) y dura lo que sus notas más la cola
      expect(tl.segments[i].hits[0].t).toBeCloseTo(DEFAULT_MUSIC.lead, 3);
    }
    for (const s of tl.segments) {
      expect(s.hits.length).toBeGreaterThan(3);
      expect(s.duration).toBeLessThanOrEqual(s.seg.music.duration + c.tail + 0.6);
    }
    const last = tl.segments[2];
    expect(tl.outroStart).toBeCloseTo(last.start + last.duration, 5);
    expect(tl.duration).toBeCloseTo(tl.outroStart + c.outroSeconds, 5);
    // sin cierre, el vídeo acaba con el último tramo
    expect(buildTimeline(comp({ outro: '' })).duration).toBeCloseTo(tl.outroStart, 5);
  });
  it('sabe qué tramo toca en cada instante (en el hueco ya se ve el siguiente; en el cierre, el último)', () => {
    const tl = buildTimeline(comp());
    const s1 = tl.segments[1];
    expect(segmentAt(tl, 0.1)!.k).toBe(0);
    expect(segmentAt(tl, s1.start + 1)!.k).toBe(1);
    expect(segmentAt(tl, s1.start + s1.duration + 0.1)!.k).toBe(2);
    expect(segmentAt(tl, tl.duration - 0.1)!.k).toBe(2);
    expect(segmentAt({ segments: [], duration: 0, outroStart: 0 }, 0)).toBeNull();
  });
  it('el fundido sube antes de cada corte, cubre el hueco y baja al empezar el siguiente', () => {
    const c = comp();
    const tl = buildTimeline(c);
    const end0 = tl.segments[0].start + tl.segments[0].duration;
    const start1 = tl.segments[1].start;
    expect(transitionAlpha(tl, c, end0 - 1)).toBe(0);
    expect(transitionAlpha(tl, c, end0 - 0.001)).toBeGreaterThan(0.9);
    expect(transitionAlpha(tl, c, (end0 + start1) / 2)).toBe(1);
    expect(transitionAlpha(tl, c, start1 + 0.5)).toBe(0);
    expect(transitionAlpha(tl, { ...c, transition: 'corte' }, end0 - 0.001)).toBe(0);
  });
  it('variar el aspecto da bolas, teclas y carriles distintos en tramos seguidos', () => {
    const c = comp({ vary: true });
    const a = segmentStyle(c, c.segments[0], 0);
    const b = segmentStyle(c, c.segments[1], 1);
    expect(a.ballStyle3d).not.toBe(b.ballStyle3d);
    expect(a.keyLook).not.toBe(b.keyLook);
    expect(a.seed).not.toBe(b.seed);
    expect(segmentStyle(comp({ vary: false }), c.segments[1], 1)).toBe(c.segments[1].style);
  });
  it('normaliza lo guardado (tramos rotos fuera, valores por defecto dentro)', () => {
    const n = normalizeCompilation({ segments: [seg('x', 0, 5), { id: 'roto' } as never], gap: 1 });
    expect(n.segments.length).toBe(1);
    expect(n.gap).toBe(1);
    expect(n.title).toBe(DEFAULT_COMPILATION.title);
    expect(normalizeCompilation(null).segments).toEqual([]);
  });
});

describe('golpe de la bola (ASMR)', () => {
  it('es un golpe corto, con pico 1 y se mezcla bajo la nota', async () => {
    const c = makeClick(48000);
    expect(c.length).toBeLessThan(0.06 * 48000);
    expect(Math.max(...Array.from(c).map(Math.abs))).toBeCloseTo(1, 5);
    const inst: Instrument = {
      id: 'test',
      sampleRate: 48000,
      samples: new Map([[60, new Float32Array(48000).fill(0)]]),
      midis: [60],
    };
    const hits = [{ t: 0.5, notes: [{ midi: 60, velocity: 0.8, duration: 0.3 }], strength: 0.8 }];
    const [L] = await renderHits(hits, inst, { ...DEFAULT_SOUND, reverb: 0, click: 0.5 }, 1.5, 48000);
    const at = (s: number) => Math.abs(L[Math.round(s * 48000)]);
    // suena justo en el choque y ya no 60 ms después
    let peak = 0;
    for (let i = 0; i < 0.045 * 48000; i++) peak = Math.max(peak, at(0.5 + i / 48000));
    expect(peak).toBeGreaterThan(0.05);
    expect(at(0.56)).toBe(0);
    const [L0] = await renderHits(hits, inst, { ...DEFAULT_SOUND, reverb: 0, click: 0 }, 1.5, 48000);
    expect(Math.max(...Array.from(L0).map(Math.abs))).toBe(0);
  });
});
