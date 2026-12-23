// src/art/knights/village/parts.ts — medieval building parts on top of the inherited iso painter.
//
// Geometry, light and outlines come from src/art/grounds (iso3d.ts and parts.ts), untouched, so
// the village sits on the same 64×32 grid as the club grounds. This file only adds what a
// clubhouse never needed: masonry, thatch, timber frames, battlements and flags.
import { TILE_H, TILE_W } from '../../../config';
import { mix, noise2, PixelBuffer, shade, type Palette } from '../../pixel';
import { IsoPainter, pmod, tintPoly, UNIT, type PlaneShade } from '../../grounds/iso3d';
import * as plain from '../../grounds/parts';
import { roofTiles, walls, type Block } from '../../grounds/parts';
import { DIRT, OUTLINE } from '../../grounds/palette';
import { grassBase, paverShade, seam, SEAM_T } from '../../grounds/tiles';
import { PaintBuffer } from '../../../labs/art/chibi/paint';
import type { Livery } from '../palette';
import { dressRoof, groundTone, litterAt, LOOKS, snowTone, type Look, type Season } from './seasons';

export { walls, type Block };

/** An iso painter that knows the time of year, so roofs and tops can dress themselves. */
export class LotPainter extends IsoPainter {
  constructor(buf: PixelBuffer, ox: number, oy: number, readonly look: Look) { super(buf, ox, oy); }
}
type Roof = (l: LotPainter, b: Block, rise: number, c: number, wall: number, skin?: typeof roofTiles, o?: number) => void;
export const gableU: Roof = (l, b, rise, c, wall, skin = roofTiles, o) => plain.gableU(l, b, rise, c, wall, dressRoof(l.look, skin, c, b.h), o);
export const gableV: Roof = (l, b, rise, c, wall, skin = roofTiles, o) => plain.gableV(l, b, rise, c, wall, dressRoof(l.look, skin, c, b.h), o);
export const hipRoof = (l: LotPainter, b: Block, rise: number, c: number, skin = roofTiles, o?: number): void => plain.hipRoof(l, b, rise, c, dressRoof(l.look, skin, c, b.h), o);

export const MEDIEVAL = {
  stone: 0xc0b8a6, stoneDark: 0x968d7e, mortar: 0x8a8173, plaster: 0xeadfc4, timber: 0x5e3d29, plank: 0x9a6a42,
  thatch: 0xd3a94f, slate: 0x62708f, clay: 0xc25a3d, sand: 0xdfc78f, sandDark: 0xc4a76c, straw: 0xe7c35c, iron: 0x4a4d60, glass: 0xffd873,
} as const;

/** Headroom above the lot before it is cropped. The keep's flagpoles need most of it. */
const MAX_LIFT = 160;

/** Moving extras the renderer draws over the still art, in texture pixels. */
export interface Moving { kind: 'flag' | 'smoke' | 'sails'; x: number; y: number }

export interface LotArt {
  buf: PixelBuffer;
  /** The texture pixel of the footprint's top vertex: put it on gridToScreen(gx, gy). */
  x: number;
  y: number;
  moving: Moving[];
}

/** One building plot being painted. */
export class Lot {
  readonly iso: LotPainter;
  readonly look: Look;
  readonly U: number;
  readonly V: number;
  private readonly buf: PixelBuffer;
  private readonly scratch: PaintBuffer;
  private readonly moving: Moving[] = [];

  constructor(readonly w: number, readonly h: number, readonly c: Livery, season: Season = 'summer') {
    this.look = LOOKS[season];
    this.buf = new PixelBuffer((w + h) * (TILE_W / 2), MAX_LIFT + (w + h) * (TILE_H / 2));
    this.scratch = new PaintBuffer(this.buf.w, this.buf.h);
    this.iso = new LotPainter(this.buf, h * UNIT, MAX_LIFT, this.look);
    this.U = w * UNIT; this.V = h * UNIT;
  }

  /** Paint on a fresh layer, outline it, put it on the lot. */
  layer(paint: (l: LotPainter) => void): void {
    const l = this.scratch, from = l.data, to = this.buf.data;
    paint(new LotPainter(l, this.iso.ox, this.iso.oy, this.look));
    l.outline(OUTLINE);
    // grounds/iso3d.ts stamp(), without a lookup per pixel: a keep is some thirty layers.
    for (let i = 3; i < from.length; i += 4) {
      if (!from[i]) continue;
      to[i - 3] = from[i - 3]; to[i - 2] = from[i - 2]; to[i - 1] = from[i - 1]; to[i] = 255;
    }
    from.fill(0);
  }

