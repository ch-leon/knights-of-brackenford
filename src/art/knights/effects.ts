// src/art/knights/effects.ts — the marks motion leaves: blade trails, dust, speed lines, sparks.
// Drawn without an outline so they never read as part of the figure.
import type { Brush, Vec } from './brush';
import { GOLD, type Ramp } from './palette';

const TRAIL: Ramp = [0x7fa6cf, 0xa9cbea, 0xd2e8f8, 0xf2fbff, 0xffffff];
const DUST: Ramp = [0x9c8566, 0xb89f7c, 0xd3bd98, 0xe9dabb, 0xfaf1da];
const RAD = Math.PI / 180;

/** A crescent swept from one angle to another round (0, 0), thin where the blade was and full where it is. */
export function drawArc(b: Brush, radius: number, from: number, to: number, weight: number): void {
  const n = Math.max(6, Math.round(Math.abs(to - from) / 8)), outer: number[] = [], inner: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = (from + (to - from) * t) * RAD, thick = 11 * weight * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.06));
    outer.push(Math.cos(a) * radius, Math.sin(a) * radius);
    inner.unshift(Math.cos(a) * (radius - thick), Math.sin(a) * (radius - thick));
  }
  b.poly(TRAIL, (x, y) => {
    const r = Math.hypot(x, y);
    return r > radius - 2 ? 4 : r > radius - 5 ? 3 : r > radius - 8 ? 2 : 1;
  }, ...outer, ...inner);
  b.stamp(null);
}

/** A puff kicked up behind a foot or hoof. `age` runs 0 to 1. */
export function drawDust(b: Brush, x: number, y: number, age: number, size = 1): void {
  if (age <= 0 || age >= 1) return;
  const r = size * (2 + 2.6 * age), up = 5 * age * size;
  b.ball(DUST, x, y - r * 0.7 - up * 0.3, r, r * 0.8);
  if (age < 0.8) b.ball(DUST, x - 4 * size - 3 * age, y - r * 0.5, r * 0.7, r * 0.55);
  if (age < 0.6) b.ball(DUST, x + 3 * size, y - r * 0.4, r * 0.5);
  b.stamp(null);
}

const TURF: Ramp = [0x33231c, 0x553826, 0x7a5233, 0x9c7145, 0xc39a68];
/**
 * Turf raked up by an impatient hoof and thrown out behind the horse. `at` places a point that far
 * behind the girth, that far off the ground and that far out to the side away from the viewer, so both views can use it.
 * Never empty: a still picture has to show it too.
 */
export function drawTurf(b: Brush, at: (behind: number, up: number, out: number) => Vec, beat: number): void {
  for (const [behind, lag, size] of [[20, 0, 1.7], [29, 5, 2], [38, 2, 1.5]] as const) drawDust(b, ...at(behind, 0, 0), (((beat + lag) % 8) + 1) / 10, size);
  for (let i = 0; i < 6; i++) {
    const t = ((beat + i * 3 + 1) % 8) / 8, [x, y] = at(24 + (12 + 2 * i) * t, (22 + 6 * (i % 3)) * 4 * t * (1 - t) + 2, 10 + (12 + 3 * i) * t);
    b.ball(TURF, x, y, i % 2 ? 2.8 : 2);
  }
  b.stamp();
}

/** Streaks left in the air behind a charge. */
export function drawSpeedLines(b: Brush, x: number, top: number, height: number, beat: number, length: number): void {
  for (let i = 0; i < 5; i++) {
    const row = top + Math.round((height * ((i * 3 + beat) % 7)) / 7), len = length * (0.5 + 0.5 * (((i * 5 + beat * 3) % 4) / 3));
    const from = x - ((i * 7 + beat * 5) % 9);
    b.line(TRAIL[3], from - len, row, from, row);
    if (i % 2) b.line(TRAIL[1], from - len * 0.6, row + 1, from - 2, row + 1);
  }
  b.stamp(null);
}

const SPARK = [
  ['.....', '..w..', '.www.', '..w..', '.....'],
  ['..g..', '..w..', 'gwwwg', '..w..', '..g..'],
  ['..g..', '.....', 'g.w.g', '.....', '..g..'],
];
/** Four-pointed glints around a cheering knight. */
export function drawSparkles(b: Brush, spots: readonly (readonly [number, number])[], beat: number): void {
  spots.forEach(([x, y], i) => {
    const k = (beat + i * 3) % 5;
    if (k < 3) b.grid(SPARK[k], { w: 0xfffbe2, g: GOLD[3] }, x, y);
  });
  b.stamp(null);
}
