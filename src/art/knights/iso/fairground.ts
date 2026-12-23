// src/art/knights/iso/fairground.ts — more of what competitions leave lying about: pillows, boulders,
// a magistrate, somebody's washing, a military band and a great deal of cheese. See fieldProps.ts.
import { dye } from '../../../labs/art/chibi/ink';
import { noise2 } from '../../pixel';
import { Brush } from '../brush';
import { CREAM, GOLD, IRON, LEATHER, SKIN, STEEL, TAN, WOOD, type Livery, type Ramp } from '../palette';
import type { Prop } from './dressing';

const done = (b: Brush, x: number, y: number): Prop => ({ buf: b.out, x, y });
const SLATE: Ramp = [0x3a3d4d, 0x5a5f70, 0x7f8593, 0xa6abb5, 0xd2d5da];
const STRAW: Ramp = [0x7a5620, 0xb8892f, 0xe0b94c, 0xf3d777, 0xfff0b0];
export const CHEESE: Ramp = [0x9a6414, 0xd0932a, 0xf2c14a, 0xffdd7a, 0xfff2bd];
const LEAF: Ramp = [0x1f5230, 0x2f7238, 0x5aa34b, 0x93cc64, 0xcdec9a];

const face = (b: Brush, x: number, y: number, skin: Ramp): void => { b.ball(skin, x, y, 6.6, 6.2); b.stamp(); b.line(0x2a1c2c, x - 3, y - 1, x - 3, y); b.line(0x2a1c2c, x + 2, y - 1, x + 2, y); b.stamp(null); };
/** Anyone, standing: what they wear, and what is on their head is up to the caller. */
function person(b: Brush, coat: Ramp, skin: Ramp, arms: number, x = 0): void {
  b.limb(LEATHER, [x - 3, 0], [x - 3, -9], 2.2); b.limb(LEATHER, [x + 3, 0], [x + 3, -9], 2.2); b.stamp();
  b.poly(coat, (at) => (at < x - 1 ? 3 : at < x + 4 ? 2 : 1), x - 7, -26, x + 7, -26, x + 8, -7, x - 8, -7); b.stamp();
  for (const s of [-1, 1]) { b.limb(coat, [x + s * 7, -23], [x + s * 11, -17 - arms], 2.4, 2); b.stamp(); b.ball(skin, x + s * 11.5, -18 - arms, 2); b.stamp(); }
  face(b, x, -31, skin);
}

// ── The Squeaky Boots Cup ───────────────────────────────────────────────────

/** Somebody's best bedding. */
export function pillow(colour: number, variant: number, flat = false): Prop {
  const b = new Brush(44, 30, 22, 22), r = dye(colour), tall = flat ? 3.4 : 7;
  b.ball(r, 0, -tall, 15, tall, (noise2(variant, 1, 261) - 0.5) * 24); b.stamp();
  if (flat) for (let i = 0; i < 9; i++) { const x = (noise2(i, variant, 262) - 0.5) * 34; b.dot(0xffffff, x, -noise2(i, variant, 263) * 9); }
  else { b.line(r[4], -9, -tall - 2, 7, -tall - 3); b.line(r[1], -8, -tall + 3, 9, -tall + 2); }
  b.stamp(null);
  return done(b, 22, 22);
}
/** A hobby horse for whoever has not been trusted with a real one. */
export function hobbyHorse(c: Livery): Prop {
  const b = new Brush(36, 60, 18, 52);
  b.limb(WOOD, [0, 0], [0, -34], 1.6); b.stamp(); b.ball(CREAM, 0, -39, 6, 7); b.ball(CREAM, 8, -37, 6, 4, 20); b.stamp(); b.limb(c.cloth, [-5, -32], [-4, -46], 2.2); b.stamp(); b.dot(0x2a1c2c, 5, -40); b.line(c.trim[2], 2, -34, 11, -40); b.stamp(null);
  return done(b, 18, 52);
}
/** A parent, on the wrong side of the rope. */
export function parent(beat: 0 | 1): Prop {
  const b = new Brush(48, 60, 24, 52), dress = dye(0xb8577a);
  person(b, dress, SKIN, beat * 8 + 4); b.poly(dress, 2, -8, -10, 8, -10, 11, 0, -11, 0); b.stamp(); b.poly(CREAM, 3, -5, -21, 5, -21, 6, -2, -6, -2); b.stamp();
  b.ball(dye(0x65493a), 0, -36, 7, 3.6); b.ball(dye(0x65493a), 0, -41, 3.4); b.stamp(); b.dot(0x7a2a34, 0, -28); b.stamp(null);
  return done(b, 24, 52);
}

