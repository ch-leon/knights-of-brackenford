// src/art/knights/iso/fieldProps.ts — what the odder competitions leave lying about: pigs, roses, a
// duke, a banquet, boats and an ogre's belongings. The riders' own size, like dressing.ts.
import { dye } from '../../../labs/art/chibi/ink';
import { noise2 } from '../../pixel';
import { Brush, type Vec } from '../brush';
import { CREAM, GOLD, IRON, LEATHER, SKIN, STEEL, TAN, WOOD, type Livery, type Ramp } from '../palette';
import type { Prop } from './dressing';

/** Clothes nobody's house wears: finery, liveried staff and the like. */
export const silk = (cloth: number, trim: number): Livery => ({ cloth: dye(cloth), trim: dye(trim) });

export const PIG: Ramp = [0x8a3f55, 0xc96f7d, 0xf0a3a3, 0xffc6bd, 0xffe5dc];
const MUDDY: Ramp = [0x3a2219, 0x5c3a24, 0x7a5030, 0x946640, 0xb98a5c];
const STRAW: Ramp = [0x7a5620, 0xb8892f, 0xe0b94c, 0xf3d777, 0xfff0b0];
const HEDGE: Ramp = [0x16402a, 0x23602f, 0x357f38, 0x55a046, 0x86c65f];
const ROSES = [0xd6304a, 0xf08fb0, 0xfff1e6] as const;
const PIE: Ramp = [0x7a451f, 0xb06a2c, 0xd9984a, 0xf0bf74, 0xffe1a6];

const done = (b: Brush, x: number, y: number): Prop => ({ buf: b.out, x, y });

// ── The Pig Fair ────────────────────────────────────────────────────────────

export const PIG_POSES = ['stand', 'root', 'sit', 'hop'] as const;
export type PigPose = (typeof PIG_POSES)[number];
/** A pig, seen side-on and slightly from above. `flip` has it face left. `beat` flicks its ears and tail. */
export function pig(pose: PigPose, beat: 0 | 1, flip = false, muddy = false): Prop {
  const b = new Brush(52, 44, 26, 36), s = flip ? -1 : 1, up = pose === 'hop' ? 6 + beat * 3 : 0, rump = pose === 'sit' ? 4 : 0, X = (x: number): number => x * s;
  const legs = (xs: readonly number[], lift: number): void => { for (const x of xs) b.limb(PIG, [X(x), -7 - up], [X(x + (pose === 'hop' ? (x > 0 ? 3 : -3) : 0)), -lift - up], 2.2, 1.8, -0.3); b.stamp(); };
  legs(pose === 'sit' ? [6] : [-6, 8], 1);
  b.limb(PIG, [X(-13), -13 - up + rump], [X(-16), -15 - up + rump - beat * 2], 1.1, 0.9); b.stamp();
  b.ball(PIG, 0, -12 - up + rump * 0.5, 14, 8.6, pose === 'sit' ? -14 * s : 0);
  if (muddy) { b.ball(MUDDY, X(-4), -8 - up + rump * 0.5, 9, 4.4); b.ball(MUDDY, X(5), -15 - up, 3.4, 2.4); }
  b.stamp();
  legs(pose === 'sit' ? [9, -9] : [-9, 5], 0);
  const hx = 14, hy = (pose === 'root' ? -6 - beat : -16) - up;
  b.ball(PIG, X(hx), hy, 6.8, 6.2); b.stamp();
  b.poly(PIG, 1, X(hx - 4), hy - 4, X(hx - 5 - beat), hy - 11 + beat * 2, X(hx + 1), hy - 6); b.poly(PIG, 2, X(hx + 1), hy - 5, X(hx + 3 + beat), hy - 11 + beat, X(hx + 5), hy - 4); b.stamp();
  b.ball(PIG, X(hx + 6), hy + 1, 2.8, 2.6, 0, 0.3); b.stamp();
  b.dot(0x8a3f55, X(hx + 7), hy + 0.5); b.dot(0x8a3f55, X(hx + 5), hy + 0.5); b.dot(0x2a1c2c, X(hx + 2), hy - 2); b.dot(0x2a1c2c, X(hx + 2), hy - 1); b.stamp(null);
  return done(b, 26, 36);
}

