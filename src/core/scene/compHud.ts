// Rótulos de una compilación: la pregunta fija arriba, el número (o el nombre, escrito a máquina) de
// cada tramo, el fundido entre tramos y el texto de cierre. Canvas 2D de 1080×1920, igual en la vista
// previa y en el vídeo.
import type { Compilation, Timeline } from '../compilation.ts';
import { segmentAt } from '../compilation.ts';
import { VIDEO_H as H, VIDEO_W as W } from '../types.ts';
import { FONT, type Ctx } from './draw.ts';

const PILL_Y = 250; // centro del rótulo fijo (zona segura: debajo de la barra superior de TikTok)
const LABEL_Y = 430; // centro del número o del nombre del tramo
const FADE = 0.22; // s de fundido a cada lado del corte
const TYPE_DELAY = 0.15; // s antes de empezar a escribir el nombre
const TYPE_CPS = 22; // caracteres por segundo

function shadowOn(x: Ctx, blur = 16, dy = 5): void {
  x.shadowColor = 'rgba(0,0,0,0.45)';
  x.shadowBlur = blur;
  x.shadowOffsetX = 0;
  x.shadowOffsetY = dy;
}
function shadowOff(x: Ctx): void {
  x.shadowColor = 'transparent';
  x.shadowBlur = 0;
  x.shadowOffsetY = 0;
}

/** Opacidad del fundido (0..1) en el instante t: sube antes de cada corte y baja al empezar el tramo siguiente. */
export function transitionAlpha(tl: Timeline, comp: Compilation, t: number): number {
  if (comp.transition === 'corte') return 0;
  let a = 0;
  for (let i = 0; i < tl.segments.length - 1; i++) {
    const s = tl.segments[i];
    const end = s.start + s.duration;
    const next = tl.segments[i + 1].start;
    if (t >= end - FADE && t < end) a = Math.max(a, (t - (end - FADE)) / FADE);
    else if (t >= end && t < next) a = 1;
    else if (t >= next && t < next + FADE) a = Math.max(a, 1 - (t - next) / FADE);
  }
  return Math.min(1, Math.max(0, a));
}

/** Rótulo fijo en píldora oscura, centrado arriba. */
function drawPill(x: Ctx, text: string): void {
  x.font = `800 46px ${FONT}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const tw = Math.min(x.measureText(text).width, W - 200);
  const pw = tw + 72;
  const ph = 92;
  shadowOn(x, 18, 6);
  x.fillStyle = 'rgba(10,10,16,0.86)';
  x.beginPath();
  x.roundRect((W - pw) / 2, PILL_Y - ph / 2, pw, ph, 24);
  x.fill();
  shadowOff(x);
  x.fillStyle = '#ffffff';
  x.fillText(text, W / 2, PILL_Y + 2, W - 200);
}

/** Número grande del tramo. */
function drawNumber(x: Ctx, n: number, age: number): void {
  const pop = Math.min(1, age / 0.25);
  const scale = 0.7 + 0.3 * (1 - Math.pow(1 - pop, 3));
  x.save();
  x.translate(W / 2, LABEL_Y);
  x.scale(scale, scale);
  x.font = `800 150px ${FONT}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  shadowOn(x, 22, 8);
  x.fillStyle = '#ffffff';
  x.fillText(String(n), 0, 8);
  shadowOff(x);
  x.restore();
}

/** Nombre del tramo escrito a máquina sobre una caja blanca (texto azul y cursor). */
function drawTyped(x: Ctx, text: string, age: number): void {
  const typed = Math.max(0, Math.floor((age - TYPE_DELAY) * TYPE_CPS));
  const shown = text.slice(0, Math.min(text.length, typed));
  const done = typed >= text.length;
  const caretOn = !done || (age < TYPE_DELAY + text.length / TYPE_CPS + 1.2 && Math.floor(age * 3) % 2 === 0);
  x.font = `800 50px ${FONT}`;
  x.textAlign = 'left';
  x.textBaseline = 'middle';
  const full = Math.min(x.measureText(text).width, W - 200);
  const bw = full + 76;
  const bh = 86;
  const bx = (W - bw) / 2;
  shadowOn(x, 18, 6);
  x.fillStyle = 'rgba(255,255,255,0.94)';
  x.beginPath();
  x.roundRect(bx, LABEL_Y - bh / 2, bw, bh, 16);
  x.fill();
  shadowOff(x);
  x.fillStyle = '#1446ff';
  x.fillText(shown, bx + 32, LABEL_Y + 2, W - 200);
  if (caretOn) {
    const cx = bx + 32 + Math.min(x.measureText(shown).width, W - 200) + 6;
    x.fillRect(cx, LABEL_Y - 26, 12, 52);
  }
}

/** Texto de cierre centrado (varias líneas separadas por saltos de línea). */
function drawOutro(x: Ctx, text: string, age: number): void {
  const a = Math.min(1, age / 0.3);
  x.fillStyle = `rgba(0,0,0,${0.35 * a})`;
  x.fillRect(0, 0, W, H);
  const lines = text.split('\n').filter((l) => l.trim());
  const scale = 0.85 + 0.15 * (1 - Math.pow(1 - a, 3));
  x.save();
  x.globalAlpha = a;
  x.translate(W / 2, H * 0.47);
  x.scale(scale, scale);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  shadowOn(x, 22, 8);
  let y = -((lines.length - 1) * 55);
  lines.forEach((l, i) => {
    x.font = i === 0 ? `800 76px ${FONT}` : `600 54px ${FONT}`;
    x.fillStyle = '#ffffff';
    x.fillText(l, 0, y, W - 160);
    y += i === 0 ? 120 : 90;
  });
  shadowOff(x);
  x.restore();
  x.globalAlpha = 1;
}

/** Dibuja los rótulos de la compilación para el instante t del vídeo (sobre la escena ya dibujada). */
export function drawCompilationHud(x: Ctx, comp: Compilation, tl: Timeline, t: number): void {
  x.globalCompositeOperation = 'source-over';
  x.globalAlpha = 1;
  const s = segmentAt(tl, t);
  if (!s) return;
  const inOutro = !!comp.outro.trim() && t >= tl.outroStart;
  if (comp.title) drawPill(x, comp.title);
  if (!inOutro) {
    const age = t - s.start;
    const label = comp.labels;
    const name = s.seg.name.trim();
    if (label === 'numero') drawNumber(x, s.k + 1, age);
    else if (label === 'numero+nombre') drawTyped(x, `${s.k + 1}. ${name || 'Tramo ' + (s.k + 1)}`, age);
    else if (label === 'nombre' && name) drawTyped(x, name, age);
  } else drawOutro(x, comp.outro, t - tl.outroStart);
  const fa = transitionAlpha(tl, comp, t);
  if (fa > 0) {
    x.fillStyle = comp.transition === 'negro' ? `rgba(0,0,0,${fa})` : `rgba(255,255,255,${fa})`;
    x.fillRect(0, 0, W, H);
  }
}