// ── The Immovable Cup ───────────────────────────────────────────────────────

export function boulder(variant: number): Prop {
  const b = new Brush(56, 44, 28, 36), j = (n: number): number => (noise2(variant, n, 264) - 0.5) * 7;
  b.poly(SLATE, 1, -20, 0, -23, -10 + j(1), -12, -22 + j(2), 5, -25 + j(3), 20, -14 + j(4), 21, -2, 4, 4); b.stamp();
  b.poly(SLATE, 3, -21, -10 + j(1), -11, -21 + j(2), 4, -23 + j(3), 1, -11, -10, -5); b.poly(SLATE, 2, 1, -11, 4, -23 + j(3), 18, -13 + j(4), 12, -4); b.stamp(null);
  return done(b, 28, 36);
}
export function anvil(): Prop {
  const b = new Brush(44, 40, 22, 32);
  b.ball(WOOD, 0, -5, 9, 6); b.stamp(); b.poly(IRON, 2, -8, -10, 8, -10, 5, -17, 14, -21, 14, -25, -18, -25, -10, -18, -5, -17); b.stamp(); b.line(IRON[4], -16, -25, 13, -25); b.stamp(null);
  return done(b, 22, 32);
}
/** A cart that carried the riders here, and won't be carrying them back. */
export function brokenCart(): Prop {
  const b = new Brush(92, 64, 46, 54), wheel = (x: number, y: number, flat: boolean): void => { b.ball(WOOD, x, y, 12, flat ? 4 : 12, 0, -0.3); b.stamp(); b.ball(LEATHER, x, y, 8, flat ? 2.4 : 8, 0, -0.5); b.stamp(null); b.line(WOOD[3], x - 8, y, x + 8, y); if (!flat) b.line(WOOD[3], x, y - 8, x, y + 8); b.stamp(null); };
  b.poly(WOOD, (_x, y) => (Math.floor((y + 60) / 5) % 2 ? 2 : 3), -34, -34, 26, -22, 26, -4, -34, -16); b.stamp(); b.poly(WOOD, 4, -34, -34, -22, -40, 36, -28, 26, -22); b.stamp(); b.limb(WOOD, [26, -8], [44, 2], 2); b.stamp();
  wheel(-20, -12, false); wheel(24, 2, true);
  return done(b, 46, 54);
}

// ── A Matter of Honour ──────────────────────────────────────────────────────