export function haybale(): Prop {
  const b = new Brush(44, 36, 22, 28);
  b.poly(STRAW, 2, -17, -13, 1, -4, 1, 8, -17, -1); b.poly(STRAW, 1, 1, -4, 17, -12, 17, 0, 1, 8); b.poly(STRAW, 3, -17, -13, -1, -21, 17, -12, 1, -4); b.stamp();
  for (let i = 0; i < 34; i++) { const x = (noise2(i, 1, 231) - 0.5) * 30, y = -12 + noise2(i, 2, 231) * 14; b.line(STRAW[i % 3 ? 1 : 4], x, y, x + 3, y + (x < 0 ? 1 : -1)); }
  b.line(LEATHER[1], -8, -17, 10, -8, 10, 3); b.line(LEATHER[1], -11, -10, -11, 2); b.stamp(null);
  return done(b, 22, 28);
}

/** The pie stall. By noon it has run out. */
export function pieStall(c: Livery): Prop {
  const b = new Brush(84, 88, 42, 76);
  for (const x of [-30, 30]) b.limb(WOOD, [x, 0], [x, -52], 2); b.stamp();
  b.poly(WOOD, (x) => (Math.floor((x + 60) / 8) % 2 ? 2 : 1), -33, -22, 33, -22, 33, 0, -33, 0); b.stamp();
  b.poly(WOOD, 4, -36, -27, 36, -27, 36, -22, -36, -22); b.stamp();
  for (const x of [-24, -10, 16]) { b.ball(PIE, x, -30, 6, 3.6); b.stamp(); b.line(PIE[0], x - 2, -31, x + 2, -31); b.stamp(null); }
  for (let i = 0; i < 8; i++) b.poly(i % 2 ? CREAM : c.cloth, i < 4 ? 3 : 2, -36 + i * 9, -56, -27 + i * 9, -56, -24 + i * 8, -70, -32 + i * 8, -70);
  b.stamp();
  for (let i = 0; i < 8; i++) b.poly(i % 2 ? CREAM : c.cloth, 1, -36 + i * 9, -56, -27 + i * 9, -56, -31.5 + i * 9, -50); b.stamp();
  return done(b, 42, 76);
}

// ── The garden party ────────────────────────────────────────────────────────

/** A clump of roses, knee-high to a horse. `flat` is how it looks once somebody has been in it. */
export function roses(variant: number, flat = false): Prop {
  const b = new Brush(56, 36, 28, 28), tall = flat ? 0.45 : 1;
  for (const [x, y, r] of [[-13, -6, 9], [12, -6, 9], [0, -10, 11]] as const) b.ball(HEDGE, x, y * tall, r, r * 0.78 * tall);
  b.stamp();
  for (let i = 0; i < (flat ? 5 : 11); i++) {
    const x = (noise2(i, variant, 241) - 0.5) * 38, y = (-4 - noise2(i, variant, 242) * 12 * (1 - Math.abs(x) / 40)) * tall, c = ROSES[Math.floor(noise2(i, variant, 243) * 3)]!;
    b.dot(c, x, y); b.dot(c, x + 1, y); b.dot(c, x, y - 1); b.dot(0xffffff, x + 1, y - 1); b.dot(0x8f1d33, x + 1, y + 1);
  }
  b.stamp(null);
  return done(b, 28, 28);
}

