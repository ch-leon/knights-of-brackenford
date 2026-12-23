// src/art/knights/quests/maze.ts — "The hedge has teeth".
import { dye } from '../../../labs/art/chibi/ink';
import { noise2 } from '../../pixel';
import { CREAM, SKIN, type Ramp } from '../palette';
import { STONE, stars } from './props';
import { enter, type Scene } from './scene';
import type { Stage } from './stage';

const LEAF: Ramp = [0x173b2c, 0x23573a, 0x357a44, 0x5aa352, 0x9fd46e];
const GRAVEL: Ramp = [0x6d5f5a, 0xa8957c, 0xcfbd9a, 0xe6d8b6, 0xf7efd6];
const TEETH: Ramp = [0xa79a86, 0xd9ceb2, 0xfbf5e0, 0xffffff, 0xffffff];

function leaves({ b }: Stage, x0: number, y0: number, x1: number, y1: number, seed: number): void {
  b.poly(LEAF, (px, py) => { const n = noise2(px >> 1, py >> 1, seed); return n > 0.88 ? 4 : n > 0.68 ? 3 : n < 0.22 ? 0 : n < 0.42 ? 1 : 2; },
    x0, y1, x0, y0 + 3, x0 + 3, y0, x1 - 3, y0, x1, y0 + 3, x1, y1);
  for (let x = x0 + 5; x < x1; x += 8) b.ball(LEAF, x, y0 + 1, 5, 3.4);
  b.stamp();
}
/** A face in the hedge. `bite` is how far open it is. */
function face({ b }: Stage, x: number, y: number, w: number, bite: number, cross: boolean): void {
  b.poly([0x1a0d1c, 0x1a0d1c, 0x3a1428, 0x3a1428, 0x3a1428], 1, x - w, y - bite * 0.4, x - w * 0.5, y - bite, x + w * 0.5, y - bite, x + w, y - bite * 0.4, x + w * 0.7, y + bite * 0.8, x, y + bite, x - w * 0.7, y + bite * 0.8); b.stamp();
  const n = Math.floor(w / 4);
  for (let i = 0; i < n * 2; i++) { const tx = x - w + 4 + i * ((w * 2 - 8) / (n * 2 - 1)), k = 1 - Math.abs(tx - x) / w; b.poly(TEETH, 3, tx - 3, y - bite * (0.45 + k * 0.55), tx + 3, y - bite * (0.45 + k * 0.55), tx, y - bite * (0.45 + k * 0.55) + 6); if (i % 2) b.poly(TEETH, 2, tx - 3, y + bite * (0.6 + k * 0.4), tx + 3, y + bite * (0.6 + k * 0.4), tx, y + bite * (0.6 + k * 0.4) - 6); }
  b.stamp(null);
  for (const side of [-1, 1]) {
    const ex = x + side * w * 0.55, ey = y - bite - 9;
    b.ball([0xd8433f, 0xffc94a, 0xffe27a, 0xfff3b0, 0xffffff], ex, ey, 5.4, 4.6); b.stamp(); b.ball([0x191629, 0x191629, 0x191629, 0x191629, 0x191629], ex + (x < 128 ? 1.4 : -1.4), ey + 1, 1.8, 2.8); b.stamp(null);
    if (cross) { b.limb(LEAF, [ex - side * 7, ey - 1], [ex + side * 7, ey - 7], 2.6); b.stamp(); }
  }
}

/** Four gardeners, up a statue of your liege. */
function statue(s: Stage, x: number, y: number, happy: boolean): void {
  const { b } = s;
  s.shadow(x, y, 22);
  b.poly(STONE, (px) => (px < x - 6 ? 3 : px > x + 9 ? 1 : 2), x - 17, y, x - 15, y - 26, x + 15, y - 26, x + 17, y); b.stamp();
  b.poly(STONE, (px) => (px < x - 2 ? 3 : 1), x - 8, y - 26, x - 6, y - 56, x + 6, y - 56, x + 9, y - 26); b.stamp(); b.limb(STONE, [x + 6, y - 52], [x + 18, y - 66], 2.8); b.stamp(); b.ball(STONE, x, y - 63, 7, 7.6); b.stamp();
  b.poly(STONE, 3, x - 7, y - 68, x - 7, y - 75, x - 3, y - 71, x, y - 76, x + 3, y - 71, x + 7, y - 75, x + 7, y - 68); b.stamp();
  for (const [dx, dy, c] of [[-14, -28, 0x3a78b4], [14, -28, 0xc9533f], [-9, -46, 0xb8862f], [11, -48, 0x7b4fa3]] as const) {
    const gx = x + dx, gy = y + dy, shirt = dye(c);
    b.ball(shirt, gx, gy - 4, 5, 6); b.stamp(); b.limb(shirt, [gx - 3, gy - 6], [gx - 7, gy - (happy ? 16 : 9)], 1.7); b.limb(shirt, [gx + 3, gy - 6], [gx + 7, gy - (happy ? 16 : 9)], 1.7); b.stamp();
    b.ball(SKIN, gx, gy - 13, 4.6); b.stamp(); b.poly(dye(0xe2c069), 3, gx - 8, gy - 15, gx + 8, gy - 15, gx + 4, gy - 20, gx - 4, gy - 20); b.stamp();
    for (const e of [-2, 2]) b.dot(0x191629, gx + e, gy - 13); if (!happy) b.dot(0x5a1f2c, gx, gy - 11); b.stamp(null);
  }
}

