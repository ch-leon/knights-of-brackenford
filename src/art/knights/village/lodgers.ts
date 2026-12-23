// src/art/knights/village/lodgers.ts — the strange lodgers, small enough to stand beside a knight in the
// village. The same pictures are used big on their own page.
import { Brush } from '../brush';
import { GOLD, type Ramp } from '../palette';
import type { Decal } from './decor';

export const LODGER_ART = ['dragon', 'griffin', 'key', 'lady'] as const;
export type LodgerArtId = (typeof LODGER_ART)[number];
export const LODGER_FRAMES = 8;

const SCALE: Ramp = [0x1f5a4a, 0x2f8060, 0x4fae72, 0x8bd684, 0xd2f5a8];
const BELLY: Ramp = [0xa8622c, 0xd08a3e, 0xf0b95c, 0xffdc8c, 0xfff4c8];
const WING: Ramp = [0x7a2a3a, 0xa63c42, 0xd65a4a, 0xf08a62, 0xffc08e];
const FUR: Ramp = [0x6e4322, 0x95602c, 0xc08a42, 0xe0b468, 0xf6dc9c];
const FEATHER: Ramp = [0x6f6a78, 0x9c97a0, 0xcfcac8, 0xf0ece0, 0xffffff];
const FELT: Ramp = [0x3a2440, 0x54345c, 0x74497c, 0x9a68a0, 0xc698c8];
const MIST: Ramp = [0x5c6d92, 0x7f93b8, 0xa6bad8, 0xcadaee, 0xf0f8ff];
const FLAME: Ramp = [0xb5402a, 0xe8662a, 0xf9a23a, 0xffd86a, 0xfff8d0];
const EYE = 0x2a1d2b;

function dragon(b: Brush, f: number): void {
  // Breathing, then a hiccup: up on its toes, cheeks out, and a puff of fire.
  const hic = f === 6 || f === 7, lift = f === 6 ? -2 : 0, puff = f % 4 < 2 ? 0 : 0.4;
  b.limb(SCALE, [-6, -4], [-13, -3 + lift], 2.8, 1.6); b.limb(SCALE, [-13, -3 + lift], [-15, -8 + lift], 1.6, 0.8); b.stamp();
  b.poly(WING, (x, y) => (y < -18 ? 3 : x < -8 ? 2 : 1), -1, -11 + lift, -9, -24 + lift - puff * 4, -18, -19 + lift - puff * 5, -15, -15 + lift, -12, -15 + lift, -11, -11 + lift, -7, -11 + lift, -4, -7 + lift); b.stamp();
  b.limb(SCALE, [-4, -3], [-4, 0], 1.8); b.limb(SCALE, [3, -3], [4, 0], 1.8);
  b.ball(SCALE, -1, -7 + lift, 7 + puff, 6); b.stamp();
  b.ball(BELLY, 2.5, -6 + lift, 3.6, 4.4); b.stamp(null);
  b.limb(SCALE, [2, -11 + lift], [4, -15 + lift], 3.2); b.ball(SCALE, 5, -18 + lift, 5.6, 5); b.ball(SCALE, 9.5, -16.5 + lift, hic ? 3.8 : 3.2, 2.8); b.stamp();
  b.limb(BELLY, [2, -22 + lift], [0, -26 + lift], 1.2, 0.6); b.limb(BELLY, [6, -23 + lift], [5, -27 + lift], 1.2, 0.6); b.stamp();
  if (hic) b.line(EYE, 5, -19 + lift, 8, -19 + lift); else for (const y of [-20, -19, -18]) { b.dot(0xffffff, 5, y + lift); b.dot(0xffffff, 6, y + lift); if (y > -20) b.dot(EYE, 6, y + lift); }
  b.dot(EYE, 11, -18 + lift); b.stamp(null);
  if (f === 7) { b.ball(FLAME, 16, -16, 3.4, 2.6, 0, 0.3); b.ball(FLAME, 20, -18, 2, 1.8, 0, 0.6); b.stamp(0xb5402a); }
}

function griffin(b: Brush, f: number): void {
  // Sitting very straight, in a hat, with its head turning to see who has a better one.
  const look = f >= 4 && f < 7, bob = f % 4 === 2 ? 1 : 0;
  b.limb(FUR, [-7, -3], [-13, -5 - bob], 1.4, 1); b.ball(FUR, -14, -7 - bob, 2.2, 2.2); b.stamp();
  b.ball(FUR, -4, -5, 6, 5.4); b.limb(FUR, [-5, -1], [-1, -1], 1.8); b.stamp();
  b.limb(FEATHER, [2, -9], [3, -1], 2.4, 1.6); b.ball(FEATHER, 1, -11, 5, 6); b.stamp();
  b.line(GOLD[2], 3, 0, 6, 0); b.stamp();
  b.poly(FEATHER, (x, y) => ((Math.floor(y) + 40) % 3 === 0 ? 0 : x < -5 ? 1 : 2), -1, -13, -12, -19 - bob, -11, -12, -9, -9, -3, -5); b.stamp();
  const hx = look ? -1 : 3, way = look ? -1 : 1;
  b.ball(FEATHER, hx, -18, 4.6, 4.4); b.stamp();
  b.poly(GOLD, (_, y) => (y < -17 ? 3 : 1), hx + way * 3, -20, hx + way * 8, -17, hx + way * 7, -14, hx + way * 3, -16); b.stamp();
    b.limb(FELT, [hx - 5, -23], [hx + 5, -23], 1.3); b.ball(FELT, hx, -26, 3.6, 3); b.stamp();
  b.line(0xf4c653, hx - 3, -25, hx + 3, -25); b.limb([0xa62c30, 0xc83c38, 0xe85a48, 0xff8a6c, 0xffc4a4], [hx - 2 * way, -26], [hx - 5 * way, -30], 1, 0.6); b.stamp(null);
  for (const y of [-19, -18]) b.dot(EYE, hx + way * 1.6, y);
  b.stamp(null);
}

