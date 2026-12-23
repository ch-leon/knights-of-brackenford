// src/art/knights/people/easel.ts — the painter behind drawn portraits.
//
// The eight named knights' portraits are pictures cut from the chibi sheet and shrunk to 72 × 72,
// so they have soft inner edges and finer shading than a sprite. The easel gets the same finish
// the same way: paint at three times the size with half-tone steps between the five ramp tones,
// then average it down. Coordinates are always in finished 72 × 72 pixels.
import { mix, PixelBuffer } from '../../pixel';
import type { Vec } from '../brush';
import type { Ramp } from '../palette';

export const PORTRAIT_SIZE = 72;
const K = 3, W = PORTRAIT_SIZE * K;
/** The sheet outlines faces in a warm near-black rather than the sprites' violet one. */
export const EDGE = 0x2b1a1e;

/** A shade between 0 (deep) and 4 (glint), or a function of position that gives one. */
export type Shade = number | ((x: number, y: number) => number);
const LIGHT = [-0.46, -0.62, 0.64] as const;

function toneOf(ramp: Ramp, t: number): number {
  const s = Math.round(Math.max(0, Math.min(4, t)) * 3) / 3, i = Math.min(3, Math.floor(s));
  return s === i ? ramp[i]! : mix(ramp[i]!, ramp[i + 1]!, s - i);
}
const round = (nx: number, ny: number, nz: number): number => 1.05 + (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) * 2.15;

export class Easel {
  private readonly out = new Int32Array(W * W).fill(-1);
  private readonly layer = new Int32Array(W * W).fill(-1);
  private x0 = W; private y0 = W; private x1 = -1; private y1 = -1;

  private put(x: number, y: number, color: number): void {
    if (x < 0 || y < 0 || x >= W || y >= W) return;
    if (x < this.x0) this.x0 = x;
    if (y < this.y0) this.y0 = y;
    if (x > this.x1) this.x1 = x;
    if (y > this.y1) this.y1 = y;
    this.layer[y * W + x] = color;
  }

