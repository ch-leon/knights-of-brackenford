// src/art/knights/village/decor.ts — trees, tents, lamps and the parts that move.
import { fromGrid, noise2, PixelBuffer } from '../../pixel';
import { OUTLINE } from '../../grounds/palette';
import { Brush } from '../brush';
import { drawBanner, drawPennon } from '../gear';
import { CREAM, GOLD, LEATHER, WOOD, type Livery, type Ramp } from '../palette';
import type { Emblem } from '../roster';
import { frost, type Season } from './seasons';

/** A picture and the pixel in it that stands on the ground (or hangs from its anchor). */
export interface Decal { buf: PixelBuffer; x: number; y: number }

const SUMMER_OAK: Ramp = [0x1f5230, 0x2f7238, 0x48953f, 0x72b94d, 0xa9dc6c];
const PINE: Ramp = [0x17443a, 0x23604a, 0x33805a, 0x55a570, 0x8fd096];
const ROCK: Ramp = [0x5a5564, 0x827c86, 0xaaa4a4, 0xcdc7bf, 0xeeeade];

const BLOSSOM: readonly Ramp[] = [[0x8f4468, 0xcb7296, 0xeb9dba, 0xfac6d6, 0xffeaf0], [0x9a7486, 0xd0a9b8, 0xf0d3dc, 0xfdebf0, 0xffffff], [0x2b6636, 0x3f8a40, 0x5fae4a, 0x8bd062, 0xc0ee8c]];
const AUTUMN: readonly Ramp[] = [[0x6e2a1f, 0xa84425, 0xd9642b, 0xf08f42, 0xffc27a], [0x7a4a18, 0xb57a22, 0xe0a532, 0xf6cb58, 0xffeb9c], [0x5e1f28, 0x8f2f2f, 0xbd4634, 0xdd6b48, 0xf5a077]];
/** Colours an oak has at that time of year. In the snow it has none. */
const leaves = (season: Season, variant: number): Ramp => (season === 'blossom' ? BLOSSOM[variant % 3] : season === 'harvest' ? AUTUMN[variant % 3] : SUMMER_OAK);

export const DECOR = ['oak', 'pine', 'bush', 'rock', 'tent', 'tentCream', 'well', 'lamp', 'cart', 'signpost', 'stake', 'railX', 'railY', 'stump', 'logs'] as const;
export type DecorId = (typeof DECOR)[number];

function tent(b: Brush, main: Ramp, c: Livery): void {
  // A round pavilion: striped wall, striped cone, a ball on top.
  const stripe = (k: number): Ramp => (k % 2 ? CREAM : main);
  for (let i = 0; i < 6; i++) {
    const x = -21 + i * 7, t = i < 2 ? 3 : i < 4 ? 2 : 1;
    b.poly(stripe(i), t, x, -22, x + 7, -22, x + 7, 4 - Math.abs(i - 2.5) * 1.6, x, 4 - Math.abs(i - 2.5) * 1.6);
  }
  b.poly(LEATHER, 0, -5, 4, 0, -15, 6, 4); b.stamp();
  for (let i = 0; i < 6; i++) { const x = -25 + (i * 50) / 6; b.poly(stripe(i), i < 2 ? 3 : i < 4 ? 2 : 1, x, -21, x + 50 / 6, -21, 0.6, -46, -0.6, -46); }
  b.stamp();
  for (let i = 0; i < 8; i++) b.poly(i % 2 ? c.trim : main, 2, -25 + i * 6.25, -22, -25 + (i + 1) * 6.25, -22, -25 + (i + 0.5) * 6.25, -17);
  b.stamp(); b.ball(GOLD, 0, -48, 2.2); b.stamp();
}

/** An oak with its leaves gone. */
function bareOak(b: Brush, j: (n: number) => number): void {
  b.limb(WOOD, [0, 0], [0, -20], 3.4, 2.4); b.limb(WOOD, [-4, 0], [4, 1], 2, 1.6);
  for (const [x0, y0, x1, y1, r] of [[0, -18, -13 + j(1), -31, 1.9], [0, -17, 13 + j(2), -30, 1.9], [0, -19, j(3), -42, 2], [-7, -25, -8 + j(4), -38, 1.2], [7, -24, 9 + j(5), -38, 1.2], [-9, -28, -18, -30, 1], [9, -27, 18, -28, 1]] as const) b.limb(WOOD, [x0, y0], [x1, y1], r, 0.8);
  b.stamp();
}