/** The hat in question, on a cushion, on a post. `gone` is just the cushion. */
export function theHat(gone: boolean, beat: 0 | 1): Prop {
  const b = new Brush(56, 84, 28, 76), plush = dye(0x8a1f3a), felt = dye(0x7a4fb0), plume = dye(0xf08fb0);
  b.poly(CREAM, (x) => (x < -2 ? 3 : 1), -6, 0, 6, 0, 5, -30, -5, -30); b.stamp(); b.poly(CREAM, 3, -9, -30, 9, -30, 9, -34, -9, -34); b.stamp(); b.ball(plush, 0, -37, 12, 4.4); b.stamp(); for (const x of [-12, 12]) { b.ball(GOLD, x, -36, 2); b.stamp(); }
  if (!gone) { b.ball(felt, 0, -43, 15, 3.6); b.stamp(); b.ball(felt, 0, -49, 9, 7); b.stamp(); b.limb(plume, [6, -50], [14, -64 - beat * 2], 3, 1.4); b.limb(plume, [14, -64 - beat * 2], [22, -62 + beat * 2], 2.4, 1); b.stamp(); b.line(GOLD[3], -9, -46, 9, -46); b.stamp(null); }
  return done(b, 28, 76);
}
export function nettles(variant: number, flat = false): Prop {
  const b = new Brush(40, 36, 20, 30);
  for (let i = 0; i < 6; i++) { const x = -13 + i * 5 + noise2(i, variant, 265) * 3, tall = (13 + noise2(i, variant, 266) * 10) * (flat ? 0.35 : 1), lean = flat ? 9 : (noise2(i, variant, 267) - 0.5) * 6; b.limb(LEAF, [x, 0], [x + lean, -tall], 1.2, 0.8, -0.4); for (let k = 1; k < 4; k++) { const px = x + (lean * k) / 3, py = (-tall * k) / 3; b.poly(LEAF, k > 2 ? 3 : 2, px, py, px - 5, py - 1, px - 1, py - 3); b.poly(LEAF, 1, px, py, px + 5, py - 1, px + 1, py - 3); } b.stamp(); }
  return done(b, 20, 30);
}
/** A second: there to hold the coat and look grave. */
export function second(c: Livery, beat: 0 | 1): Prop {
  const b = new Brush(48, 60, 24, 52);
  person(b, dye(0x3b3643), SKIN, beat); b.poly(c.cloth, 2, 7, -20, 15, -20, 17, -5, 9, -4); b.stamp(); b.poly(IRON, 1, -6, -36, 6, -36, 5, -46, -5, -46); b.stamp(); b.poly(IRON, 2, -9, -35, 9, -35, 9, -38, -9, -38); b.stamp();
  return done(b, 24, 52);
}

// ── The Masked Stranger ─────────────────────────────────────────────────────

/** The baker's cart. The baker has just popped out. */
export function bakery(): Prop {
  const b = new Brush(96, 96, 48, 84), cloth = dye(0xd6604a);
  for (const x of [-26, 26]) { b.ball(WOOD, x, -8, 9); b.stamp(); b.ball(LEATHER, x, -8, 5.4, 5.4, 0, -0.4); b.stamp(null); }
  b.poly(WOOD, (x) => (Math.floor((x + 60) / 9) % 2 ? 2 : 3), -38, -34, 38, -34, 38, -10, -38, -10); b.stamp(); for (const x of [-34, 34]) b.limb(WOOD, [x, -34], [x, -62], 1.8); b.stamp();
  for (const [x, y] of [[-24, -37], [-10, -38], [2, -37]] as const) { b.ball(TAN, x, y, 8, 4.4, 0, 0.2); b.stamp(); b.line(TAN[1], x - 3, y - 2, x - 1, y + 1); b.line(TAN[1], x + 1, y - 2, x + 3, y + 1); b.stamp(null); }
  // "Back soon."
  b.poly(CREAM, 3, 12, -50, 32, -50, 32, -37, 12, -37); b.stamp(); b.line(0x776a77, 15, -46, 28, -46); b.line(0x776a77, 15, -42, 24, -42); b.stamp(null);
  for (let i = 0; i < 8; i++) b.poly(i % 2 ? CREAM : cloth, i < 4 ? 3 : 2, -42 + i * 10.5, -60, -31.5 + i * 10.5, -60, -28 + i * 9, -76, -37 + i * 9, -76); b.stamp();
  return done(b, 48, 84);
}
export function flourSack(burst = false): Prop {
  const b = new Brush(40, 40, 20, 32);
  if (burst) { b.ball(CREAM, 0, -3, 15, 4); b.stamp(); b.ball(CREAM, 4, -2, 9, 3, 0, 0.5); b.stamp(null); return done(b, 20, 32); }
  b.ball(CREAM, 0, -10, 10, 11); b.stamp(); b.poly(CREAM, 2, -4, -18, 4, -18, 7, -26, -7, -26); b.stamp(); b.line(LEATHER[2], -4, -19, 4, -19); b.line(TAN[1], -4, -9, 0, -13, 4, -9); b.line(TAN[1], 0, -13, 0, -5); b.stamp(null);
  return done(b, 20, 32);
}
export function lantern(beat: 0 | 1): Prop {
  const b = new Brush(32, 76, 16, 68), flame = beat ? GOLD : STRAW;
  b.limb(IRON, [0, 0], [0, -48], 1.4); b.stamp(); b.poly(IRON, 1, -6, -48, 6, -48, 5, -45, -5, -45); b.stamp(); b.poly(flame, 4, -5, -60, 5, -60, 5, -48, -5, -48); b.stamp(); b.ball(GOLD, 0, -53, 2.4, 3.4 + beat); b.stamp(null); b.poly(IRON, 2, -7, -60, 7, -60, 0, -66); b.stamp();
  return done(b, 16, 68);
}