  lawn(): void {
    this.iso.top(0, 0, this.U, this.V, 0, 0, (u, v, x, y) => litterAt(this.look, x, y, this.look.lawnLitter, 145) ?? this.turf(u, v, x, y));
    seam(this.buf, this.look.grass.seam, SEAM_T);
  }
  private turf(u: number, v: number, x: number, y: number): number { return groundTone(this.look, grassBase(u, v, x, y)); }

  /** Cobbles, from corner to corner of the box. */
  paved(u0: number, v0: number, u1: number, v1: number): void {
    this.iso.top(u0, v0, u1, v1, 0, 0, (_u, _v, x, y) => groundTone(this.look, paverShade(this.iso, x, y)));
  }

  /** Trodden ground with a ragged edge, inside the lawn. */
  yard(u0: number, v0: number, u1: number, v1: number, c: number = DIRT.light, dark: number = DIRT.mid): void {
    // Boots keep the middle clear, but snow drifts in from the sides.
    const drift = this.look.snow ? 6 : 3;
    c = groundTone(this.look, c); dark = groundTone(this.look, dark);
    this.iso.top(u0, v0, u1, v1, 0, c, (u, v, x, y) => {
      const edge = Math.min(u - u0, v - v0, u1 - u, v1 - v);
      if (edge < 1 + noise2(Math.floor(u / 3), Math.floor(v / 3), 71) * drift) return this.turf(u, v, x, y);
      const n = noise2(x, y, 72);
      if (this.look.snow && n > 0.35 && noise2(Math.floor(u / 4), Math.floor(v / 4), 73) < 0.14) return this.look.grass.mid;
      return n < 0.1 ? dark : n > 0.95 ? mix(c, 0xffffff, 0.35) : c;
    });
  }

  /** Shadow thrown away from the light, to the lower right. */
  shadow(b: Block, len = Math.min(26, b.h * 0.5)): void {
    const { iso } = this;
    tintPoly(this.buf, [iso.p(b.u1, b.v0), iso.p(b.u1 + len, b.v0 - len * 0.3), iso.p(b.u1 + len, b.v1 - len * 0.3), iso.p(b.u1, b.v1)], 0x1d2b1a, 0.32);
  }

  mark(kind: Moving['kind'], u: number, v: number, z: number): void {
    const { x, y } = this.iso.p(u, v, z);
    this.moving.push({ kind, x: Math.round(x), y: Math.round(y) });
  }

  /** Crop the empty headroom. */
  finish(): LotArt {
    const { buf } = this;
    let top = 0;
    while (top < MAX_LIFT && !buf.data.subarray(top * buf.w * 4, (top + 1) * buf.w * 4).some((v) => v > 0)) top++;
    const out = new PixelBuffer(buf.w, buf.h - top);
    out.data.set(buf.data.subarray(top * buf.w * 4));
    return { buf: out, x: this.h * UNIT, y: MAX_LIFT - top, moving: this.moving.map((m) => ({ ...m, y: m.y - top })) };
  }
}

// ── Surfaces ────────────────────────────────────────────────────────────────

/** Coursed stone: 5px courses of uneven blocks. */
export function masonry(c: number): PlaneShade {
  return (a, z) => {
    const row = Math.floor(z / 5), off = noise2(row, 3, 81) * 9;
    if (pmod(z, 5) < 1 || pmod(a + off, 9) < 1) return shade(c, 0.82);
    const n = noise2(Math.floor((a + off) / 9), row, 82);
    return n < 0.22 ? shade(c, 0.91) : n > 0.86 ? shade(c, 1.07) : c;
  };
}

/** Upright planks. */
export function planks(c: number): PlaneShade {
  return (a, z) => (pmod(a, 5) < 1 ? shade(c, 0.74) : noise2(Math.floor(a / 5), Math.floor(z / 7), 83) < 0.25 ? shade(c, 0.92) : c);
}

export function daub(c: number): PlaneShade {
  return (_a, _z, x, y) => (noise2(x, y, 84) < 0.06 ? shade(c, 0.93) : c);
}