/** Paint a piece of scenery. `variant` keeps a wood from looking stamped. */
export function decorArt(id: DecorId, c: Livery, variant = 0, season: Season = 'summer'): Decal {
  const { b, deep } = paintDecor(id, c, variant, season);
  return { buf: season === 'snow' ? frost(b.out, deep) : b.out, x: 32, y: 64 };
}

/** The colours in a lamp that shine after dark. */
export const LAMP_LIT: ReadonlySet<number> = new Set([0xf39a35, 0xffd46a, 0xfff6c8]);

function paintDecor(id: DecorId, c: Livery, variant: number, season: Season): { b: Brush; deep: number } {
  const b = new Brush(64, 72, 32, 64), j = (n: number): number => (noise2(variant, n, 121) - 0.5) * 4;
  switch (id) {
    case 'oak': {
      if (season === 'snow') { bareOak(b, j); break; }
      const OAK = leaves(season, variant);
      b.limb(WOOD, [0, 0], [0, -18], 3.4, 2.6); b.limb(WOOD, [-4, 0], [4, 1], 2, 1.6); b.stamp();
      b.ball(OAK, -9 + j(1), -24, 9, 8.4); b.ball(OAK, 9 + j(2), -25, 9, 8.4); b.ball(OAK, j(3), -21, 10, 7.6); b.ball(OAK, j(4), -36, 12, 11);
      b.stamp();
      for (let i = 0; i < 9; i++) { const x = (noise2(i, variant, 122) - 0.5) * 26, y = -22 - noise2(i, variant, 123) * 20; b.line(OAK[i % 2 ? 1 : 3], x, y, x + 2, y); }
      if (season === 'summer' && variant % 3 === 1) for (let i = 0; i < 5; i++) b.dot(0xd8433f, (noise2(i, variant, 124) - 0.5) * 24, -20 - noise2(i, variant, 125) * 18);
      b.stamp(null); break;
    }
    case 'pine':
      b.limb(WOOD, [0, 0], [0, -10], 2.6, 2.2); b.stamp();
      for (const [y, r] of [[-8, 13], [-19, 10.5], [-30, 8]] as const) { b.poly(PINE, (x, py) => (season === 'snow' && py < y - 11 + Math.abs(x) * 0.7 ? 4 : x < -r * 0.35 ? 3 : x < r * 0.3 ? 2 : py > y - 4 ? 0 : 1), -r, y, -r * 0.5, y + 2, 0, y, r * 0.5, y + 2, r, y, 1, y - 17, -1, y - 17); b.stamp(); }
      break;
    case 'bush': { const OAK = season === 'harvest' ? AUTUMN[(variant + 1) % 3] : SUMMER_OAK; b.ball(OAK, -5, -5, 6.4, 5.6); b.ball(OAK, 5, -5, 6, 5); b.ball(OAK, 0, -8, 6.4, 5.8); b.stamp(); if (season !== 'snow') for (const x of [-6, -1, 5]) b.dot(variant % 2 ? 0xf7a8c8 : 0xffffff, x, -8 + (x % 3)); b.stamp(null); break; }
    case 'rock': b.ball(ROCK, -3, -4, 7, 5.4); b.ball(ROCK, 6, -3, 4.6, 3.8); b.stamp(); break;
    case 'tent': tent(b, c.cloth, c); break;
    case 'tentCream': tent(b, c.trim, c); break;
    case 'well':
      b.poly(ROCK, (x, y) => ((Math.floor(y / 4) + Math.floor((x + (Math.floor(y / 4) % 2) * 3) / 6)) % 3 === 0 ? 1 : x < -3 ? 3 : 2), -11, -10, 11, -10, 10, 2, 0, 5, -10, 2); b.stamp();
      b.ball(ROCK, 0, -11, 11.4, 5); b.stamp(); b.poly([0x1d3b57, 0x2c5f86, 0x4d8fbd, 0x84c1e4, 0xd6f1ff], 1, -7, -12, 0, -14, 7, -12, 0, -9); b.stamp(null);
      b.limb(WOOD, [-10, -11], [-10, -30], 1.4); b.limb(WOOD, [10, -11], [10, -30], 1.4); b.limb(WOOD, [-10, -25], [10, -25], 1.2); b.stamp();
      b.poly(c.cloth, (x) => (x < 0 ? 3 : 1), -15, -29, 0, -40, 15, -29, 0, -26); b.stamp(); break;
    case 'lamp':
      b.limb(WOOD, [0, 0], [0, -24], 1.5); b.stamp(); b.limb([0x5a2a1a, 0xb5562a, 0xf39a35, 0xffd46a, 0xfff6c8], [0, -27], [0, -31], 3.4, 1.2); b.stamp(); b.limb(LEATHER, [-3, -24], [3, -24], 1.4); b.stamp(); break;
    case 'cart':
      b.poly(WOOD, (x, y) => (Math.floor(y) % 4 === 0 ? 1 : x < 0 ? 3 : 2), -15, -14, 13, -14, 10, -5, -12, -5); b.limb(WOOD, [12, -8], [25, -4], 1.3); b.stamp();
      b.ball(GOLD, -5, -16, 7, 4.6); b.ball(GOLD, 5, -15, 6, 4); b.stamp();
      b.ball(WOOD, -3, -4, 5.6); b.stamp(); b.ball(LEATHER, -3, -4, 3.6); b.stamp(null); b.line(WOOD[3], -7, -4, 1, -4); b.line(WOOD[3], -3, -8, -3, 0); b.stamp(null); break;
    case 'signpost':
      b.limb(WOOD, [0, 0], [0, -22], 1.5); b.stamp(); b.poly(WOOD, 3, -3, -22, 10, -22, 13, -19, 10, -16, -3, -16); b.stamp(); b.poly(WOOD, 2, -11, -14, 3, -14, 3, -9, -11, -9, -14, -11.5); b.stamp(); break;
    // On land somebody has cleared (plots.ts).
    case 'stake': b.limb(WOOD, [0, 0], [0, -24], 1.4); b.stamp(); b.poly(c.cloth, (x) => (x < 5 ? 3 : 2), 1, -24, 13, -20, 1, -15); b.stamp(); break;
    case 'railX': case 'railY': {
      const s = id === 'railX' ? 1 : -1;
      for (const x of [-14, 2]) { b.limb(WOOD, [x, (x * s) / 2], [x, (x * s) / 2 - 11], 1.3); b.stamp(); }
      for (const up of [4, 9]) b.line(WOOD[3], -16, -8 * s - up, 16, 8 * s - up);
      b.stamp(); break;
    }
    case 'stump': b.poly(WOOD, (x) => (x < 0 ? 2 : 1), -5, -6, 5, -6, 6, 1, 0, 2, -6, 1); b.stamp(); b.ball([0x9a6a3c, 0xb98a58, 0xd8b07a, 0xe6c794, 0xf5e0b8], 0, -6, 5, 2.4); b.stamp(); if (variant % 2) { b.line(WOOD[1], -2, -6, 2, -6); b.stamp(null); } break;
    case 'logs':
      for (const [x, y] of [[-8, 0], [0, 3], [-4, -5]] as const) { b.limb(WOOD, [x, y - 2], [x + 14, y - 9], 3.4); b.stamp(); b.ball([0x9a6a3c, 0xb98a58, 0xd8b07a, 0xe6c794, 0xf5e0b8], x, y - 2, 3); b.stamp(); }
      break;
  }
  return { b, deep: id === 'bush' || id === 'rock' ? 3 : 2 };
}