// ── Trial by Joust ──────────────────────────────────────────────────────────

/** Exhibit A. `cross` is most of the time. */
export function goose(beat: 0 | 1, cross: boolean, flip = false): Prop {
  const b = new Brush(56, 52, 28, 44), s = flip ? -1 : 1, X = (x: number): number => x * s;
  for (const x of [-3, 4]) b.limb(GOLD, [X(x), 0], [X(x), -7], 1.2); b.stamp();
  b.ball(CREAM, X(-2), -12, 13, 7.6, -8 * s); b.stamp(); b.poly(CREAM, 2, X(-13), -14, X(-20), -19 - beat, X(-11), -10); b.stamp();
  if (cross) { b.poly(CREAM, 3, X(-6), -15, X(-15), -31 - beat * 4, X(-5), -28 - beat * 3, X(4), -16); b.stamp(); b.limb(CREAM, [X(8), -15], [X(17), -21 - beat], 3, 2.4); b.stamp(); b.ball(CREAM, X(19), -22 - beat, 3.8); b.stamp(); b.poly(GOLD, 2, X(22), -25 - beat, X(28), -24 - beat, X(22), -23 - beat); b.poly(GOLD, 1, X(22), -21 - beat, X(27), -18 - beat, X(21), -19 - beat); b.stamp(); b.dot(0x191629, X(20), -23 - beat); }
  else { b.limb(CREAM, [X(8), -15], [X(11), -31], 3, 2.4); b.stamp(); b.ball(CREAM, X(12), -33 + beat, 4); b.stamp(); b.poly(GOLD, 2, X(15), -35 + beat, X(22), -32 + beat, X(15), -31 + beat); b.stamp(); b.dot(0x191629, X(13), -34 + beat); }
  b.stamp(null);
  return done(b, 28, 44);
}
export function haystack(flat = false): Prop {
  const b = new Brush(96, 60, 48, 48), tall = flat ? 11 : 28;
  b.ball(STRAW, -20, -tall * 0.3, 20, tall * 0.4); b.ball(STRAW, 20, -tall * 0.3, 20, tall * 0.4); b.ball(STRAW, 0, -tall * 0.45, 26, tall * 0.55); b.stamp();
  for (let i = 0; i < 70; i++) { const x = (noise2(i, 1, 268) - 0.5) * 70, y = -noise2(i, 2, 268) * tall * (1 - (Math.abs(x) / 48) ** 2); b.line(STRAW[i % 4 === 0 ? 4 : i % 2 ? 1 : 3], x, y, x + 3, y + (i % 2 ? 2 : -2)); } b.stamp(null);
  return done(b, 48, 48);
}
/** The magistrate, who was told this would take ten minutes. */
export function magistrate(beat: 0 | 1, up: boolean): Prop {
  const b = new Brush(96, 80, 48, 70), robe = dye(0x8a1f2c), lift = up ? 5 : 0;
  b.poly(robe, (x) => (x < 0 ? 3 : 2), -10, -44 - lift, 10, -44 - lift, 13, -10, -13, -10); b.stamp(); b.poly(CREAM, 3, -4, -44 - lift, 4, -44 - lift, 3, -34 - lift, -3, -34 - lift); b.stamp();
  face(b, 0, -49 - lift, SKIN); for (const [x, y] of [[-6, -46], [6, -46], [-6, -51], [6, -51], [-4, -55], [0, -56], [4, -55]] as const) b.ball(CREAM, x, y - lift, 3.2); b.stamp();
  b.poly(WOOD, (x) => (Math.floor((x + 60) / 12) % 2 ? 2 : 3), -36, -26, 36, -26, 36, 0, -36, 0); b.stamp(); b.poly(WOOD, 4, -39, -31, 39, -31, 39, -26, -39, -26); b.stamp();
  // The gavel, and an empty plate.
  b.limb(robe, [9, -40 - lift], [20, -36 - beat * 7], 2.8, 2.2); b.stamp(); b.limb(WOOD, [20, -36 - beat * 7], [27, -41 - beat * 7], 1.2); b.ball(WOOD, 28, -42 - beat * 7, 4, 3); b.stamp(); b.ball(STEEL, -20, -33, 8, 2.4); b.stamp();
  return done(b, 48, 70);
}
export function farmer(coat: number, beat: 0 | 1): Prop {
  const b = new Brush(52, 64, 24, 54);
  person(b, dye(coat), TAN, beat * 6); b.ball(STRAW, 0, -35, 11, 2.8); b.stamp(); b.ball(STRAW, 0, -38, 6, 4); b.stamp();
  b.limb(WOOD, [13, 2], [13, -44], 1.2); b.limb(IRON, [9, -45], [9, -52], 0.9); b.limb(IRON, [17, -45], [17, -52], 0.9); b.limb(IRON, [9, -45], [17, -45], 0.9); b.limb(IRON, [13, -45], [13, -52], 0.9); b.stamp();
  return done(b, 24, 54);
}

