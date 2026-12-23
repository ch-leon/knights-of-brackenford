// src/art/knights/village/keepsakes.ts — prizes your knights have won, about the size of the hens. Each picture
// stands on the middle of its bottom edge, facing right.
import { PixelBuffer } from '../../pixel';
import { Brush } from '../brush';
import { CREAM, GOLD, LEATHER, WOOD, type Ramp } from '../palette';
import { goose } from '../quests/beasts';

const INK = 0x2a1d2b;
const PIG: Ramp = [0x8f4a52, 0xc9747a, 0xeea0a0, 0xfbc4bd, 0xffe3da], MUD = 0x7a5232;
const CHEESE: Ramp = [0x8a5a1a, 0xc98a2a, 0xf0b93c, 0xfbd866, 0xfff1a8], RIND: Ramp = [0x6e2320, 0x9c332a, 0xc84a38, 0xe27258, 0xf5a98e];
const GOAT: Ramp = [0x7a7068, 0xb3a899, 0xdcd3c4, 0xf3ede1, 0xffffff], STONE: Ramp = [0x5a5564, 0x827c86, 0xaaa4a4, 0xcdc7bf, 0xeeeade];

export type KeepsakePose =
  | { id: 'goose'; honk: boolean } | { id: 'pig'; step: number } | { id: 'goat'; chew: boolean } | { id: 'mask' } | { id: 'cup' } | { id: 'chest' }
  /** Bites taken, from 0. */
  | { id: 'cheese'; bites: number };