export const FLAG_FRAMES = 4;
/** A flag streaming from the top of a pole. */
export function flagArt(c: Livery, frame: number): Decal {
  const b = new Brush(26, 20, 23, 4);
  drawPennon(b, c, 0, 0, [0, 0.8, 0, -0.8][frame % FLAG_FRAMES]);
  return { buf: b.out, x: 23, y: 4 };
}
/** The house's own banner, hung from the top of a pole for a parade: its pattern and its badge. */
export function paradeBannerArt(c: Livery, emblem: Emblem, frame: number): Decal {
  const b = new Brush(26, 28, 13, 4);
  drawBanner(b, c, emblem, 0, 0, [0, 0.8, 0, -0.8][frame % FLAG_FRAMES]);
  return { buf: b.out, x: 13, y: 4 };
}

export const SMOKE_FRAMES = 8;
const SMOKE: Ramp = [0x9a98a8, 0xb4b2c0, 0xcfced8, 0xe6e6ec, 0xffffff];
export function smokeArt(frame: number): Decal {
  const b = new Brush(24, 34, 8, 32);
  for (let i = 0; i < 3; i++) {
    const t = ((frame + i * (SMOKE_FRAMES / 3)) % SMOKE_FRAMES) / SMOKE_FRAMES;
    b.ball(SMOKE, t * 8 + Math.sin(t * 6), -2 - t * 24, 1.4 + 2.6 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)));
  }
  b.stamp(null);
  return { buf: b.out, x: 8, y: 32 };
}