// ── A Neighbourly Disagreement ──────────────────────────────────────────────

export function cabbage(variant: number, squashed = false): Prop {
  const b = new Brush(32, 24, 16, 18), t = squashed ? 0.4 : 1;
  b.ball(LEAF, -5, -4 * t, 6, 4.4 * t); b.ball(LEAF, 5, -4 * t, 6, 4.4 * t); b.stamp(); b.ball(LEAF, 0, -7 * t, 6, 5.6 * t, 0, 0.35); b.stamp(); b.line(LEAF[4], -3, -9 * t, 2, -6 * t); b.line(LEAF[1], 3 + (variant % 2), -9 * t, 1, -4 * t); b.stamp(null);
  return done(b, 16, 18);
}
/** A cottage with somebody at the window having an opinion. */
export function cottage(door: number, beat: 0 | 1, skin: 0 | 1): Prop {
  const b = new Brush(128, 124, 64, 112), wall: Ramp = [0x8a7a5c, 0xc4b592, 0xeadfc4, 0xf7efdc, 0xffffff], paint = dye(door);
  b.poly(wall, 3, -42, -44, 22, -44, 22, 0, -42, 0); b.poly(wall, 1, 22, -44, 46, -56, 46, -10, 22, 0); b.stamp();
  for (const x of [-42, -14, 19]) b.poly(WOOD, 1, x, -44, x + 3, -44, x + 3, 0, x, 0); b.poly(WOOD, 1, -42, -24, 22, -24, 22, -21, -42, -21); b.stamp(null);
  b.poly(paint, 2, -4, -34, 11, -34, 11, 0, -4, 0); b.stamp(); b.ball(GOLD, 8, -16, 1.4); b.stamp(null);
  b.poly(IRON, 0, -36, -41, -18, -41, -18, -26, -36, -26); b.stamp(); face(b, -27, -32, skin ? TAN : SKIN); b.ball(CREAM, -27, -37, 7, 3.4); b.stamp(); b.limb(paint, [-22, -27], [-13, -30 - beat * 6], 2, 1.6); b.ball(skin ? TAN : SKIN, -12, -31 - beat * 6, 2.2); b.stamp();
  b.poly(STRAW, (x) => (x < -20 ? 3 : 2), -50, -40, 26, -40, 14, -84, -36, -84); b.poly(STRAW, 1, 26, -40, 54, -54, 34, -92, 14, -84); b.poly(STRAW, 3, -36, -84, 14, -84, 34, -92, -14, -92); b.stamp();
  for (let i = 0; i < 40; i++) { const x = -44 + noise2(i, 1, 269) * 66, y = -44 - noise2(i, 2, 269) * 36; b.line(STRAW[i % 2 ? 1 : 4], x, y, x - 1, y + 6); } b.stamp(null);
  b.poly(SLATE, 2, -30, -84, -18, -84, -18, -104, -30, -104); b.stamp(); b.poly(SLATE, 4, -32, -108, -16, -108, -16, -103, -32, -103); b.stamp();
  return done(b, 64, 112);
}
/** The washing, bloomers included. It has been here since Tuesday and is part of the dispute. */
export function washing(beat: 0 | 1): Prop {
  const b = new Brush(116, 64, 58, 54), sw = beat * 2 - 1;
  for (const x of [-46, 46]) b.limb(WOOD, [x, 0], [x, -44], 1.6); b.stamp(); b.line(CREAM[1], -46, -43, 0, -39, 46, -43); b.stamp(null);
  b.poly(CREAM, 3, -40, -42, -16, -41, -15 + sw, -29, -20 + sw, -22, -26, -30, -33 + sw, -22, -40 + sw, -28); b.stamp();
  b.poly(dye(0xd6604a), 2, -10, -40, 12, -40, 18 + sw, -34, 12 + sw, -31, 11 + sw, -18, -9 + sw, -18, -10 + sw, -31, -16 + sw, -34); b.stamp();
  b.poly(dye(0xa9c8ee), 3, 20, -41, 40, -42, 40 + sw, -16, 20 + sw, -15); b.stamp(); b.line(0x5a7fb0, 21, -34, 40, -35); b.line(0x5a7fb0, 21, -26, 40, -27); b.stamp(null);
  return done(b, 58, 54);
}