/** Since they were there: a rather good peacock. */
function peacock({ b }: Stage, x: number, y: number): void {
  for (let i = -4; i <= 4; i++) { const a = (i * 19 - 90) * (Math.PI / 180), ex = x + Math.cos(a) * 42, ey = y - 18 + Math.sin(a) * 44; b.limb(LEAF, [x, y - 18], [ex, ey], 4, 7.4); b.stamp(LEAF[0]); b.ball(dye(i % 2 ? 0xf58fae : 0xffd76a), ex, ey, 3.2); b.stamp(LEAF[0]); }
  b.ball(LEAF, x, y - 13, 13, 13); b.stamp(); b.limb(LEAF, [x - 3, y - 20], [x - 7, y - 42], 6, 4.4); b.ball(LEAF, x - 9, y - 45, 6, 5.4); b.stamp(); b.poly(CREAM, 2, x - 14, y - 47, x - 21, y - 44, x - 14, y - 42); b.stamp(); b.dot(0xffffff, x - 10, y - 46); b.stamp(null);
}

export const maze: Scene = {
  says: {
    away: '{party} on a garden path between two tall hedges, both of which have eyes and a great many teeth. Four gardeners are up a statue.',
    won: '{party} cheering among flying leaves. The hedge has been cut back and one part is now a peacock. The gardeners are thrilled.',
    lost: '{party} in a heap on the garden path, covered in leaves. The hedge is licking its lips. Four gardeners are still up a statue.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    s.sky(lost ? [0x6d6f9c, 0xa58fae, 0xe0a99f, 0xffd3a0] : [0x5aa4d8, 0x93cbea, 0xd3ebe4, 0xfdf3d0], 0, 96);
    s.hill(0x7fae8e, 74, 6, 4);
    leaves(s, 0, 72, 256, 112, 41);
    s.ground(GRAVEL, () => 108, 42);
    statue(s, 128, 116, won);
    if (won) { leaves(s, 0, 88, 58, 134, 43); s.shadow(206, 138, 30); peacock(s, 208, 138); }
    else {
      leaves(s, 0, lost ? 34 : 40, lost ? 76 : 66, 136, 43); leaves(s, lost ? 178 : 190, lost ? 30 : 36, 256, 138, 44);
      face(s, lost ? 38 : 32, 88, lost ? 29 : 24, lost ? 9 : 13, true); face(s, lost ? 216 : 223, 88, lost ? 32 : 26, lost ? 10 : 15, true);
      if (lost) for (const x of [47, 206]) { b.limb([0x8a1f38, 0xc43a56, 0xe8607a, 0xff9aa8, 0xffd0d4], [x, 95], [x + 4, 106], 6, 5); b.stamp(); }
    }
    const at = enter(s, cast, won
      ? [{ x: 134, y: 152, pose: 'cheer' }, { x: 88, y: 150, pose: 'cheer' }, { x: 168, y: 155, pose: 'cheer', flip: true }, { x: 46, y: 153, pose: 'cheer' }]
      : lost ? [{ x: 122, y: 152, pose: 'flat' }, { x: 74, y: 154, pose: 'sit' }, { x: 178, y: 155, pose: 'flat', flip: true }, { x: 34, y: 156, pose: 'sit' }]
        : [{ x: 146, y: 151, pose: 'ready' }, { x: 98, y: 150, pose: 'point', flip: true }, { x: 66, y: 154, pose: 'stand', flip: true }, { x: 180, y: 155, pose: 'ready' }]);
    if (ending !== 'away') { for (let i = 0; i < 44; i++) { const x = noise2(i, 1, 45) * 256, y = (lost ? 118 : 20) + noise2(i, 2, 45) * (lost ? 38 : 130); b.line(LEAF[2 + (i % 3)]!, x, y, x + 2, y - 1); } b.stamp(LEAF[0]); }
    if (lost && at[0]) stars(s, at[0].head[0], at[0].head[1] - 13);
  },
};
