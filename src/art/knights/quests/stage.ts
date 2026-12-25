// src/art/knights/quests/stage.ts — the board a quest postcard is painted on: skies, hills, light and rain.
//
// Backgrounds go straight onto the board as flat, dithered colour with no outline. Anything that matters
// is drawn with the Brush, inside its dark edge, so knights and monsters always stand off the scenery.
import { bayer, mix, noise2, PixelBuffer } from '../../pixel';
import { Brush } from '../brush';
import type { Ramp } from '../palette';

/** Every postcard is this size. A knight on foot is about 60 tall. */
export const CARD = { w: 256, h: 160 } as const;

/** The same picture facing the other way. */
export function flipped(src: PixelBuffer): PixelBuffer {
  const out = new PixelBuffer(src.w, src.h), from = new Uint32Array(src.data.buffer), to = new Uint32Array(out.data.buffer);
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) to[y * src.w + x] = from[y * src.w + src.w - 1 - x]!;
  return out;
}

export interface Light { x: number; y: number; r: number }

export class Stage {
  readonly b = new Brush(CARD.w, CARD.h, 0, 0);
  get out(): PixelBuffer { return this.b.out; }

  /** Static postcards and exports always take the resting pose. */
  action(draw: (ms: number) => void): void { draw(0); }

  /** Bands of colour from `y0` down to `y1`, dithered into each other. */
  sky(colours: readonly number[], y0 = 0, y1: number = CARD.h): void {
    const last = colours.length - 1;
    for (let y = y0; y < y1; y++) for (let x = 0; x < CARD.w; x++) {
      const t = ((y - y0) / (y1 - y0)) * last, i = Math.min(last, Math.floor(t + bayer(x, y) * 0.9));
      this.out.set(x, y, colours[i]!);
    }
  }

  /** Everything under a rolling skyline, with a lit top edge. Returns how high the skyline is at any x. */
  hill(color: number, top: number, swell: number, seed: number, rim = mix(color, 0xffffff, 0.18)): (x: number) => number {
    const at = (x: number): number => Math.round(top + Math.sin(x / 31 + seed * 1.7) * swell + Math.sin(x / 13 + seed * 4.1) * swell * 0.35);
    for (let x = 0; x < CARD.w; x++) for (let y = Math.max(0, at(x)); y < CARD.h; y++) this.out.set(x, y, y < at(x) + 2 ? rim : color);
    return at;
  }

  /** Mottled ground from a skyline to the bottom, darker towards you. */
  ground(ramp: Ramp, top: (x: number) => number, seed: number): void {
    for (let x = 0; x < CARD.w; x++) for (let y = top(x); y < CARD.h; y++) {
      const deep = (y - top(x)) / 60 + noise2(x >> 2, y >> 1, seed) * 0.5 + bayer(x, y) * 0.35;
      this.out.set(x, y, y < top(x) + 2 ? ramp[3] : deep > 1.05 ? ramp[1] : ramp[2]);
    }
    for (let i = 0; i < 70; i++) {
      const x = Math.floor(noise2(i, 1, seed) * CARD.w), y = Math.floor(top(x) + 5 + noise2(i, 2, seed) * 55), c = ramp[i % 3 ? 3 : 1];
      this.out.set(x, y, c); this.out.set(x + 1, y - 1, c); this.out.set(x + 3, y, c);
    }
  }

  /** A flat oval, drawn see-through: a shadow, a puddle's edge, a patch of mist. */
  oval(color: number, x: number, y: number, rx: number, ry: number, alpha: number): void {
    for (let py = Math.floor(y - ry); py <= y + ry; py++) for (let px = Math.floor(x - rx); px <= x + rx; px++) {
      if (((px + 0.5 - x) / rx) ** 2 + ((py + 0.5 - y) / ry) ** 2 <= 1) this.out.set(px, py, color, alpha);
    }
  }
  shadow(x: number, y: number, rx: number): void { this.oval(0x15122a, x, y, rx, Math.max(2, rx * 0.2), 0.34); }