  /** A closed outline through these points: straight-sided, or rounded into a smooth curve. */
  shape(ramp: Ramp, shade: Shade, v: readonly number[], smooth = true): void {
    const pts = outline(v, smooth);
    const top = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[1])) * K)), foot = Math.min(W - 1, Math.ceil(Math.max(...pts.map((p) => p[1])) * K));
    for (let y = top; y <= foot; y++) {
      const cy = (y + 0.5) / K, xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i]!, b = pts[(i + 1) % pts.length]!;
        if ((a[1] <= cy) !== (b[1] <= cy)) xs.push(a[0] + ((cy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        for (let x = Math.ceil(xs[i]! * K - 0.5); x <= xs[i + 1]! * K - 0.5; x++) this.put(x, y, toneOf(ramp, typeof shade === 'number' ? shade : shade((x + 0.5) / K, cy)));
      }
    }
  }

  /** A rounded solid, lit from the top left. */
  ball(ramp: Ramp, x: number, y: number, rx: number, ry = rx, lift = 0): void {
    for (let py = Math.floor((y - ry) * K); py <= (y + ry) * K; py++) {
      for (let px = Math.floor((x - rx) * K); px <= (x + rx) * K; px++) {
        const u = ((px + 0.5) / K - x) / rx, w = ((py + 0.5) / K - y) / ry, q = u * u + w * w;
        if (q <= 1) this.put(px, py, toneOf(ramp, round(u, w, Math.sqrt(1 - q)) + lift));
      }
    }
  }

  /** A tapered, rounded limb. */
  limb(ramp: Ramp, a: Vec, b: Vec, ra: number, rb = ra, lift = 0): void {
    const dx = b[0] - a[0], dy = b[1] - a[1], len2 = dx * dx + dy * dy || 1, r = Math.max(ra, rb);
    for (let py = Math.floor((Math.min(a[1], b[1]) - r) * K); py <= (Math.max(a[1], b[1]) + r) * K; py++) {
      for (let px = Math.floor((Math.min(a[0], b[0]) - r) * K); px <= (Math.max(a[0], b[0]) + r) * K; px++) {
        const x = (px + 0.5) / K - a[0], y = (py + 0.5) / K - a[1], t = Math.max(0, Math.min(1, (x * dx + y * dy) / len2));
        const rad = ra + (rb - ra) * t, u = (x - dx * t) / rad, w = (y - dy * t) / rad, q = u * u + w * w;
        if (q <= 1) this.put(px, py, toneOf(ramp, round(u, w, Math.sqrt(1 - q)) + lift));
      }
    }
  }

  /** A flat stroke through points. */
  stroke(color: number, width: number, ...v: number[]): void {
    const flat: Ramp = [color, color, color, color, color];
    for (let i = 0; i + 3 < v.length; i += 2) this.limb(flat, [v[i]!, v[i + 1]!], [v[i + 2]!, v[i + 3]!], width / 2);
  }
  /** A flat ellipse. */
  dot(color: number, x: number, y: number, rx: number, ry = rx): void { this.ball([color, color, color, color, color], x, y, rx, ry); }

  /** Commit what has been painted since the last stamp, inside an outline (or bare). */
  stamp(edge: number | null = EDGE, width = 1): void {
    if (this.x1 < 0) return;
    const { layer, out } = this, r = edge === null ? 0 : Math.round(width * K), r2 = (r + 0.3) ** 2;
    const x0 = this.x0, x1 = this.x1, y0 = this.y0, y1 = this.y1;
    if (edge !== null) {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * W + x;
        // Only the rim can spread, so skip the inside.
        if (layer[i]! < 0 || (x > 0 && x < W - 1 && y > 0 && y < W - 1 && layer[i - 1]! >= 0 && layer[i + 1]! >= 0 && layer[i - W]! >= 0 && layer[i + W]! >= 0)) continue;
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          const u = x + dx, w = y + dy;
          if (dx * dx + dy * dy <= r2 && u >= 0 && w >= 0 && u < W && w < W) out[w * W + u] = edge;
        }
      }
    }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * W + x;
      if (layer[i]! >= 0) out[i] = layer[i]!;
      layer[i] = -1;
    }
    this.x0 = this.y0 = W; this.x1 = this.y1 = -1;
  }

  /** Blend what has been painted since the last stamp over the picture so far: shadows, blushes, sheen. */
  glaze(alpha: number): void {
    if (this.x1 < 0) return;
    for (let y = this.y0; y <= this.y1; y++) for (let x = this.x0; x <= this.x1; x++) {
      const i = y * W + x;
      if (this.layer[i]! >= 0 && this.out[i]! >= 0) this.out[i] = mix(this.out[i]!, this.layer[i]!, alpha);
      this.layer[i] = -1;
    }
    this.x0 = this.y0 = W; this.x1 = this.y1 = -1;
  }

  /** The finished picture, averaged down. Every pixel is opaque, because portraits have a background, unless it is to be laid `over` another. */
  finish(over = false): PixelBuffer {
    const buf = new PixelBuffer(PORTRAIT_SIZE, PORTRAIT_SIZE), { out } = this;
    for (let y = 0; y < PORTRAIT_SIZE; y++) for (let x = 0; x < PORTRAIT_SIZE; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) {
        const at = out[(y * K + j) * W + x * K + i]!, c = Math.max(0, at);
        if (over && at < 0) continue;
        n++;
        r += c >> 16; g += (c >> 8) & 255; b += c & 255;
      }
      if (!n) continue;
      const k = (y * PORTRAIT_SIZE + x) * 4;
      buf.data[k] = Math.round(r / n); buf.data[k + 1] = Math.round(g / n); buf.data[k + 2] = Math.round(b / n); buf.data[k + 3] = Math.round((255 * n) / (K * K));
    }
    return buf;
  }
}

/** Points as pairs, or a closed Catmull-Rom curve through them. */
function outline(v: readonly number[], smooth: boolean): Vec[] {
  const pts: Vec[] = [];
  for (let i = 0; i < v.length; i += 2) pts.push([v[i]!, v[i + 1]!]);
  if (!smooth) return pts;
  const out: Vec[] = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n]!, p1 = pts[i]!, p2 = pts[(i + 1) % n]!, p3 = pts[(i + 2) % n]!;
    for (let s = 0; s < 6; s++) {
      const t = s / 6, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number): number => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}
