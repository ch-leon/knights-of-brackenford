// src/art/knights/treasures.ts — the odd things quests bring home, as pictures for a peg. About 40 across, with the light from the top left.
// Only here: nobody carries one where you could see it from the stands.
import type { Brush } from './brush';
import { drawShield, trimmed } from './gear';
import { CREAM, FUR, GOLD, IRON, LEATHER, STEEL, WOOD, type Livery, type Ramp } from './palette';

type Made = 1 | 2 | undefined;
type Paint = (b: Brush, made: Made, c: Livery) => void;
const lit = (x: number): 1 | 2 | 3 => (x < -4 ? 3 : x < 5 ? 2 : 1);
const FEATHER: Ramp = [0x4a2d3a, 0x8a4f45, 0xc98a5a, 0xf0c98c, 0xfff3d6];

export const TREASURES: Readonly<Record<string, Paint>> = {
  helm(b, made, c) {
    // One feather is a griffin's. The other two are there so that it doesn't look lonely.
    for (const [x, tip, r] of [[-3, -12, 2.6], [1, -17, 3.2], [5, -12, 2.6]] as const) { b.limb(FEATHER, [x, -4], [x * 2.2 - 3, tip], 1.4, r); b.stamp(); b.line(FEATHER[1], x, -4, x * 2.2 - 3, tip); b.stamp(null); }
    b.poly(STEEL, lit, -10, 3, -9, -4, -4, -8, 4, -8, 9, -4, 10, 3, 9, 14, 3, 18, -3, 18, -9, 14); b.stamp();
    b.poly(IRON, 0, -8, 3, -1, 4, -1, 6, -8, 5); b.poly(IRON, 0, 8, 3, 1, 4, 1, 6, 8, 5); b.line(STEEL[4], 0, -8, 0, 17);
    for (const y of [9, 12, 15]) { b.dot(IRON[0], 4, y); b.dot(IRON[0], 6, y); }
    b.stamp(null);
    if (made) trimmed(b, c, made, [-5, -4], [-10, 3, 10, 3], [-9, 14, -3, 18, 3, 18, 9, 14]);
  },
  sword(b, made, c) {
    b.at(-9, 11, -50, () => {
      // Lord Pellam's best one is straight.
      b.poly(STEEL, (_x, y) => (y < 0 ? 4 : 2), 4, -2.4, 22, -3.4, 32, -5.6, 37, -8, 34, -2, 22, 1.2, 4, 2.4); b.stamp();
      b.line(STEEL[1], 6, 0, 22, -1.2, 31, -4); b.stamp(null);
      b.limb(GOLD, [3, -7], [3, 7], 1.7); b.stamp(); b.limb(LEATHER, [1, 0], [-7, 0], 1.7); b.stamp(); b.ball(GOLD, -9, 0, 3); b.stamp();
      if (made) trimmed(b, c, made, [16, -2], [3, -7, 3, 7], [6, -2, 6, 2]);
    });
  },
  chalice(b, made, c) {
    b.limb(GOLD, [0, 3], [0, 14], 1.8); b.stamp(); b.ball(GOLD, 0, 7, 3.4, 2.4); b.stamp();
    b.poly(GOLD, lit, -8, 17, -3, 13, 3, 13, 8, 17); b.stamp();
    b.poly(GOLD, (x) => (x < -5 ? 4 : x < 1 ? 3 : x < 6 ? 2 : 1), -10, -12, 10, -12, 9, -3, 4, 3, -4, 3, -9, -3); b.stamp();
    b.ball(GOLD, 0, -12, 10, 2.4, 0, -0.5); b.stamp(null);
    // It has been dropped before.
    b.line(GOLD[1], 5, -9, 6, -6, 4, -4); b.ball(c.cloth, -2, -5, 2.4); b.stamp(null);
    if (made) trimmed(b, c, made, [-6, -8], [-9, -3, 9, -3], [-8, 17, 8, 17]);
  },
  key(b, made, c) {
    b.at(0, 0, 38, () => {
      b.ball(GOLD, 0, -11, 7.4); b.stamp(); b.ball(IRON, 0, -11, 3.6, 3.6, 0, -0.8); b.stamp(null);
      b.limb(GOLD, [0, -4], [0, 17], 1.9); b.stamp();
      b.poly(GOLD, 3, 1, 8, 8, 8, 8, 11, 1, 11); b.poly(GOLD, 2, 1, 14, 10, 14, 10, 17, 1, 17); b.stamp();
      // Two eyebrows, both raised.
      b.line(IRON[0], -5, -16, -2, -17); b.line(IRON[0], 2, -17, 5, -16); b.stamp(null);
      if (made) trimmed(b, c, made, [-4, -13], [-3, -2, 3, -2], [-3, 2, 3, 2]);
    });
  },
  horn(b, made, c) {
    const at: readonly (readonly [number, number, number])[] = [[-15, 6, 1.6], [-10, 11, 2.6], [-3, 12, 3.7], [5, 8, 5], [11, -1, 6.4], [13, -9, 7.6]];
    for (let i = 0; i + 1 < at.length; i++) b.limb(CREAM, [at[i]![0], at[i]![1]], [at[i + 1]![0], at[i + 1]![1]], at[i]![2], at[i + 1]![2]);
    b.stamp(); b.ball(LEATHER, 13.5, -11, 7.4, 3.6, 12, -0.7); b.stamp();
    b.limb(GOLD, [-15.5, 5], [-13, 8], 2.1); b.stamp(); b.limb(GOLD, [1, 6], [4, 13], 1.5); b.stamp();
    b.line(c.cloth[2], -12, 7, -6, -3, 4, -9, 10, -8); b.line(c.cloth[1], -12, 8, -6, -2, 4, -8, 10, -7); b.stamp(null);
    if (made) trimmed(b, c, made, [9, -4], [6, 1, 11, 6], [8, -2, 14, 3]);
  },
  hat(b, made, c) {
    b.ball(FUR, 0, 12, 18, 4.6); b.stamp();
    b.poly(c.trim, lit, -10, 11, -8, -5, -11, -13, -2, -9, 5, -16, 8, -7, 10, 11); b.stamp();
    b.poly(c.cloth, lit, -10, 5, 10, 5, 10.5, 10, -10.5, 10); b.stamp();
    // A cherry, a feather and a small bird, none of which were there yesterday.
    b.limb(FEATHER, [7, 4], [17, -12], 1.4, 2.6); b.stamp(); b.ball([0x5a1320, 0x92202e, 0xcc3b40, 0xf07a6a, 0xffd0c0], -7, 3, 3); b.stamp();
    b.ball(CREAM, 1, -14, 4, 3.2); b.stamp(); b.dot(IRON[0], 3, -15); b.dot(GOLD[2], 5, -14); b.dot(GOLD[2], 6, -14); b.stamp(null);
    if (made) trimmed(b, c, made, [-4, -2], [-10, 5, 10, 5], [-16, 14, 16, 14]);
  },
  claw(b, made, c) {
    b.limb(WOOD, [-17, 15], [-6, 6], 2.2, 2.6); b.stamp(); b.limb(GOLD, [-8, 9], [-4, 4], 3.6); b.stamp();
    for (const [mx, my, tx, ty] of [[1, -12, 12, -15], [11, -6, 18, 3], [7, 7, 9, 16]] as const) { b.limb(FEATHER, [-3, 3], [mx, my], 3.6, 3.1); b.limb(IRON, [mx, my], [tx, ty], 2.9, 0.7, 0.25); b.stamp(); }
    b.ball(FEATHER, -2, 2, 5); b.stamp();
    if (made) trimmed(b, c, made, [0, -2], [-10, 8, -5, 3], [-7, 11, -3, 6]);
  },
};