/** Clipped into a ball, a spiral or, on request, a goose. */
export function topiary(kind: 'balls' | 'cone' | 'goose'): Prop {
  const b = new Brush(56, 84, 28, 76);
  b.poly(CREAM, (x) => (x < -2 ? 3 : x < 5 ? 2 : 1), -9, -12, 9, -12, 7, 0, -7, 0); b.stamp(); b.poly(CREAM, 3, -11, -15, 11, -15, 11, -11, -11, -11); b.stamp();
  b.limb(WOOD, [0, -14], [0, -24], 1.8); b.stamp();
  if (kind === 'balls') { b.ball(HEDGE, 0, -30, 12); b.stamp(); b.ball(HEDGE, 0, -48, 9); b.stamp(); b.ball(HEDGE, 0, -61, 6); b.stamp(); }
  else if (kind === 'cone') { b.poly(HEDGE, (x, y) => (x < y * 0.05 - 2 ? 3 : x < 4 ? 2 : 1), -13, -18, 13, -18, 1, -66, -1, -66); b.stamp(); for (let i = 0; i < 4; i++) b.line(HEDGE[0], -11 + i * 2.4, -24 - i * 11, 11 - i * 2.8, -28 - i * 11); b.stamp(null); }
  else { b.ball(HEDGE, -2, -30, 15, 10); b.poly(HEDGE, 1, -15, -34, -24, -42, -10, -39); b.limb(HEDGE, [9, -34], [13, -56], 4.4, 3.4); b.ball(HEDGE, 14, -58, 5.4, 4.8); b.poly(HEDGE, 3, 18, -60, 26, -57, 18, -55); b.stamp(); }
  return done(b, 28, 76);
}

/** A little table with a cloth, a cake and a parasol nobody needs. */
export function parasol(c: Livery): Prop {
  const b = new Brush(64, 84, 32, 74);
  b.limb(WOOD, [0, 0], [0, -58], 1.6); b.stamp();
  b.poly(CREAM, (x) => (x < -4 ? 3 : x < 9 ? 2 : 1), -17, -18, 17, -18, 15, -2, -15, -2); b.stamp(); b.ball(CREAM, 0, -19, 18, 5, 0, 0.4); b.stamp();
  b.ball(dye(0xf08fb0), -7, -23, 5, 3.4); b.stamp(); b.dot(0xd6304a, -7, -27); b.stamp(null); b.ball(STEEL, 8, -23, 2.4, 3); b.stamp();
  for (let i = 0; i < 6; i++) b.poly(i % 2 ? CREAM : c.cloth, i < 2 ? 3 : i < 4 ? 2 : 1, -27 + i * 9, -48, -18 + i * 9, -48, 0, -66); b.stamp();
  b.ball(GOLD, 0, -67, 2); b.stamp();
  return done(b, 32, 74);
}

const FACE = (b: Brush, x: number, y: number, skin: Ramp, shut: boolean): void => {
  b.ball(skin, x, y, 6.6, 6.2); b.stamp();
  if (shut) { b.line(0x2a1c2c, x - 4, y, x - 2, y); b.line(0x2a1c2c, x + 1, y, x + 3, y); } else { b.line(0x2a1c2c, x - 3, y - 1, x - 3, y); b.line(0x2a1c2c, x + 2, y - 1, x + 2, y); }
  b.stamp(null);
};
const ERMINE = (b: Brush, x: number, y: number, w: number): void => { b.poly(CREAM, 3, x - w, y - 2, x + w, y - 2, x + w + 1, y + 3, x - w - 1, y + 3); b.stamp(); for (let i = -w + 2; i < w; i += 4) b.dot(0x2a1c2c, x + i, y + (i & 1)); b.stamp(null); };
const ROBE = dye(0x6b3aa0);