/** Trimmed at the sides and the bottom, so the picture's own edge is what stands on the ground. */
function trimmed(b: PixelBuffer): PixelBuffer {
  let x0 = b.w, x1 = -1, y0 = b.h, y1 = -1;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (b.data[(y * b.w + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = y; }
  const out = new PixelBuffer(x1 - x0 + 1, y1 - y0 + 1);
  for (let y = 0; y < out.h; y++) out.data.set(b.data.subarray(((y + y0) * b.w + x0) * 4, ((y + y0) * b.w + x0 + out.w) * 4), y * out.w * 4);
  return out;
}

export function keepsakeArt(k: KeepsakePose): PixelBuffer {
  const b = new Brush(48, 48, 24, 42);
  switch (k.id) {
    case 'goose': goose(b, 0, -7, k.honk, false); break;
    case 'pig': {
      const s = [0, 1, 0, -1][k.step % 4]!;
      for (const [x, d] of [[-5, s], [4, -s]] as const) b.limb(PIG, [x, -4], [x + d, 0], 1.6, 1.3, 0);
      b.stamp(); b.ball(PIG, -0.5, -7, 8, 5.2); b.stamp();
      b.ball(PIG, 7, -8.5, 4.2, 4); b.stamp(); b.poly(PIG, 1, 4, -11, 6, -15, 8, -11); b.ball(PIG, 11, -7.6, 1.8, 2); b.stamp();
      b.dot(INK, 8, -10); b.dot(PIG[0], 11, -8); b.line(PIG[1], -8, -9, -10, -11, -9, -12);
      for (const [x, y] of [[-5, -5], [-3, -4], [-4, -4], [1, -4], [2, -5], [-1, -10]] as const) b.dot(MUD, x, y);
      b.stamp(null); break;
    }
    case 'goat':
      for (const x of [-6, -3, 4, 6]) b.limb(GOAT, [x, -7], [x, 0], 1.3, 1.1);
      b.stamp(); b.ball(GOAT, 0, -10, 8, 4.8); b.stamp();
      b.limb(GOAT, [6, -12], [9, -18], 2.8, 2.4); b.stamp(); b.ball(GOAT, 11, -19 + (k.chew ? 1 : 0), 4, 2.8); b.stamp();
      b.line(WOOD[1], 8, -22, 6, -26, 3, -27); b.line(WOOD[3], 10, -22, 8, -27, 5, -29); b.dot(INK, 11, -20); b.line(GOAT[1], 11, -16, 11, -13); b.line(GOAT[3], -8, -12, -10, -14);
      // A rosette, because it knows whose name it has.
      b.stamp(INK); b.ball(RIND, 5, -11, 2.4); b.stamp(); b.dot(0xfff1a8, 5, -11); b.stamp(null); break;
    case 'mask':
      b.limb(WOOD, [0, 0], [0, -20], 1.5); b.stamp(); b.limb(WOOD, [-4, 0], [4, 0], 1.3); b.stamp();
      b.poly([0x1c1a2a, 0x2c2940, 0x433f60, 0x6a6590, 0xa7a2cc], (x, y) => (y < -21 ? 3 : x < 0 ? 2 : 1), -8, -24, -3, -25, 0, -23, 3, -25, 8, -24, 7, -18, 3, -16, 0, -18, -3, -16, -7, -18); b.stamp();
      for (const x of [-4, 3]) b.line(0xfff6c8, x - 1, -21, x + 1, -21);
      b.line(0xc84a38, 8, -22, 12, -19, 11, -15); b.line(0xc84a38, 8, -21, 13, -22); b.stamp(null); break;
    case 'cup':
      b.poly(STONE, (x) => (x < -2 ? 3 : 2), -7, -8, 7, -8, 7, 0, -7, 0); b.stamp(); b.poly(STONE, 4, -8, -10, 8, -10, 8, -8, -8, -8); b.stamp();
      b.limb(GOLD, [-3, -11], [3, -11], 1.4); b.limb(GOLD, [0, -12], [0, -16], 1.4); b.stamp();
      b.line(GOLD[1], -5, -24, -8, -23, -8, -20, -4, -18); b.line(GOLD[1], 5, -24, 8, -23, 8, -20, 4, -18); b.stamp();
      b.poly(GOLD, (x) => (x < -2 ? 4 : x < 1 ? 3 : 2), -6, -26, 6, -26, 5, -20, 2, -16, -2, -16, -5, -20); b.stamp(); break;
    case 'cheese': {
      // A wheel on its side, eaten from the right.
      const right = 13 - k.bites * 6;
      b.poly(RIND, (x) => (x < -7 ? 3 : x < 6 ? 2 : 1), -13, -8, right, -8, right, 1 - Math.max(0, right - 8) * 0.4, 4 > right ? right : 4, 2, -5, 2, -13, -2); b.stamp();
      b.poly(CHEESE, (_x, y) => (y < -10 ? 3 : 2), -13, -9, -8, -13, Math.min(right, 4), -14, right, -11 + (k.bites ? 0 : 2), right, -7, Math.min(right, 4), -5, -7, -5); b.stamp();
      // The cut face, with a hole or two in it.
      if (k.bites) { b.poly(CHEESE, (_x, y) => (y > -4 ? 1 : 2), right - 5, -11, right + 1, -9, right + 1, 0, right - 5, 2); b.stamp(CHEESE[0]); for (const [x, y] of [[-3, -7], [-1, -3], [-3, -1]] as const) b.dot(CHEESE[0], right + x, y); }
      for (const [x, y] of [[-8, -9], [-3, -11], [-4, -7], [3, -9], [7, -10]] as const) if (x < right - 6 || !k.bites) { b.line(CHEESE[1], x, y, x + 1, y); }
      b.stamp(null); break;
    }
    case 'chest':
      b.poly(WOOD, (_x, y) => (Math.floor(-y) % 3 === 0 ? 1 : 2), -8, -7, 8, -7, 8, 0, -8, 0); b.stamp();
      for (const x of [-5, -1, 3, 5, -3, 1]) b.ball(GOLD, x, -8 - (x === -1 || x === 1 ? 2 : 0), 2.4, 1.8);
      b.stamp(); b.line(GOLD[3], -8, -4, 8, -4); b.dot(INK, 0, -4); b.stamp(null); break;
  }
  return trimmed(b.out);
}

/** A flat cart with its shafts to the front and the prize on top. */
export function prizeCartArt(prize: PixelBuffer): PixelBuffer {
  const b = new Brush(60, 60, 26, 54);
  b.ball(LEATHER, 2, -5, 5.4); b.stamp();
  b.poly(WOOD, (_x, y) => (y < -10 ? 3 : 2), -16, -12, 14, -12, 14, -7, -16, -7); b.limb(WOOD, [13, -9], [27, -7], 1.2); b.stamp();
  // Bunting along the side, since it is a good day.
  for (let x = -14; x < 12; x += 6) b.poly(x % 4 ? CREAM : RIND, 2, x, -11, x + 4, -11, x + 2, -7);
  b.stamp(null);
  b.out.blit(prize, 25 - Math.floor(prize.w / 2), 43 - prize.h);
  b.ball(WOOD, -7, -5, 5.6); b.stamp(); b.ball(GOLD, -7, -5, 1.6);
  for (const v of [[-11, -5, -9, -5], [-5, -5, -3, -5], [-7, -9, -7, -7], [-7, -3, -7, -1]]) b.line(WOOD[0], ...v);
  b.stamp(null);
  return trimmed(b.out);
}

const MUDS = [0x5e3d25, 0x7a5232, 0x966a42] as const;
/** The same picture after a long walk home: mud, thicker towards the boots. The same dots every time, so it doesn't crawl. */
export function muddied(from: PixelBuffer): PixelBuffer {
  const out = new PixelBuffer(from.w, from.h, from.data.slice());
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) {
    if (!out.get(x, y).alpha) continue;
    // Blobs two pixels across, not single specks.
    const n = Math.abs(Math.sin((x >> 1) * 127.1 + (y >> 1) * 311.7) * 43758.5453) % 1, deep = 0.1 + 0.5 * (y / out.h) ** 2;
    if (n < deep) out.set(x, y, MUDS[Math.floor(n * 97) % 3]!);
  }
  return out;
}
