// src/art/knights/moments/pig.ts — a pig, side-on. It was here first.
import type { Ramp } from '../palette';
import type { Stage } from '../quests/stage';

const PINK: Ramp = [0x8a4552, 0xc27481, 0xeaa3a8, 0xfac6c4, 0xffe6e0];

export function drawPig(s: Stage, x: number, y: number, left: boolean): void {
  s.shadow(x, y, 15);
  s.put(x, y, left, (b) => {
    for (const dx of [-8, -4, 5, 9]) b.limb(PINK, [dx, -6], [dx, -1], 2);
    b.stamp();
    b.line(PINK[1], -13, -13, -16, -15, -15, -17, -13, -16); b.stamp();
    b.ball(PINK, 0, -11, 14, 8.5); b.stamp();
    b.ball(PINK, 12, -14, 7, 6.4); b.stamp();
    b.poly(PINK, 1, 7, -19, 12, -20, 9, -13); b.stamp();
    b.ball(PINK, 18, -13, 2.8, 3.6, 0, 0.2); b.stamp();
    b.dot(PINK[0], 18, -14); b.dot(PINK[0], 18, -12); b.dot(0x191629, 14, -16); b.stamp(null);
  });
}