// ── The Clash of Banners ────────────────────────────────────────────────────

export function drum(c: Livery, state: 'whole' | 'burst'): Prop {
  const b = new Brush(48, 48, 24, 38);
  b.poly(c.cloth, (x) => (x < -4 ? 3 : x < 7 ? 2 : 1), -15, -19, 15, -19, 15, -3, 9, 1, -9, 1, -15, -3); b.stamp();
  for (let i = 0; i < 4; i++) b.line(c.trim[3], -14 + i * 7, -17, -10 + i * 7, -2, -7 + i * 7, -17); b.stamp(null);
  b.ball(GOLD, 0, -18, 16, 6, 0, -0.2); b.stamp(); b.ball(CREAM, 0, -19, 13.6, 4.6, 0, 0.3); b.stamp(null);
  if (state === 'burst') { b.ball(IRON, 0, -19, 9, 3.2, 0, -0.9); b.stamp(null); for (const [x, y] of [[-8, -25], [0, -27], [8, -24]] as const) { b.poly(CREAM, 3, x - 3, -20, x + 3, -20, x, y); b.stamp(); } }
  return done(b, 24, 38);
}
export function drummer(c: Livery, beat: 0 | 1): Prop {
  const b = new Brush(56, 64, 28, 54);
  person(b, c.cloth, SKIN, beat ? 2 : -4); b.line(c.trim[3], -6, -25, 6, -9); b.stamp(null);
  b.poly(c.trim, 2, -9, -17, 9, -17, 8, -6, -8, -6); b.stamp(); b.ball(CREAM, 0, -17, 9, 3); b.stamp(); b.limb(WOOD, [-11, -18 - beat * 2], [-3, -20 + beat * 4], 0.8); b.limb(WOOD, [11, -18 - beat * 2], [3, -18 - beat * 4], 0.8); b.stamp();
  b.poly(c.cloth, 2, -7, -35, 7, -35, 6, -48, -6, -48); b.stamp(); b.ball(c.trim, 0, -50, 3); b.stamp();
  return done(b, 28, 54);
}
/** A squire ironing, against the clock. */
export function ironing(c: Livery, beat: 0 | 1): Prop {
  const b = new Brush(80, 64, 40, 54);
  person(b, dye(0x7d5a48), SKIN, -4, -4); b.ball(dye(0xc0803a), -4, -36, 7, 3.6); b.stamp();
  b.limb(WOOD, [-18, 0], [16, -17], 1.4); b.limb(WOOD, [18, 0], [-14, -17], 1.4); b.stamp(); b.poly(c.cloth, 3, -28, -20, 28, -20, 30, -16, -30, -16); b.stamp(); b.poly(c.cloth, 2, 12, -17, 28, -17, 28, -3, 20, -7, 12, -3); b.stamp(); b.line(c.trim[3], 20, -16, 20, -8); b.stamp(null);
  b.poly(IRON, 2, -4 + beat * 12, -21, 10 + beat * 12, -21, 6 + beat * 12, -27, -4 + beat * 12, -27); b.stamp();
  return done(b, 40, 54);
}