/** Straw thatch: streaks down the slope, a trimmed fringe every few courses. */
export function thatch(c: number): (u: number, v: number, z: number, along: number) => number {
  return (_u, _v, z, along) => {
    if (pmod(z, 8) < 1) return shade(c, 0.8);
    const n = noise2(Math.floor(along * 1.4), Math.floor(z / 4), 85);
    return n < 0.25 ? shade(c, 0.88) : n > 0.82 ? shade(c, 1.1) : c;
  };
}
export { roofTiles };

// ── Structure ───────────────────────────────────────────────────────────────

/** Exposed beams over plaster on the two visible walls. */
export function timbers(l: IsoPainter, b: Block, c: number = MEDIEVAL.timber): void {
  const dark = shade(c, 0.8), mid = Math.round(b.h * 0.5);
  const post = (n: number, from: number, to: number): number[] => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
  const us = post(Math.max(2, Math.round((b.u1 - b.u0) / 13)), b.u0, b.u1 - 2), vs = post(Math.max(2, Math.round((b.v1 - b.v0) / 13)), b.v0, b.v1 - 2);
  for (const u of us) l.wallV(b.v1, u, u + 2, 0, b.h, c);
  for (const v of vs) l.wallU(b.u1, v, v + 2, 0, b.h, dark);
  for (const z of [0, mid, b.h - 2]) { l.wallV(b.v1, b.u0, b.u1, z, z + 2, c); l.wallU(b.u1, b.v0, b.v1, z, z + 2, dark); }
  l.line([us[0] + 2, b.v1, mid + 2], [us[1], b.v1, b.h - 3], c); l.line([b.u1, vs[0] + 2, mid + 2], [b.u1, vs[1], b.h - 3], dark);
}

/** A leaded window with lamplight in it. */
export function lampV(l: IsoPainter, v: number, u: number, z: number, w = 6, h = 8): void {
  l.wallV(v, u, u + w, z, z + h, MEDIEVAL.timber);
  l.wallV(v, u + 1, u + w - 1, z + 1, z + h - 1, MEDIEVAL.glass, (a, k) => (pmod(a - u, 3) < 0.7 || pmod(k - z, 4) < 0.7 ? shade(MEDIEVAL.glass, 0.66) : MEDIEVAL.glass));
}
export function lampU(l: IsoPainter, u: number, v: number, z: number, w = 6, h = 8): void {
  const g = shade(MEDIEVAL.glass, 0.84);
  l.wallU(u, v, v + w, z, z + h, shade(MEDIEVAL.timber, 0.8));
  l.wallU(u, v + 1, v + w - 1, z + 1, z + h - 1, g, (a, k) => (pmod(a - v, 3) < 0.7 || pmod(k - z, 4) < 0.7 ? shade(g, 0.66) : g));
}
/** Arrow slit. */
export function slit(l: IsoPainter, b: Block, z: number): void {
  const u = (b.u0 + b.u1) / 2, v = (b.v0 + b.v1) / 2;
  l.wallV(b.v1, u - 1, u + 1, z, z + 7, 0x2b2533); l.wallU(b.u1, v - 1, v + 1, z, z + 7, 0x221d2a);
}

/** Round-headed plank door with iron straps, on the lit wall. */
export function archV(l: IsoPainter, v: number, u: number, w: number, h: number, c: number = MEDIEVAL.plank, frame: number = MEDIEVAL.stoneDark): void {
  l.wallV(v, u - 2, u + w + 2, 0, h + 1, frame); l.wallV(v, u, u + w, h, h + 3, frame);
  l.wallV(v, u, u + w, 0, h - 1, c, planks(c)); l.wallV(v, u + 1, u + w - 1, h - 1, h + 1, c);
  for (const z of [4, h - 5]) l.wallV(v, u, u + w, z, z + 1, MEDIEVAL.iron);
  l.dot(u + w - 2, v, h / 2, 0xf4cf62);
}