function key(b: Brush, f: number): void {
  // Hanging in the air by itself, wagging as it makes its point.
  const y = [0, -1, -2, -2, -1, 0, 0, 0][f]!, tilt = [-6, -3, 0, 6, 10, 6, 0, -4][f]!, talking = f % 2 === 1;
  b.at(0, -4 + y, tilt, () => {
    b.limb(GOLD, [0, -10], [0, -1], 1.8, 1.6); b.poly(GOLD, 2, 1, -5, 6, -5, 6, -2, 4, -2, 4, 0, 1, 0); b.stamp();
    b.ball(GOLD, -7, -17, 2.8); b.ball(GOLD, 7, -17, 2.8); b.ball(GOLD, 0, -25, 2.8); b.stamp(); b.ball(GOLD, 0, -17, 7.4, 7); b.stamp();
    // Eyes that have seen how you hold a sword, and one raised eyebrow.
    for (const x of [-3, 3]) { b.ball([0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff], x, -17.5, 2, 2.4); }
    b.stamp(null);
    for (const x of [-3, 3]) { b.dot(EYE, x, -18); b.dot(EYE, x, -17); }
    b.line(EYE, -5, -20, -2, -20); b.line(EYE, 2, -21, 5, -23);
    if (talking) { b.ball([EYE, EYE, EYE, EYE, EYE], 0, -13, 1.8, 1.4); } else b.line(EYE, -2, -13, 1, -13);
    b.stamp(null);
  });
}

function lady(b: Brush, f: number): void {
  // No feet. A veil, a long dress that thins out, and a bunch of flowers two hundred years past their best.
  const y = [0, 0, -1, -2, -2, -2, -1, 0][f]!, sway = [0, 1, 1, 1, 0, -1, -1, -1][f]!, edge = 0x4a5a80;
  b.poly(MIST, (x, py) => (py > -6 ? 1 : x < -2 ? 3 : 2), -3, -19 + y, 4, -19 + y, 8, -5 + y, 9 + sway, -1 + y, 6 + sway, -3 + y, 4 + sway, 0 + y, 1 + sway, -3 + y, -2 + sway, 0 + y, -5 + sway, -3 + y, -8 + sway, -1 + y, -7, -6 + y); b.stamp(edge);
  b.poly(MIST, (x) => (x < -4 ? 4 : 3), -2, -30 + y, -7, -25 + y, -9 + sway, -11 + y, -5 + sway, -13 + y, -3, -18 + y, 2, -28 + y); b.stamp(edge);
  b.ball([0x8a94b4, 0xa8b4d0, 0xd4def0, 0xeef4ff, 0xffffff], 1, -24 + y, 4.4, 4.8); b.stamp(edge);
  b.limb(MIST, [-3, -29 + y], [4, -29 + y], 1.6, 1.4, 0.3); b.stamp(null);
  b.dot(0x3a4468, 1, -24 + y); b.dot(0x3a4468, 4, -24 + y); if (f > 4) b.dot(0x3a4468, 3, -21 + y); else b.line(0x3a4468, 2, -21 + y, 3, -21 + y);
  b.stamp(null);
  b.limb(MIST, [-2, -17 + y], [4, -13 + y], 1.7, 1.3); b.limb([0x3c5a48, 0x507458, 0x6c9068, 0x8cb07c, 0xb4d09c], [5, -13 + y], [5, -9 + y], 1); b.stamp(edge);
  for (const [x, dy, c] of [[4, -16, 0xd6a0b8], [6, -17, 0xf0d8a0], [7, -15, 0xd6a0b8]] as const) b.ball([c, c, c, 0xffffff, 0xffffff], x, dy + y, 1.4);
  b.stamp(edge);
}

const PAINT: Readonly<Record<LodgerArtId, (b: Brush, frame: number) => void>> = { dragon, griffin, key, lady };
/** One frame, facing right, with the pixel that stands on the ground. */
export function lodgerArt(id: LodgerArtId, frame: number): Decal {
  const b = new Brush(48, 40, 22, 36);
  PAINT[id](b, frame % LODGER_FRAMES);
  return { buf: b.out, x: 22, y: 36 };
}