/** The two finds that are shields. */
export const ODD_SHIELDS: Readonly<Record<string, Paint>> = {
  crossed(b, made, c) {
    drawShield(b, 'heater', { ...c, cloth: LEATHER, trim: WOOD }, 'cross'); b.stamp();
    b.poly(LEATHER, (x) => (x < -2 ? 3 : x < 4 ? 2 : 1), -6, -7, 6, -7, 6, 0, 3.5, 5.5, 0, 8.5, -3.5, 5.5, -6, 0); b.stamp(null);
    // Whoever buried it was in a hurry.
    b.limb(CREAM, [-4, -5], [4, 4], 1.2); b.limb(CREAM, [4, -5], [-4, 4], 1.2); b.stamp(null);
    if (made) trimmed(b, c, made, [-4, -5], [-8, -9, 8, -9, 8, 0, 5, 7, 0, 11, -5, 7, -8, 0, -8, -9]);
  },
  eggshell(b, made, c) {
    b.ball(CREAM, 0, 0, 9, 11); b.stamp();
    for (const [x, y] of [[-4, -4], [3, -6], [5, 2], [-2, 5], [1, -1], [-6, 2]] as const) b.dot(FEATHER[2], x, y);
    b.line(CREAM[0], -9, 2, -6, -1, -4, 2, -1, -1, 1, 1); b.stamp(null);
    if (made) trimmed(b, c, made, [-4, -6], [-6, -8, 0, -11, 6, -8], [-6, 8, 0, 11, 6, 8]);
  },
};