/** Merlons round the top of a flat-roofed block, back ones first. */
export function battlements(l: LotPainter, b: Block, c: number, step = 8): void {
  const floor = l.look.snow ? snowTone(1) : shade(c, 0.86), grit = l.look.snow ? shade(floor, 0.91) : shade(c, 0.78), k = { top: l.look.snow ? snowTone() : mix(c, 0xffffff, 0.3), left: c, right: shade(c, 0.74) }, t = 3;
  l.top(b.u0, b.v0, b.u1, b.v1, b.h, floor, (_u, _v, x, y) => (noise2(x, y, 86) < 0.1 ? grit : floor));
  const run = (from: number, to: number): number[] => {
    const n = Math.max(2, Math.round((to - from) / step)), out: number[] = [];
    for (let i = 0; i < n; i++) out.push(from + ((to - from - 4) * i) / (n - 1));
    return out;
  };
  for (const u of run(b.u0, b.u1)) l.box(u, b.v0, u + 4, b.v0 + t, b.h, b.h + 5, k);
  for (const v of run(b.v0, b.v1)) l.box(b.u0, v, b.u0 + t, v + 4, b.h, b.h + 5, k);
  for (const v of run(b.v0, b.v1)) l.box(b.u1 - t, v, b.u1, v + 4, b.h, b.h + 5, k);
  for (const u of run(b.u0, b.u1)) l.box(u, b.v1 - t, u + 4, b.v1, b.h, b.h + 5, k);
}

export function chimney(lot: Lot, u: number, v: number, z0: number, z1: number, c: number = MEDIEVAL.stoneDark): void {
  lot.layer((l) => {
    l.box(u, v, u + 6, v + 6, z0, z1, { top: shade(c, 0.6), left: c, right: shade(c, 0.76) }, { left: masonry(c), right: masonry(shade(c, 0.76)) });
    l.box(u - 1, v - 1, u + 7, v + 7, z1, z1 + 2, { top: 0x3a3038, left: shade(c, 1.1), right: shade(c, 0.85) });
  });
  lot.mark('smoke', u + 3, v + 3, z1 + 2);
}

/** A pole with its flag left to the renderer, so it can fly. */
export function flagpole(lot: Lot, u: number, v: number, z0: number, z1: number): void {
  lot.layer((l) => { l.line([u, v, z0], [u, v, z1], MEDIEVAL.plank); l.dot(u, v, z1 + 1, 0xf4cf62); });
  lot.mark('flag', u, v, z1);
}

/** Bottom-centre a small authored sprite on a ground point. */
export function prop(l: IsoPainter, rows: readonly string[], pal: Palette, u: number, v: number, z = 0): void {
  const p = l.p(u, v, z), w = Math.max(...rows.map((r) => r.length));
  l.buf.sprite(rows, pal, Math.round(p.x) - Math.floor(w / 2), Math.round(p.y) - rows.length + 1);
}

/** Post-and-rail fence along ground points. */
export function fence(l: IsoPainter, pts: readonly (readonly [number, number])[], c: number = MEDIEVAL.plank, z = 7): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 10));
    for (const k of [z - 1, z - 4]) l.line([a[0], a[1], k], [b[0], b[1], k], k === z - 1 ? mix(c, 0xffffff, 0.25) : c);
    for (let j = 0; j <= n; j++) {
      const u = a[0] + ((b[0] - a[0]) * j) / n, v = a[1] + ((b[1] - a[1]) * j) / n;
      l.line([u, v, 0], [u, v, z], shade(c, 0.8));
    }
  }
}

const BARREL = ['.wwww.', 'wLwwdw', 'iiiiii', 'wLwwdw', 'wLwwdw', 'iiiiii', '.wddd.'];
const HAY = ['...hh....', '.hhHhhh..', 'hhHhhshh.', 'hHhhshhss', 'hhhshhsss', '.ssssss..'];
const CRATE = ['wwwwwww', 'wLwwwdw', 'wwLwdww', 'wwwdwww', 'wwdwLww', 'wwwwwww'];
const WEAPON_RACK = ['s..s..s', 's..s..s', 's..s..s', 's..s..s', 'g..g..g', 'wwwwwww', 'w.....w', 'w.....w'];
export const PROPS = {
  barrel: { rows: BARREL, pal: { w: 0x9a6a42, L: 0xc28f5c, d: 0x6b4529, i: 0x4a4d60 } },
  hay: { rows: HAY, pal: { h: 0xe2b94f, H: 0xf8e08c, s: 0xb58631 } },
  crate: { rows: CRATE, pal: { w: 0xa8764a, L: 0xcf9c68, d: 0x744b2d } },
  rack: { rows: WEAPON_RACK, pal: { s: 0xd9dfea, g: 0xe3aa35, w: 0x7d4e35 } },
} as const;
export function place(lot: Lot, kind: keyof typeof PROPS, u: number, v: number): void {
  lot.layer((l) => prop(l, PROPS[kind].rows, PROPS[kind].pal, u, v));
}
