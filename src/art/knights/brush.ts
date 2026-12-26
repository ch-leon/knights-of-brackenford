// src/art/knights/brush.ts — paints one jointed part at a time onto a frame.
//
// Works like the chibi study's tools (src/labs/art/chibi/ink.ts): hard pixels, five-tone ramps
// and a dark edge. The difference is that parts move. Each is drawn on a scratch layer through
// a rotation, then stamped onto the frame inside its own one-pixel outline, so an arm stays
// readable over a tabard in every pose. The light is always top-left on screen, however a
// part is turned.
import type { PixelBuffer } from '../pixel';
import { PaintBuffer } from '../../labs/art/chibi/paint';
import { ink, type Ramp } from '../../labs/art/chibi/ink';

export type Vec = readonly [x: number, y: number];
/** 0 deep, 1 shadow, 2 base, 3 light, 4 glint. */
export type Tone = 0 | 1 | 2 | 3 | 4;
/** Chooses a tone from local coordinates. */
export type ToneAt = (x: number, y: number) => Tone;
/** Chooses a whole ramp from local coordinates, for cloth in two colours. */
export type RampAt = (x: number, y: number) => Ramp;

const LIGHT = [-0.5, -0.68, 0.54] as const;
const tone = (d: number): Tone => (d > 0.93 ? 4 : d > 0.64 ? 3 : d > 0.12 ? 2 : d > -0.38 ? 1 : 0);
const RAD = Math.PI / 180;

export class Brush {
  /** The finished frame. */
  readonly out: PaintBuffer;
  private readonly layer: PaintBuffer;
  // Current transform: rotate by `angle`, then move to (x, y).
  private cos = 1; private sin = 0; private tx: number; private ty: number;
  // The part of the scratch layer that has been touched.
  private x0 = Infinity; private y0 = Infinity; private x1 = -1; private y1 = -1;

  /** (ox, oy) is where local (0, 0) lands in the frame: the ground under the figure. */
  constructor(w: number, h: number, ox: number, oy: number) {
    this.out = new PaintBuffer(w, h);
    this.layer = new PaintBuffer(w, h);
    this.tx = ox; this.ty = oy;
  }

  /** Draw inside a moved and turned frame. Angles are degrees, clockwise on screen. */
  at(x: number, y: number, angle: number, draw: () => void): void {
    const { cos, sin, tx, ty } = this;
    const a = angle * RAD, c = Math.cos(a), s = Math.sin(a);
    this.tx = tx + x * cos - y * sin; this.ty = ty + x * sin + y * cos;
    this.cos = cos * c - sin * s; this.sin = sin * c + cos * s;
    draw();
    this.cos = cos; this.sin = sin; this.tx = tx; this.ty = ty;
  }

  /** A local point on the frame. */
  p(x: number, y: number): Vec {
    return [this.tx + x * this.cos - y * this.sin, this.ty + x * this.sin + y * this.cos];
  }

  private local(px: number, py: number): Vec {
    const x = px - this.tx, y = py - this.ty;
    return [x * this.cos + y * this.sin, y * this.cos - x * this.sin];
  }

  private put(x: number, y: number, color: number): void {
    const { layer } = this;
    if (x < 0 || y < 0 || x >= layer.w || y >= layer.h) return;
    if (x < this.x0) this.x0 = x;
    if (y < this.y0) this.y0 = y;
    if (x > this.x1) this.x1 = x;
    if (y > this.y1) this.y1 = y;
    layer.set(x, y, color);
  }

  /** One pixel. */
  dot(color: number, x: number, y: number): void {
    const [a, b] = this.p(x, y);
    this.put(Math.floor(a), Math.floor(b), color);
  }

  /** A one-pixel polyline through local points. */
  line(color: number, ...v: number[]): void {
    for (let i = 0; i + 3 < v.length; i += 2) {
      const [ax, ay] = this.p(v[i], v[i + 1]), [bx, by] = this.p(v[i + 2], v[i + 3]);
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
      for (let k = 0; k <= n; k++) this.put(Math.floor(ax + (bx - ax) * k / n), Math.floor(ay + (by - ay) * k / n), color);
    }
  }

