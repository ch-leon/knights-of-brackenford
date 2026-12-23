// src/art/knights/parrot.ts — the popinjay: a wooden parrot with a feather for every one left to shoot off.
import type { PixelBuffer } from '../pixel';
import { Brush, type Vec } from './brush';
import { GOLD, IRON, WOOD, type Ramp } from './palette';

/** (x, y) is the peg it sits on, at the top of its pole. */
export const PARROT_SIZE = { w: 64, h: 60, x: 34, y: 42 } as const;

const GREEN: Ramp = [0x14532d, 0x1f7a3d, 0x2fa552, 0x5fcf74, 0xb4f0a8], RED: Ramp = [0x6b1420, 0x9c2230, 0xd33c3c, 0xf0705c, 0xffb59b], BLUE: Ramp = [0x173a73, 0x2458a6, 0x3a86d8, 0x74b6f0, 0xc8e6ff];
const DYES = [RED, GOLD, BLUE, GREEN] as const;
export const featherColour = (i: number): number => DYES[i % DYES.length]![2];

/** Where each feather is pinned and which way it points, in degrees. The first to go are the last here. */
const PINS: readonly (readonly [at: Vec, angle: number, long: number])[] = [
  ...[118, 104, 132, 92, 146].map((a): readonly [Vec, number, number] => [[-6, -8], a, 17]),
  ...[150, 168, 134, 186].map((a): readonly [Vec, number, number] => [[-3, -15], a, 14]),
  ...[-28, -8, 12].map((a): readonly [Vec, number, number] => [[4, -14], a, 9]),
  ...[-100, -122, -80, -144].map((a): readonly [Vec, number, number] => [[4, -28], a, 9]),
];

/** The parrot with `left` feathers on. With none it is a very surprised piece of wood. */
export function parrotArt(left: number): PixelBuffer {
  const b = new Brush(PARROT_SIZE.w, PARROT_SIZE.h, PARROT_SIZE.x, PARROT_SIZE.y);
  const feather = (i: number): void => {
    const [at, angle, long] = PINS[i % PINS.length]!, dye = DYES[i % DYES.length]!;
    b.at(at[0], at[1], angle, () => { b.limb(dye, [2, 0], [long, 0], 2.5, 1.6); b.stamp(); b.line(dye[4], 3, 0, long - 2, 0); b.stamp(null); });
  };
  for (let i = 0; i < left; i++) feather(i);
  b.ball(WOOD, -1, -12, 7.5, 10, 14); b.stamp();
  b.line(WOOD[1], -5, -9, 3, -7); b.line(WOOD[1], -5, -14, 4, -12); b.stamp(null);
  b.ball(WOOD, 4, -25, 6.6); b.stamp();
  b.poly(GOLD, (_x, y) => (y < -25 ? 3 : 1), 9, -29, 15, -25, 12, -20, 9, -22); b.stamp();
  b.ball([0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff], 5.5, -26.5, 2.6); b.stamp(); b.dot(0x141a2c, 6, -27); b.dot(0x141a2c, 6, -26); b.stamp(null);
  b.limb(IRON, [-3, -2], [3, -2], 1.8); b.stamp();
  return b.out;
}
