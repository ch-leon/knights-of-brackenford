// The mirror stands on the archer's left. Turn the archer round but leave the bow aiming right.
import { dressed } from '../../../art/knights/arms';
import { drawKnight } from '../../../art/knights/body';
import type { Vec } from '../../../art/knights/brush';
import { CREAM, GOLD, IRON, SILVER, SKIN, WOOD } from '../../../art/knights/palette';
import { poseAt } from '../../../art/knights/pose';
import type { shot } from './acting';
import { freeHands, paint, type Prop } from './props';
import type { Costume } from './stage';

type Aim = ReturnType<typeof shot>;
export const ARCHER = -11;

export function trickShot(who: Costume, aim: Aim, active: boolean, idle: number): Prop {
  const { draw, back, far, response, flight } = aim;
  const p = poseAt('idle', idle, false);
  p.held = 'none';
  p.lean = response === 'bow' ? 18 : back ? 5 : far ? -10 : 1;
  p.nod = response === 'nod' || response === 'bow' ? 13 : far ? -18 : back ? 4 : -4;
  p.blink ||= response === 'wink' || response === 'yawn';
  p.shout = response === 'yawn';
  p.nearFoot = { x: -9, y: 0, toe: -10 };
  const pull = flight > 0 ? 0 : draw;
  p.near = back ? [-11, -6] : [12 - pull * 4, far ? -8 : -3];
  p.far = back ? [-12 + pull * 2, -4] : far ? [10, -10] : [12, -2];

  return paint(90, 80, 45, 76, (b) => {
    const { hand, far: other } = drawKnight(b, freeHands(who), dressed(who.house, who.look.pattern), p);
    if (back) {
      // Mirror the painted knight only. Keep the drawn-string hand behind the bow hand.
      const { data, w, h } = b.out, swap = new Uint32Array(data.buffer);
      for (let row = 0; row < h; row++) swap.subarray(row * w, (row + 1) * w).reverse();
    }
    const grip: Vec = back ? [-hand[0], hand[1]] : other;
    const string: Vec = back ? [-other[0], other[1]] : hand;
    const [x, y] = grip, bend = 4 + pull, tilt = far ? 9 : back ? 5 : 3;
    const top: Vec = [x - bend - tilt, y - 14], bottom: Vec = [x - bend + tilt, y + 14];
    b.limb(WOOD, top, grip, 1, 2); b.limb(WOOD, grip, bottom, 2, 1); b.stamp();
    const rest: Vec = pull ? string : [x - bend, y];
    b.line(CREAM[4], ...top, ...rest, ...bottom); b.stamp(null);
    if (!active || flight === 1) return;
    const end: Vec = [aim.x - ARCHER, aim.aimY];
    const tip: Vec = [x + 5, y - tilt / 3];
    const ax = tip[0] + (end[0] - tip[0]) * flight, ay = tip[1] + (end[1] - tip[1]) * flight;
    const tail: Vec = flight ? [ax - 12, ay + tilt * 0.7] : rest;
    b.line(WOOD[4], ...tail, ax, ay); b.stamp();
    b.dot(SILVER[4], ax, ay); b.stamp(null);
  });
}

export function mirror(cracked: boolean): Prop {
  return paint(22, 56, 11, 54, (b) => {
    b.limb(WOOD, [0, -30], [0, -3], 1.6); b.limb(WOOD, [-6, -2], [6, -2], 1.8); b.stamp();
    b.ball(GOLD, 0, -36, 9, 12); b.stamp();
    b.ball(SILVER, 0, -36, 7, 10); b.stamp();
    b.line(SILVER[4], -5, -36, 2, -43); b.line(SILVER[4], -5, -33, 3, -41); b.stamp(null);
    if (cracked) {
      b.line(IRON[0], -4, -43, 0, -37, -3, -35, 2, -28);
      b.line(IRON[0], -1, -36, 3, -36, 6, -39); b.stamp(null);
    } else {
      // A tiny pink bonnet reflected in the glass.
      b.ball([0x71335b, 0xa44f75, 0xd65a8a, 0xf9a5bd, 0xffc6da], 0, -34, 3); b.stamp();
      b.line(0x71335b, -4, -32, 4, -32); b.stamp(null);
    }
  });
}

/** A miss can hit the fence or a turnip. Only the judge loses a hat on a miss. */
export const stuck = (): Prop => paint(22, 10, 20, 5, (b) => {
  b.line(WOOD[4], -16, 1, 0, 0);
  b.poly(CREAM, 3, -17, -2, -13, 1, -17, 4); b.stamp();
});

export const judge = (): Prop => paint(20, 22, 10, 19, (b) => {
  b.ball(IRON, 0, -1, 8, 4); b.stamp();
  b.ball(SKIN, 0, -10, 6); b.stamp();
  b.dot(IRON[0], -3, -11); b.dot(IRON[0], 1, -11);
  b.ball(IRON, -1, -7, 2); b.stamp(null);
});