/** His Grace, upright and enjoying himself, or not. */
export function duke(beat: 0 | 1, fainted: boolean): Prop {
  const b = new Brush(84, 72, 42, 60);
  // The footman who is paid to stand behind him.
  const footman = (x: number, lean: number): void => {
    const coat = dye(0x2f6b78);
    b.limb(CREAM, [x - 3, 0], [x - 3, -9], 2); b.limb(CREAM, [x + 3, 0], [x + 3, -9], 2); b.stamp(); b.poly(coat, (at) => (at < x ? 3 : 2), x - 6 + lean, -26, x + 6 + lean, -26, x + 6, -8, x - 6, -8); b.stamp();
    FACE(b, x + lean, -31, TAN, false); b.ball(CREAM, x + lean, -36, 7, 3.4); b.stamp();
  };
  if (!fainted) {
    footman(18, 0);
    b.poly(ROBE, (x) => (x < -6 ? 3 : x < 5 ? 2 : 1), -9, -30, 7, -30, 14, 0, -16, 0); b.stamp(); b.ball(ROBE, -1, -15, 12, 11); b.stamp();
    ERMINE(b, -1, -28, 9); b.poly(CREAM, 2, -17, -3, 15, -3, 15, 1, -17, 1); b.stamp();
    b.limb(ROBE, [-10, -25], [-17, -23 - beat * 7], 3, 2.6); b.stamp(); b.ball(SKIN, -18, -25 - beat * 7, 2.2); b.stamp(); b.poly(GOLD, 3, -21, -32 - beat * 7, -15, -32 - beat * 7, -17, -27 - beat * 7, -19, -27 - beat * 7); b.stamp();
    FACE(b, -1, -36, SKIN, false); b.line(0x9a5f2e, -4, -33, 1, -33); b.stamp(null);
    b.poly(GOLD, 3, -7, -40, 5, -40, 6, -47, 2, -43, -1, -48, -4, -43, -8, -47); b.stamp();
  } else {
    // Flat out in the footman's arms, crown rolling off, one shoe in the air.
    footman(22, -3);
    b.poly(ROBE, (_x, y) => (y < -12 ? 3 : y < -5 ? 2 : 1), -22, -4, -16, -14, 6, -20, 14, -12, 10, -2, -18, 0); b.stamp(); b.ball(ROBE, -4, -13, 11, 8); b.stamp();
    b.limb(CREAM, [-18, -8], [-28, -15 - beat * 2], 2.2); b.stamp(); b.limb(LEATHER, [-28, -15 - beat * 2], [-30, -20 - beat * 2], 2.6, 2); b.stamp();
    FACE(b, 13, -19, SKIN, true); b.ball(SKIN, 9, -16, 1, 1.2); b.stamp();
    b.limb(ROBE, [2, -17], [-3, -1], 2.8, 2.2); b.stamp();
    b.poly(GOLD, 3, 28, -1, 38, -1, 39, -8, 35, -4, 33, -9, 31, -4, 27, -8); b.stamp();
  }
  return done(b, 42, 60);
}

// ── The Grand Tourney ───────────────────────────────────────────────────────

/** Someone paid by the note. */
export function trumpeter(c: Livery, beat: 0 | 1): Prop {
  const b = new Brush(60, 60, 34, 52), up = beat * 3;
  b.limb(LEATHER, [-3, 0], [-3, -9], 2.2); b.limb(LEATHER, [3, 0], [3, -9], 2.2); b.stamp();
  b.poly(c.cloth, (x) => (x < 0 ? 3 : 2), -7, -26, 7, -26, 8, -8, -8, -8); b.stamp(); b.line(c.trim[3], 0, -25, 0, -9); b.stamp(null);
  FACE(b, 0, -31, SKIN, beat === 1); b.ball(c.cloth, 1, -36, 7.4, 3.4); b.stamp(); b.limb(c.trim, [5, -38], [11, -44], 1.6, 0.8); b.stamp();
  b.poly(c.cloth, 2, -11, -29 - up, -22, -31 - up, -21, -18 - up, -16, -21 - up, -12, -16 - up); b.stamp();
  b.limb(GOLD, [-5, -29], [-25, -33 - up], 1.2); b.poly(GOLD, 3, -24, -34 - up, -31, -39 - up, -32, -30 - up, -24, -31 - up); b.stamp();
  b.limb(c.cloth, [-5, -23], [-13, -29 - up * 0.5], 2.4, 1.8); b.stamp();
  return done(b, 34, 52);
}

