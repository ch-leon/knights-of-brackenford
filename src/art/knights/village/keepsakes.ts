// src/art/knights/village/keepsakes.ts — prizes your knights have won, about the size of the hens. Each picture
// stands on the middle of its bottom edge, facing right.
import { PixelBuffer } from '../../pixel';
import { Brush } from '../brush';
import { drawWeapon } from '../gear';
import { CREAM, GOLD, IRON, LEATHER, livery, STEEL, WOOD, type Ramp } from '../palette';
import { goose } from '../quests/beasts';

const INK = 0x2a1d2b, INK_RAMP: Ramp = [INK, INK, 0x3a2a3a, 0x4a384a, 0x5a485a];
const PIG: Ramp = [0x8f4a52, 0xc9747a, 0xeea0a0, 0xfbc4bd, 0xffe3da], MUD = 0x7a5232;
const CHEESE: Ramp = [0x8a5a1a, 0xc98a2a, 0xf0b93c, 0xfbd866, 0xfff1a8], RIND: Ramp = [0x6e2320, 0x9c332a, 0xc84a38, 0xe27258, 0xf5a98e];
const GOAT: Ramp = [0x7a7068, 0xb3a899, 0xdcd3c4, 0xf3ede1, 0xffffff], STONE: Ramp = [0x5a5564, 0x827c86, 0xaaa4a4, 0xcdc7bf, 0xeeeade];
const LEAF: Ramp = [0x1f5230, 0x2f7238, 0x48953f, 0x72b94d, 0xa9dc6c], EARTH: Ramp = [0x4a2f1c, 0x6b4428, 0x8a5a36, 0xa87548, 0xc79a68], CRUST: Ramp = [0x7a4a1c, 0xa86a28, 0xd2913c, 0xecb75c, 0xffdf9a];
const SCALE: Ramp = [0x4a2560, 0x6e3a8c, 0x9556b4, 0xbd82d6, 0xe6bdf2], TURNIP = 0xb05a8c;

/** The ones that only stand there. */
type Plain = 'mask' | 'cup' | 'chest' | 'boots' | 'bigcup' | 'plaque' | 'hedge' | 'colours' | 'roses' | 'plank' | 'chair' | 'pie' | 'bust' | 'scarecrow' | 'mudflag' | 'fort' | 'parrot' | 'luggage' | 'turf' | 'scroll' | 'gear';
export type KeepsakePose =
  | { id: 'goose'; honk: boolean } | { id: 'pig'; step: number } | { id: 'goat'; chew: boolean } | { id: Plain }
  /** The egg rocks from side to side: -1, 0 or 1. */
  | { id: 'egg'; rock: number }
  /** Bites taken, from 0. */
  | { id: 'cheese'; bites: number };