// ── The Cheese Round ────────────────────────────────────────────────────────

/** A whole cheese: on its side, or a stack of them. */
export function cheeseWheel(kind: 'edge' | 'stack' | 'wedge', melted = false): Prop {
  const b = new Brush(56, 64, 28, 54), rind = dye(0xd6604a);
  if (kind === 'edge') { b.ball(rind, 3, -16, 16); b.stamp(); b.ball(CHEESE, -1, -16, 14, 15); b.stamp(); for (const [x, y] of [[-6, -20], [3, -11], [2, -23]] as const) b.ball(CHEESE, x, y, 2.6, 2.6, 0, -1.2); b.stamp(null); }
  if (kind === 'wedge') { b.poly(CHEESE, 2, -18, -14, 14, -10, 14, 2, -18, -2); b.stamp(); b.poly(CHEESE, 4, -18, -14, 14, -10, 10, -20); b.stamp(); for (const x of [-10, 1, 8]) b.ball(CHEESE, x, -6, 2.4, 2.4, 0, -1.2); b.stamp(null); }
  if (kind === 'stack') for (let i = 0; i < (melted ? 1 : 3); i++) { const y = -i * 11, x = (i % 2) * 2; b.poly(i % 2 ? rind : CHEESE, (at) => (at < -5 ? 3 : at < 7 ? 2 : 1), x - 17, y - 11, x + 17, y - 11, x + 17, y - 2, x + 10, y + 2, x - 10, y + 2, x - 17, y - 2); b.stamp(); b.ball(i % 2 ? rind : CHEESE, x, y - 11, 17, 5.4, 0, 0.35); b.stamp(); }
  return done(b, 28, 54);
}
/** Supplier to the event. */
export function cow(beat: 0 | 1, flip = false): Prop {
  const b = new Brush(92, 72, 46, 60), s = flip ? -1 : 1, X = (x: number): number => x * s, hide: Ramp = [0x6a5a58, 0xb9a99c, 0xf0e4d2, 0xfff8ec, 0xffffff], patch: Ramp = [0x2a1c1c, 0x4a302a, 0x6e4638, 0x8f6048, 0xb98a68];
  for (const x of [-14, 16]) b.limb(hide, [X(x), -18], [X(x), -2], 3, 2.6, -0.4); b.stamp();
  b.limb(hide, [X(-24), -34], [X(-28 - beat), -14], 1.2); b.ball(patch, X(-28 - beat), -13, 2.4, 3); b.stamp();
  b.ball(hide, 0, -28, 25, 13); b.ball(patch, X(-9), -33, 10, 7); b.ball(patch, X(12), -24, 7, 6); b.stamp(); b.ball(dye(0xf0a3a3), X(-9), -15, 6, 4); b.stamp();
  for (const x of [-19, 11]) b.limb(hide, [X(x), -18], [X(x), 0], 3.2, 2.8); b.stamp();
  const y = -38 + beat; b.ball(hide, X(27), y, 9, 8); b.ball(patch, X(24), y - 4, 5, 4); b.stamp(); b.ball(dye(0xf0a3a3), X(34), y + 4, 6, 5); b.stamp(); for (const x of [21, 30]) { b.limb(CREAM, [X(x), y - 7], [X(x + 1), y - 13], 1.6, 0.8); b.stamp(); }
  b.dot(0x191629, X(29), y - 1); b.dot(0x191629, X(29), y - 2); b.dot(0x8a3f55, X(36), y + 3); b.stamp(null);
  return done(b, 46, 60);
}