/** The King and Queen, from the lap up, for the front of the royal box. */
export function royals(beat: 0 | 1): Prop {
  const b = new Brush(64, 52, 32, 44);
  for (const [x, robe, hair] of [[-13, dye(0xb3233f), 0xd9d2c4], [13, dye(0x2f4fb4), 0xc0803a]] as const) {
    b.poly(WOOD, 1, x - 11, -34, x + 11, -34, x + 11, 0, x - 11, 0); b.stamp(); b.ball(GOLD, x - 10, -35, 2); b.ball(GOLD, x + 10, -35, 2); b.stamp();
    b.poly(robe, (at) => (at < x ? 3 : 2), x - 8, -16, x + 8, -16, x + 9, 0, x - 9, 0); b.stamp(); ERMINE(b, x, -15, 7);
    FACE(b, x, -23, SKIN, false);
    if (x < 0) { b.ball(CREAM, x, -19, 5, 3); b.stamp(); } else { b.line(hair, x - 6, -26, x - 7, -17); b.line(hair, x + 6, -26, x + 7, -17); b.line(hair, x + 7, -26, x + 8, -17); b.stamp(null); }
    b.poly(GOLD, 3, x - 6, -27, x + 6, -27, x + 7, -34, x + 3, -30, x, -35, x - 3, -30, x - 7, -34); b.stamp();
    // One of them is waving. The other is eating.
    if (x > 0) { b.limb(robe, [x + 7, -12], [x + 12, -20 - beat * 4], 2, 1.6); b.ball(SKIN, x + 12, -23 - beat * 4, 2); b.stamp(); } else { b.ball(PIE, x - 5, -10 - beat * 6, 4, 2.8); b.stamp(); }
  }
  return done(b, 32, 44);
}

/** Things to eat off the royal table, or what is left of them. */
export function dish(kind: 'pie' | 'jelly' | 'boar' | 'cake', beat: 0 | 1 = 0): Prop {
  const b = new Brush(48, 48, 24, 42), wob = beat ? 1.5 : -0.5;
  if (kind !== 'cake') { b.ball(STEEL, 0, -1, 13, 3.4); b.stamp(); }
  if (kind === 'pie') { b.poly(PIE, 1, -10, -7, 10, -7, 8, -1, -8, -1); b.stamp(); b.ball(PIE, 0, -8, 11, 4.4, 0, 0.3); b.stamp(); b.line(PIE[0], -4, -9, 4, -9); b.line(PIE[0], 0, -11, 0, -7); b.stamp(null); }
  if (kind === 'jelly') { const j = dye(0x45b86a); b.poly(j, (x) => (x < -2 ? 3 : 2), -9, -2, 9, -2, 7 + wob, -12, -7 + wob, -12); b.ball(j, wob, -12, 7.4, 4.4, 0, 0.3); b.stamp(); b.ball(dye(0xd6304a), wob * 1.6, -17, 2); b.stamp(); }
  if (kind === 'boar') { b.ball(PIE, -2, -7, 12, 6.4); b.ball(PIE, 10, -8, 5.4, 5); b.stamp(); b.ball(dye(0xcf3730), 16, -7, 2.8); b.stamp(); b.limb(PIE, [-10, -4], [-15, -2], 2, 1.4); b.stamp(); }
  if (kind === 'cake') for (const [y, r] of [[0, 15], [-9, 11], [-18, 7]] as const) { b.poly(CREAM, (x) => (x < -3 ? 3 : 2), -r, y - 8, r, y - 8, r, y - 1, -r, y - 1); b.ball(CREAM, 0, y - 1, r, 2.6); b.stamp(); b.ball(dye(0xf08fb0), 0, y - 9, r, 2.8, 0, 0.3); for (let x = -r + 2; x < r; x += 5) b.limb(dye(0xf08fb0), [x, y - 8], [x, y - 5], 1.4, 1); b.stamp(); }
  if (kind === 'cake') { b.ball(GOLD, 0, -32, 2.6); b.stamp(); }
  return done(b, 24, 42);
}

