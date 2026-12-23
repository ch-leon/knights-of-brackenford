// src/art/knights/archer.ts — anybody at all with a longbow: standing ready, drawing, and letting go.
//
// The bow is held in the far hand and points up at `aim`, because what they shoot at is on a pole.
// Shields are left with the horses, and everyone is lent a quiver.
import type { PixelBuffer } from '../pixel';
import { dressed } from './arms';
import { drawKnight } from './body';
import { Brush, type Vec } from './brush';
import { CREAM, WOOD, type HouseId } from './palette';
import { poseAt } from './pose';
import type { Figure } from './roster';
import type { Size } from './sprite';

export const ARCHER_SIZE: Size = { w: 116, h: 116, x: 50, y: 106 };
/** The string all the way back. 0 is at rest. */
export const DRAWN = 3;

export interface ArcherSpec {
  house: HouseId;
  /** How far the string is back, 0 to DRAWN. */
  draw: number;
  /** Degrees above level. */
  aim: number;
  /** There is an arrow on the string. */
  nocked: boolean;
}

export function archerFrame({ look: { shield: _left, ...look }, mount, traits }: Figure, s: ArcherSpec): PixelBuffer {
  const { w, h, x, y } = ARCHER_SIZE, b = new Brush(w, h, x, y), rad = (s.aim * Math.PI) / 180, back = Math.max(0, Math.min(DRAWN, s.draw)) / DRAWN;
  const along = (from: Vec, d: number): Vec => [from[0] + Math.cos(rad) * d, from[1] - Math.sin(rad) * d];
  const out = along([0, 0], 13);
  // The pulling hand starts near the bow and finishes by the ear.
  const pull = along([9, -1], 9 - 17 * back);
  const { hand, far } = drawKnight(b, { look: { ...look, quiver: true }, mount, ...(traits ? { traits } : {}) }, dressed(s.house, look.pattern), {
    ...poseAt('idle', 0, false), held: 'none', far: out, near: pull, lean: -3 - s.aim * 0.1, nod: -s.aim * 0.28, blink: false,
    nearFoot: { x: -8, y: 0, toe: 0 }, farFoot: { x: 9, y: 0, toe: 0 },
  });
  // Drawn along +x like everything held, bending further as the string comes back.
  const bend = 5 + 4 * back, tall = 21 - 2.5 * back;
  b.at(far[0], far[1], -s.aim, () => {
    b.limb(WOOD, [-bend, -tall], [-1, -tall * 0.5], 1.1, 1.5); b.limb(WOOD, [-1, -tall * 0.5], [0.5, 0], 1.5, 1.8);
    b.limb(WOOD, [0.5, 0], [-1, tall * 0.5], 1.8, 1.5); b.limb(WOOD, [-1, tall * 0.5], [-bend, tall], 1.5, 1.1);
    b.stamp();
  });
  const turn = (px: number, py: number): Vec => [far[0] + px * Math.cos(rad) + py * Math.sin(rad), far[1] - px * Math.sin(rad) + py * Math.cos(rad)];
  const top = turn(-bend, -tall), foot = turn(-bend, tall), rest = back > 0 ? hand : turn(-bend, 0);
  b.line(CREAM[3], top[0], top[1], rest[0], rest[1], foot[0], foot[1]); b.stamp(null);
  if (s.nocked) {
    const tip = along(far, 7);
    b.line(WOOD[4], rest[0], rest[1], tip[0], tip[1]); b.stamp();
    b.dot(0xe8eef6, tip[0], tip[1]); b.stamp(null);
  }
  return b.out;
}