  /** Drifting streaks of mist. */
  mist(color: number, y: number, seed: number, alpha = 0.4): void {
    for (let i = 0; i < 7; i++) this.oval(color, noise2(i, 3, seed) * CARD.w, y + noise2(i, 4, seed) * 12, 26 + noise2(i, 5, seed) * 34, 2 + noise2(i, 6, seed) * 3, alpha);
  }

  /** Night over all that is painted so far, except round the lights. */
  dark(color: number, depth: number, lights: readonly Light[]): void {
    const { data } = this.out;
    for (let y = 0; y < CARD.h; y++) for (let x = 0; x < CARD.w; x++) {
      const near = Math.max(0, ...lights.map((l) => 1 - Math.hypot(x - l.x, (y - l.y) * 1.25) / l.r));
      const lit = Math.min(1, Math.floor(near * 6 + bayer(x, y)) / 4), k = (y * CARD.w + x) * 4;
      const c = mix((data[k]! << 16) | (data[k + 1]! << 8) | data[k + 2]!, color, depth * (1 - lit));
      this.out.set(x, y, c);
    }
  }

  /** Draw something that faces right on its own sheet, with (0, 0) at its feet, then put it down facing either way. `sunk` leaves off whatever is below its feet. */
  put(x: number, y: number, left: boolean, draw: (b: Brush) => void, sunk = false, alpha = 1): void {
    const b = new Brush(CARD.w, 200, CARD.w / 2, 170);
    draw(b); b.stamp(); this.b.stamp();
    if (sunk) b.out.data.fill(0, 170 * CARD.w * 4);
    // Ghosts are only partly there.
    if (alpha < 1) for (let i = 3; i < b.out.data.length; i += 4) b.out.data[i] = b.out.data[i]! * alpha;
    this.out.blit(left ? flipped(b.out) : b.out, Math.round(x) - CARD.w / 2 + (left ? 1 : 0), Math.round(y) - 170);
  }

  /** Water from `y0` to `y1`, between two sides. Paint it over somebody's legs and they are in it. */
  water(deep: number, light: number, y0: number, y1: number = CARD.h, x0 = 0, x1: number = CARD.w): void {
    for (let y = Math.round(y0); y < y1; y++) for (let x = Math.round(x0); x < x1; x++) {
      const n = noise2((x + y * 5) >> 3, y >> 1, 43), t = (y - 70) / 90 + bayer(x, y) * 0.2;
      this.out.set(x, y, n > 0.86 ? mix(deep, light, 0.75) : mix(light, deep, Math.min(1, Math.max(0, 0.35 + Math.round(t * 4) / 5))));
    }
  }
  /** In the water up to `depth` above their feet, with a ripple round them. */
  wade(deep: number, light: number, x: number, y: number, depth: number, half = 20): void {
    this.water(deep, light, y - depth, Math.min(CARD.h, y + 8), Math.max(0, x - half), Math.min(CARD.w, x + half));
    for (let k = -half; k <= half; k++) { const e = Math.round(Math.sqrt(1 - (k / (half + 1)) ** 2) * 3); this.out.set(x + k, y - depth + e, light); if (Math.abs(k) < half - 4) this.out.set(x + k, y - depth + e + 1, 0xffffff, 0.5); }
  }

  rain(seed: number): void {
    for (let i = 0; i < 130; i++) {
      const x = noise2(i, 7, seed) * (CARD.w + 20), y = noise2(i, 8, seed) * CARD.h, long = 4 + (i % 4);
      this.out.line(x, y, x - long * 0.4, y + long, 0xdfe9ff, 0.45);
    }
  }

  /** Small bright things in the air: petals, sparks, confetti. */
  scatter(colours: readonly number[], n: number, seed: number, y0 = 4, y1 = 120): void {
    for (let i = 0; i < n; i++) {
      const x = Math.floor(noise2(i, 9, seed) * CARD.w), y = Math.floor(y0 + noise2(i, 10, seed) * (y1 - y0)), c = colours[i % colours.length]!;
      this.out.set(x, y, c); this.out.set(x + 1, y, c); if (i % 2) this.out.set(x, y + 1, c);
    }
  }
}