/** Trimmed at the sides and the bottom, so the picture's own edge is what stands on the ground. */
export function trimmed(b: PixelBuffer): PixelBuffer {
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
    case 'boots':
      // Gold, and still squeaking.
      for (const x of [-7, 2]) { b.poly(GOLD, (px) => (px < x + 2 ? 4 : px < x + 5 ? 3 : 2), x, -11, x + 5, -11, x + 5, -5, x + 10, -4, x + 10, 0, x, 0); b.stamp(); b.line(GOLD[1], x, -9, x + 5, -9); b.stamp(null); }
      b.line(0xfff6c8, 11, -9, 13, -11); b.line(0xfff6c8, 12, -6, 15, -7); b.stamp(null); break;
    case 'bigcup':
      // Too heavy to stand on anything. It has begun to sink.
      b.ball(EARTH, 0, -0.5, 13, 2.4); b.stamp();
      b.line(IRON[1], -9, -20, -14, -18, -13, -11, -7, -8); b.line(IRON[1], 9, -20, 14, -18, 13, -11, 7, -8); b.stamp();
      b.poly(IRON, (x) => (x < -5 ? 4 : x < 2 ? 3 : 2), -11, -23, 11, -23, 9, -11, 4, -4, 5, -1, -5, -1, -4, -4, -9, -11); b.stamp(); b.poly(IRON, 4, -12, -25, 12, -25, 12, -22, -12, -22); b.stamp(); break;
    case 'plaque':
      b.limb(WOOD, [0, 0], [0, -10], 1.6); b.stamp(); b.poly(WOOD, (_x, y) => (y < -19 ? 3 : 2), -10, -22, 10, -22, 10, -9, -10, -9); b.stamp();
      b.poly(CREAM, 3, -8, -20, 8, -20, 8, -11, -8, -11); b.stamp(null); b.line(INK, -6, -18, 5, -18); b.line(INK, -6, -16, 3, -16); b.line(0xc84a38, -6, -13, 6, -13); b.stamp(null); break;
    case 'hedge':
      // A prize cutting, clipped into a bird by somebody who had once seen one.
      b.poly(CRUST, (x) => (x < -2 ? 3 : 1), -6, -7, 6, -7, 4, 0, -4, 0); b.stamp(); b.ball(LEAF, 0, -13, 8, 6.4); b.stamp(); b.ball(LEAF, 5, -21, 4, 3.8); b.stamp(); b.poly(LEAF, 3, -7, -15, -13, -20, -9, -11); b.stamp();
      b.poly(GOLD, 3, 9, -22, 12, -20, 9, -19); for (const [x, y] of [[-3, -15], [2, -12], [-5, -11], [4, -22]] as const) b.dot(LEAF[4], x, y);
      b.stamp(null); break;
    case 'colours':
      b.limb(WOOD, [0, 0], [0, -32], 1.4); b.stamp();
      b.poly(RIND, (x, y) => (y < -27 ? 3 : x > 7 ? 1 : 2), 0, -31, 13, -31, 10, -25, 13, -19, 0, -19); b.stamp(); b.line(CREAM[3], 1, -25, 9, -25); b.line(CREAM[3], 5, -30, 5, -20);
      // Ironed, but not well.
      b.line(RIND[0], 2, -28, 4, -22); b.stamp(null); b.ball(GOLD, 0, -33, 2); b.stamp(); break;
    case 'roses':
      b.poly(STONE, (x) => (x < -2 ? 4 : x < 2 ? 3 : 2), -7, -9, 7, -9, 4, -3, 6, 0, -6, 0, -4, -3); b.stamp(); b.ball(LEAF, 0, -15, 9, 6.4); b.stamp();
      for (const [x, y] of [[-6, -16], [-1, -20], [5, -17], [0, -13], [7, -12]] as const) { b.ball(RIND, x, y, 2.4); b.stamp(); b.dot(0xfff0ea, x, y - 1); b.stamp(null); }
      break;
    case 'plank':
      for (const x of [-10, 9]) b.ball(STONE, x, -2, 4, 3); b.stamp();
      b.poly(WOOD, (_x, y) => (y < -6.5 ? 3 : 2), -16, -8, 13, -8, 15, -7, 13, -5.5, 16, -4, -16, -4); b.stamp();
      for (const x of [-12, -2, 8]) { b.limb(WOOD, [x, -8], [x, -16], 1.2); } b.stamp(); b.limb(WOOD, [-14, -16], [10, -16], 1.2); b.stamp(); break;
    case 'chair':
      // Built for an ogre, and sat in like one.
      for (const x of [-8, 8]) b.limb(WOOD, [x, 0], [x, -10], 2); b.stamp(); b.poly(WOOD, (_x, y) => (Math.floor(-y) % 5 === 0 ? 1 : 2), -10, -31, 10, -31, 9, -11, -9, -11); b.stamp();
      b.poly(RIND, (x) => (x < 0 ? 3 : 2), -11, -13, 11, -13, 12, -8, -12, -8); b.stamp(); for (const x of [-9, 9]) { b.ball(GOLD, x, -32, 2.4); } b.stamp(); b.line(CREAM[3], -3, -28, 4, -20); b.stamp(null); break;
    case 'pie':
      b.limb(WOOD, [0, 0], [0, -6], 2); b.limb(WOOD, [-7, 0], [7, 0], 1.4); b.stamp(); b.poly(STONE, (x) => (x < 0 ? 3 : 2), -13, -9, 13, -9, 10, -5, -10, -5); b.stamp();
      b.ball(CRUST, 0, -11, 12, 5.4); b.stamp(); for (const x of [-6, 0, 6]) b.line(CRUST[0], x - 1, -14, x + 1, -11);
      b.stamp(null); for (const x of [-4, 4]) b.line(0xf3ede1, x, -19, x + 1, -21, x, -23); b.stamp(null); break;
    case 'egg': {
      for (let i = 0; i < 9; i++) b.line(CHEESE[i % 3 + 1]!, -12 + i * 2, -1 - (i % 2), -6 + i * 2, -3 + (i % 3)); b.stamp();
      const r = k.rock; b.ball(SCALE, r, -10, 7.4, 9.2); b.stamp();
      for (const [x, y] of [[-3, -14], [2, -12], [-1, -8], [4, -7], [-4, -7], [1, -16]] as const) b.line(SCALE[1], x + r - 1, y, x + r, y + 1, x + r + 1, y);
      b.stamp(null); break;
    }
    case 'bust':
      b.poly(STONE, (x) => (x < -1 ? 3 : 2), -6, -11, 6, -11, 6, 0, -6, 0); b.stamp(); b.poly(STONE, (x) => (x < -1 ? 4 : 3), -7, -11, -5, -15, 5, -15, 7, -11); b.ball(STONE, 0, -20, 5, 5.6); b.stamp();
      b.line(LEAF[2], -5, -22, -3, -25, 0, -26, 3, -25, 5, -22); b.line(LEAF[3], -4, -22, -2, -24, 2, -24, 4, -22); b.dot(INK, 1, -20); b.dot(INK, 4, -20); b.line(STONE[0], 1, -17, 3, -17);
      // The front row had tomatoes.
      b.ball(RIND, -3, -8, 2.6, 2); b.line(RIND[2], -3, -6, -3, -3); b.stamp(null); break;
    case 'scarecrow':
      b.limb(WOOD, [0, 0], [0, -20], 1.5); b.limb(WOOD, [-10, -16], [10, -16], 1.2); b.stamp(); b.poly(LEATHER, (x) => (x < 0 ? 3 : 2), -7, -18, 7, -18, 6, -7, -6, -7); b.stamp(); for (const x of [-10, 10]) b.ball(CHEESE, x, -15, 2.2); b.stamp();
      b.ball(CREAM, 0, -22, 4, 4); b.stamp(); b.dot(INK, -1, -22); b.dot(INK, 2, -22); b.line(INK, -1, -20, 2, -20); b.stamp(null);
      b.poly(RIND, (x) => (x < 0 ? 3 : 2), -7, -25, 7, -25, 4, -27, 3, -32, -3, -32, -4, -27); b.stamp(); b.line(WOOD[3], -10, -31, 9, -28); b.line(CREAM[4], -12, -33, -9, -31, -12, -30); b.dot(STEEL[4], 10, -28); b.stamp(null); break;
    case 'mudflag':
      b.limb(WOOD, [1, -6], [4, -30], 1.3); b.stamp(); b.poly(CREAM, (x, y) => (y < -25 ? 3 : x < -3 ? 1 : 2), 4, -30, -9, -28, -6, -24, -10, -19, 3, -20); b.stamp(); for (const [x, y] of [[-5, -26], [-2, -23], [0, -27], [-6, -21]] as const) b.ball(EARTH, x, y, 1.4); b.stamp(null);
      b.ball(EARTH, 0, -3, 13, 5); b.stamp(); b.ball(EARTH, -4, -6, 5, 4); b.stamp();
      // A boot nobody has come back for.
      b.poly(LEATHER, 2, 6, -13, 10, -13, 10, -6, 6, -5); b.stamp(); break;
    case 'fort':
      b.poly(WOOD, (x) => (Math.floor(x + 40) % 4 === 0 ? 1 : x < 0 ? 3 : 2), -11, -20, 11, -20, 11, 0, -11, 0); b.stamp(); for (const x of [-9, -1, 7]) b.poly(WOOD, 3, x - 2, -24, x + 4, -24, x + 4, -20, x - 2, -20); b.stamp();
      b.poly(INK_RAMP, 1, -4, 0, -4, -8, 0, -11, 4, -8, 4, 0); b.stamp(null);
      b.ball(LEAF, -5, -27, 4, 3.6); b.stamp(); b.ball([0x7a3a62, 0x94487a, TURNIP, 0xd88ab4, 0xf6d2e4], 5, -26, 2.8); b.stamp(); break;
    case 'parrot':
      b.limb(WOOD, [0, 0], [0, -22], 1.4); b.stamp(); b.limb(WOOD, [-5, -22], [5, -22], 1.2); b.stamp();
      b.poly(RIND, 1, -4, -26, -9, -18, -5, -19); b.ball(LEAF, -1, -28, 4.4, 5.4); b.stamp(); b.ball(LEAF, 3, -33, 3.6, 3.4); b.stamp(); b.poly(GOLD, 3, 6, -35, 9, -32, 6, -31); b.dot(INK, 4, -34); b.line(GOLD[3], -4, -29, -2, -25);
      // The shot that won it.
      b.line(WOOD[3], -11, -31, 2, -27); b.line(CREAM[4], -13, -33, -10, -31, -13, -30); b.stamp(null); break;
    case 'luggage':
      for (const [x, y, w, h, r] of [[-11, 0, 20, 9, LEATHER], [-8, -9, 15, 7, RIND], [-4, -16, 9, 5, WOOD]] as const) { b.poly(r, (_x, py) => (py < y - h + 2 ? 3 : 2), x, y - h, x + w, y - h, x + w, y, x, y); b.stamp(); b.line(GOLD[3], x + 3, y - h, x + 3, y - 1); b.line(GOLD[3], x + w - 3, y - h, x + w - 3, y - 1); b.stamp(null); }
      break;
    case 'turf':
      b.poly(EARTH, (_x, y) => (y < -4 ? 2 : 1), -13, -8, 13, -8, 10, 0, -9, 0); b.stamp(); b.poly(LEAF, (_x, y) => (y < -9 ? 3 : 2), -14, -11, 13, -11, 14, -7, 7, -8, 2, -6, -5, -8, -10, -6, -14, -8); b.stamp();
      b.limb(WOOD, [2, -11], [2, -21], 1.2); b.stamp(); b.poly(CREAM, 3, -5, -25, 9, -25, 9, -18, -5, -18); b.stamp(); b.line(INK, -3, -23, 6, -23); b.line(INK, -3, -21, 4, -21); b.dot(0xfff6c8, -8, -12); b.dot(0xc84a38, 10, -12); b.stamp(null); break;
    case 'scroll':
      b.poly(CREAM, (x) => (x < -4 ? 4 : 3), -10, -22, 10, -22, 10, -3, -10, -3); b.stamp(); for (const y of [-23, -2]) b.limb(CREAM, [-12, y], [12, y], 2.2); b.stamp();
      for (const y of [-18, -15, -12]) b.line(CREAM[0], -7, y, y === -12 ? 1 : 7, y); b.stamp(null); b.ball(RIND, 5, -8, 3.2); b.stamp(); b.dot(RIND[4], 4, -9); b.stamp(null); break;
    case 'gear':
      b.at(-3, -9, -68, () => drawWeapon(b, 'broadsword', livery('lastlight-teal')));
      b.poly(WOOD, (_x, y) => (Math.floor(-y) % 4 === 0 ? 1 : 2), -11, -9, 11, -9, 11, 0, -11, 0); b.stamp(); b.ball(STEEL, 5, -12, 4.6, 4.4); b.stamp(); b.line(INK, 5, -12, 9, -12); for (let x = -10; x < 2; x += 3) b.line(CHEESE[3], x, -9, x + 1, -12); b.stamp(null); break;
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