// ── The bridges ─────────────────────────────────────────────────────────────

/** A rowing boat, lying along the river. The people in it are the field's to add, at `seats`. */
export function boat(paint: number): Prop & { seats: readonly Vec[] } {
  const b = new Brush(120, 72, 60, 36), hull = dye(paint);
  // Along the river is down and to the left on screen.
  b.poly(hull, 1, 40, -24, 46, -14, -22, 21, -40, 21, -44, 14); b.stamp();
  b.poly(hull, 3, 38, -25, 48, -26, 47, -17, -22, 17, -42, 20, -40, 11, -28, 4); b.stamp();
  b.poly(WOOD, 1, 34, -20, 42, -20, 40, -15, -23, 14, -35, 16, -33, 10); b.stamp();
  for (const x of [-16, 6, 26]) { b.poly(WOOD, 3, x - 8, 3 - x * 0.5, x - 3, 0.5 - x * 0.5, x + 5, 4 - x * 0.5, x, 6.5 - x * 0.5); b.stamp(); }
  return { ...done(b, 60, 36), seats: [[24, -8], [6, 1], [-14, 11]] };
}

export function duck(beat: 0 | 1, flip = false): Prop {
  const b = new Brush(24, 20, 12, 15), s = flip ? -1 : 1, bob = beat;
  b.ball(CREAM, -1 * s, -4 + bob, 6.4, 3.8); b.stamp(); b.ball(dye(0x2f7a45), 5 * s, -9 + bob, 3); b.stamp(); b.poly(GOLD, 2, 7 * s, -10 + bob, 11 * s, -8 + bob, 7 * s, -7 + bob); b.stamp(); b.dot(0x191629, 6 * s, -10 + bob); b.stamp(null);
  return done(b, 12, 15);
}

/** The ogre's toll booth: shut, with a note on the door. */
export function tollBooth(): Prop {
  const b = new Brush(92, 124, 46, 110);
  b.poly(WOOD, (x) => (Math.floor((x + 60) / 7) % 2 ? 2 : 3), -28, -62, 14, -62, 14, 0, -28, 0); b.poly(WOOD, 1, 14, -62, 30, -70, 30, -8, 14, 0); b.stamp();
  b.poly(STRAW, (x) => (x < 0 ? 3 : 2), -36, -58, 18, -58, 8, -92, -22, -92); b.poly(STRAW, 1, 18, -58, 36, -67, 18, -96, 8, -92); b.stamp();
  for (let i = 0; i < 22; i++) { const x = -30 + noise2(i, 1, 251) * 46, y = -62 - noise2(i, 2, 251) * 26; b.line(STRAW[i % 2 ? 1 : 4], x, y, x - 1, y + 5); } b.stamp(null);
  // An ogre-sized door, with a note pinned at an ogre's eye level.
  b.poly(LEATHER, 2, -20, -52, 4, -52, 4, 0, -20, 0); b.stamp(); b.ball(IRON, 0, -24, 1.8); b.stamp(); b.poly(CREAM, 3, -15, -46, -3, -47, -2, -34, -14, -33); b.stamp(); for (const y of [-43, -40, -37]) b.line(0x776a77, -12, y, -5, y); b.stamp(null);
  return done(b, 46, 110);
}

/** His slippers, left out to dry. One would do for a bath. */
export function slipper(): Prop {
  const b = new Brush(52, 40, 26, 32), s = dye(0x7d9a3a);
  b.poly(s, 1, -20, 0, -20, -8, 18, -8, 20, 0); b.ball(s, 9, -7, 13, 10); b.stamp(); b.ball(LEATHER, -8, -10, 11, 4.4, 0, -0.5); b.stamp(); b.ball(CREAM, 15, -17, 4.4); b.stamp();
  return done(b, 26, 32);
}