  /** A flat-shaded polygon, as x, y pairs. */
  poly(ramp: Ramp | RampAt, t: Tone | ToneAt, ...v: number[]): void {
    const pts: Vec[] = [];
    for (let i = 0; i < v.length; i += 2) pts.push(this.p(v[i], v[i + 1]));
    const top = Math.floor(Math.min(...pts.map((q) => q[1]))), bottom = Math.ceil(Math.max(...pts.map((q) => q[1])));
    for (let y = top; y <= bottom; y++) {
      const cy = y + 0.5, xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= cy) !== (b[1] <= cy)) xs.push(a[0] + ((cy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        for (let x = Math.ceil(xs[i] - 0.5); x <= Math.floor(xs[i + 1] - 0.5); x++) {
          const at = this.local(x + 0.5, cy);
          this.put(x, y, (typeof ramp === 'function' ? ramp(...at) : ramp)[typeof t === 'number' ? t : t(...at)]);
        }
      }
    }
  }

  /** A rounded solid. `angle` turns it inside the current frame; `lift` makes it lighter or darker. */
  ball(ramp: Ramp | RampAt, x: number, y: number, rx: number, ry = rx, angle = 0, lift = 0): void {
    const [cx, cy] = this.p(x, y);
    const a = angle * RAD, c = this.cos * Math.cos(a) - this.sin * Math.sin(a), s = this.sin * Math.cos(a) + this.cos * Math.sin(a);
    const r = Math.max(rx, ry) + 1;
    for (let py = Math.floor(cy - r); py <= cy + r; py++) {
      for (let px = Math.floor(cx - r); px <= cx + r; px++) {
        const dx = px + 0.5 - cx, dy = py + 0.5 - cy;
        const u = (dx * c + dy * s) / rx, v = (dy * c - dx * s) / ry, q = u * u + v * v;
        if (q > 1) continue;
        // Back to screen space for the light.
        const nx = u * c - v * s, ny = u * s + v * c, nz = Math.sqrt(1 - q);
        this.put(px, py, (typeof ramp === 'function' ? ramp(...this.local(px + 0.5, py + 0.5)) : ramp)[tone(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2] + lift)]);
      }
    }
  }

  /** A tapered, rounded limb from a to b. */
  limb(ramp: Ramp, a: Vec, b: Vec, ra: number, rb = ra, lift = 0): void {
    const [ax, ay] = this.p(...a), [bx, by] = this.p(...b);
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1;
    const r = Math.max(ra, rb) + 1;
    for (let py = Math.floor(Math.min(ay, by) - r); py <= Math.max(ay, by) + r; py++) {
      for (let px = Math.floor(Math.min(ax, bx) - r); px <= Math.max(ax, bx) + r; px++) {
        const x = px + 0.5 - ax, y = py + 0.5 - ay;
        const t = Math.max(0, Math.min(1, (x * dx + y * dy) / len2));
        const ex = x - dx * t, ey = y - dy * t, rad = ra + (rb - ra) * t;
        const q = (ex * ex + ey * ey) / (rad * rad);
        if (q > 1) continue;
        const nz = Math.sqrt(1 - q);
        this.put(px, py, ramp[tone((ex / rad) * LIGHT[0] + (ey / rad) * LIGHT[1] + nz * LIGHT[2] + lift)]);
      }
    }
  }

  /** Authored pixels, upright whatever the frame's angle, centred on a local point. */
  grid(rows: readonly string[], palette: Readonly<Record<string, number>>, x: number, y: number): void {
    const [cx, cy] = this.p(x, y);
    const left = Math.round(cx - rows[0].length / 2), top = Math.round(cy - rows.length / 2);
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = palette[row[i]];
        if (c !== undefined) this.put(left + i, top + j, c);
      }
    });
  }

  /** Commit what has been drawn since the last stamp, inside a dark edge (or bare, for effects). */
  stamp(edge: number | null = ink): void {
    if (this.x1 < 0) return;
    const { layer, out } = this;
    const { w, h, data } = layer;
    const x0 = Math.max(0, this.x0 - 1), y0 = Math.max(0, this.y0 - 1);
    const x1 = Math.min(w - 1, this.x1 + 1), y1 = Math.min(h - 1, this.y1 + 1);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const k = (y * w + x) * 4;
        if (data[k + 3]) {
          out.set(x, y, (data[k] << 16) | (data[k + 1] << 8) | data[k + 2]);
        } else if (edge !== null && (
          (x > 0 && data[k - 1]) || (x + 1 < w && data[k + 7]) || (y > 0 && data[k - w * 4 + 3]) || (y + 1 < h && data[k + w * 4 + 3])
        )) out.set(x, y, edge);
      }
    }
    for (let y = y0; y <= y1; y++) data.fill(0, (y * w + x0) * 4, (y * w + x1 + 1) * 4);
    this.x0 = this.y0 = Infinity; this.x1 = this.y1 = -1;
  }

  /** Place the portrait's transparent head on the moving neck. Sample backwards
   * from each destination pixel so a nod or a fall cannot tear gaps in the face.
   * Weight by coverage before snapping the outside edge to a solid sprite pixel. */
  picture(src: PixelBuffer, originX: number, originY: number, scale: number): void {
    this.stamp();
    const { tx, ty, cos, sin, out } = this;
    const { w, h, data } = src;
    const c = cos / scale, s = sin / scale;
    const [cx, cy] = this.p((w / 2 - originX) * scale, (h / 2 - originY) * scale);
    const rx = (Math.abs(cos) * w + Math.abs(sin) * h) * scale / 2;
    const ry = (Math.abs(sin) * w + Math.abs(cos) * h) * scale / 2;
    const left = Math.max(0, Math.floor(cx - rx)), right = Math.min(out.w, Math.ceil(cx + rx));
    const top = Math.max(0, Math.floor(cy - ry)), bottom = Math.min(out.h, Math.ceil(cy + ry));
    for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) {
      const dx = x + 0.5 - tx, dy = y + 0.5 - ty;
      const u = dx * c + dy * s + originX - 0.5, v = dy * c - dx * s + originY - 0.5;
      const i = Math.floor(u), j = Math.floor(v);
      if (i < -1 || i >= w || j < -1 || j >= h) continue;
      const fx = u - i, fy = v - j;
      let a = 0, r = 0, g = 0, b = 0;
      for (let yy = j; yy <= j + 1; yy++) for (let xx = i; xx <= i + 1; xx++) {
        if (xx < 0 || xx >= w || yy < 0 || yy >= h) continue;
        const k = (yy * w + xx) * 4;
        const weight = data[k + 3] * (xx === i ? 1 - fx : fx) * (yy === j ? 1 - fy : fy);
        a += weight; r += weight * data[k]; g += weight * data[k + 1]; b += weight * data[k + 2];
      }
      if (a >= 127.5) out.set(x, y, (Math.round(r / a) << 16) | (Math.round(g / a) << 8) | Math.round(b / a));
    }
  }

  /** Put another finished picture behind or in front, pixel for pixel. */
  blit(src: PixelBuffer, x: number, y: number): void {
    this.stamp();
    this.out.blit(src, x, y);
  }
}

/** Two-bone joint: where the elbow or knee sits between `a` and `b`. `side` picks which way it bends. */
export function joint(a: Vec, b: Vec, upper: number, lower: number, side: 1 | -1): Vec {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const d = Math.max(0.01, Math.min(upper + lower - 0.01, Math.hypot(dx, dy)));
  const along = (upper * upper - lower * lower + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, upper * upper - along * along)) * side;
  const ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1);
  return [a[0] + ux * along - uy * off, a[1] + uy * along + ux * off];
}