export const SAIL_FRAMES = 6;
/** The mill's four sails. A quarter turn brings them back to where they started, so that is one loop. */
export function sailsArt(c: Livery, frame: number): Decal {
  const b = new Brush(84, 84, 42, 42);
  // Squashed and sheared so the wheel lies flat on the lit wall.
  for (let i = 0; i < 4; i++) {
    const a = (i * 90 + (frame * 90) / SAIL_FRAMES) * (Math.PI / 180);
    const on = (r: number, off: number): [number, number] => { const u = Math.cos(a) * r - Math.sin(a) * off, z = Math.sin(a) * r + Math.cos(a) * off; return [u * 0.86, z + u * 0.43]; };
    b.poly(i % 2 ? CREAM : c.cloth, (x) => (x < 0 ? 3 : 2), ...on(9, 0.5), ...on(34, 0.5), ...on(34, 8), ...on(9, 6)); b.stamp();
    b.limb(WOOD, [0, 0], on(35, 0), 1.3); b.stamp();
  }
  b.ball(GOLD, 0, 0, 3); b.stamp();
  return { buf: b.out, x: 42, y: 42 };
}

/** Bunting's height off the ground at its poles, and how far it dips between them. */
const BUNTING_TOP = 30, BUNTING_DIP = 6;
/** A string of pennants `tiles` long, running along the grid's x or y. Its picture stands on the back pole's foot. */
export function buntingArt(c: Livery, along: 'x' | 'y', tiles: number, frame: number): Decal {
  const wide = Math.round(tiles * 32), side = along === 'x' ? 1 : -1, m = 6, buf = new PixelBuffer(wide + m * 2, wide / 2 + BUNTING_TOP + m * 2);
  const x0 = along === 'x' ? m : m + wide, y0 = BUNTING_TOP + m;
  const rope = (i: number): { x: number; y: number } => { const t = i / wide; return { x: x0 + side * i, y: Math.round(y0 + i / 2 - BUNTING_TOP + BUNTING_DIP * 4 * t * (1 - t)) }; };
  const cloths = [c.cloth, CREAM, c.trim];
  for (let i = 5, k = 0; i + 6 < wide; i += 9, k++) {
    const sway = [0, 1, 0, -1][(frame + k) % FLAG_FRAMES], ramp = cloths[k % 3];
    for (let d = 0; d < 7; d++) for (let a = Math.ceil(d / 2); a <= 6 - Math.ceil(d / 2); a++) { const p = rope(i + a); buf.set(p.x + (d > 3 ? sway : 0), p.y + 1 + d, ramp[a < 2 ? 3 : a > 4 ? 1 : 2]); }
  }
  for (const i of [0, wide]) { const x = x0 + side * i, y = y0 + i / 2; buf.fillRect(x, y - BUNTING_TOP - 2, 2, BUNTING_TOP + 2, WOOD[3]); buf.fillRect(x, y - BUNTING_TOP - 4, 2, 2, GOLD[3]); }
  buf.outline(OUTLINE);
  for (let i = 2; i < wide; i++) { const p = rope(i); buf.set(p.x, p.y, CREAM[2]); }
  return { buf, x: x0, y: y0 };
}

/** The ring under a selected building's name in the lab, and over a villager's head. */
export const MARKER = fromGrid(['ooooooo', 'owwwwwo', '.owwwo.', '..owo..', '...o...'], { o: 0x2a1d2b, w: 0xffe07a });
