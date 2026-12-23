// src/art/knights/quests/bathhouse.ts — "Basilisk in the bathhouse".
import { noise2, shade } from '../../pixel';
import { CREAM, GOLD, SILVER, type Ramp } from '../palette';
import { basilisk } from './beasts';
import { STONE, stars } from './props';
import { enter, type Scene } from './scene';
import type { Stage } from './stage';

const FLESH: Ramp = [0x74383a, 0xc66b56, 0xed9f78, 0xffc79b, 0xffe2bd];
const TOWEL: Ramp = [0x7f8fa6, 0xb7c7d8, 0xe6eef6, 0xffffff, 0xffffff];

function baths(s: Stage): void {
  for (let y = 0; y < 104; y++) for (let x = 0; x < 256; x++) {
    const seam = x % 12 === 0 || y % 12 === 0, frieze = y > 62 && y < 75;
    const c = frieze ? ((x + (y > 68 ? 6 : 0)) % 12 < 6 ? 0x2f7f93 : 0xe9d49a) : noise2(x / 12, y / 12, 95) < 0.2 ? 0x8cc4c4 : 0x9dd2cf;
    s.out.set(x, y, seam && !frieze ? shade(0x9dd2cf, 0.84) : c);
  }
  for (let y = 104; y < 160; y++) for (let x = 0; x < 256; x++) {
    const col = Math.floor(((x - 128) / (1 + (y - 104) / 60) + 400) / 16), row = Math.floor(Math.sqrt(y - 103) * 1.2);
    s.out.set(x, y, y < 106 ? 0x4e7c86 : (col + row) % 2 ? 0xd9e6df : 0xbcd3d0);
  }
  const { b } = s;
  for (const x of [8, 92, 246]) {
    b.poly(CREAM, (px) => (Math.floor(px - x + 30) % 5 === 0 ? 1 : px < x - 3 ? 3 : px > x + 5 ? 1 : 2), x - 9, 8, x + 9, 8, x + 9, 106, x - 9, 106); b.stamp();
    for (const y of [4, 104]) b.poly(CREAM, 3, x - 13, y - 4, x + 13, y - 4, x + 13, y + 5, x - 13, y + 5);
    b.stamp();
  }
}

/** Bathers, caught mid-gasp. When they thaw, they carry on gasping. */
function bather({ b }: Stage, x: number, y: number, seed: number, thawed: boolean): void {
  const skin = thawed ? FLESH : STONE, wrap = thawed ? TOWEL : STONE, arms = seed % 2 ? [[-9, -40], [10, -42]] as const : [[-4, -25], [4, -25]] as const;
  for (const dx of [-3, 3]) b.limb(skin, [x + dx, y - 8], [x + dx, y], 2.6);
  b.stamp(); b.poly(wrap, (px) => (px < x - 2 ? 3 : px > x + 4 ? 1 : 2), x - 7, y - 21, x + 7, y - 21, x + 9, y - 6, x - 9, y - 6); b.stamp();
  b.ball(skin, x, y - 24, 7, 6); b.stamp(); for (const [ax, ay] of arms) b.limb(skin, [x + Math.sign(ax) * 7, y - 25], [x + ax, y + ay], 2.4); b.stamp();
  b.ball(skin, x, y - 36, 7.4, 7.6); b.stamp(); b.ball(wrap, x, y - 42, 7.4, 4); b.stamp();
  for (const dx of [-3, 3]) b.dot(0x191629, x + dx, y - 37);
  b.ball([0x3a1424, 0x3a1424, 0x3a1424, 0x3a1424, 0x3a1424], x, y - 32, 1.8, 2.4); b.stamp(null);
}

function mirror({ b }: Stage, x: number, y: number, big: boolean): void {
  const r = big ? 17 : 9;
  if (big) b.poly(GOLD, 1, x - 9, y + 20, x + 9, y + 20, x + 13, y + 25, x - 13, y + 25); else b.limb(GOLD, [x, y + r], [x, y + r + 9], 1.8);
  b.ball(GOLD, x, y, r, r * 1.25); b.stamp(); b.ball(SILVER, x, y, r - 3, (r - 3) * 1.28, 0, 0.1); b.stamp(null);
  b.line(0xffffff, x - r * 0.4, y + 3, x + r * 0.3, y - r * 0.6); b.stamp(null);
}

export const bathhouse: Scene = {
  says: {
    away: '{party} in a steamy bathhouse, backing towards a basilisk with a mirror. The bathers have all been turned to stone.',
    won: '{party} cheering in the bathhouse. The basilisk is staring at itself in a tall mirror, and the bathers are thawing out.',
    lost: '{party} turned to stone in the bathhouse, with towels hung on them. The basilisk is very pleased.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    baths(s);
    for (const [x, y, k] of [[34, 116, 1], [62, 112, 2], [124, 114, 3], [150, 111, 4]] as const) { s.shadow(x, y, 10); bather(s, x, y, k, won); }
    // The bath itself, with somebody in it who hasn't paid.
    s.oval(0x7fa3a8, 204, 134, 56, 19, 1); s.oval(0xf2f4ea, 204, 132, 56, 19, 1); s.oval(0x2f8fa3, 204, 133, 50, 15, 1); s.oval(0x58b9c4, 204, 135, 46, 12, 1);
    for (let i = 0; i < 9; i++) { const x = 164 + i * 9; b.line(0xc8f4f2, x, 131 + (i * 5) % 9, x + 7, 131 + (i * 5) % 9); }
    b.stamp(null);
    s.shadow(208, 137, 30);
    s.put(208, 139, true, (k) => basilisk(k, won ? 'startled' : lost ? 'happy' : 'cross'));
    for (let i = 0; i < 8; i++) s.oval(0xffffff, 148 + i * 15, 142 - (i % 3) * 3, 9, 3, 0.55);
    if (won) { s.shadow(158, 150, 14); mirror(s, 158, 124, true); }
    const at = enter(s, cast, won
      ? [{ x: 112, y: 152, pose: 'cheer' }, { x: 70, y: 149, pose: 'cheer' }, { x: 30, y: 152, pose: 'cheer' }, { x: 92, y: 158, pose: 'cheer' }]
      : lost ? [{ x: 116, y: 151, pose: 'ready', state: 'stone' }, { x: 74, y: 149, pose: 'point', state: 'stone' }, { x: 32, y: 152, pose: 'cheer', state: 'stone' }, { x: 94, y: 158, pose: 'swing', state: 'stone' }]
        : [{ x: 118, y: 151, pose: 'read', flip: true }, { x: 76, y: 148, pose: 'stand', flip: true }, { x: 34, y: 152, pose: 'point', flip: true }, { x: 96, y: 158, pose: 'stand', flip: true }]);
    if (ending === 'away' && at[0]) mirror(s, at[0].hand[0] - 12, at[0].hand[1] - 15, false);
    if (lost) at.forEach((p, i) => {
      // They make very good towel rails.
      const [x, y] = [p.head[0] + (i % 2 ? 6 : -2), p.head[1] + 13];
      b.poly(TOWEL, (_px, py) => (Math.floor(py - y) === 11 ? 1 : 3), x - 10, y, x + 10, y, x + 10, y + 16, x - 10, y + 16); b.stamp(); b.line([0xd8433f, 0x3a78b4, 0x2f9a45, 0xb8862f][i % 4]!, x - 9, y + 12, x + 9, y + 12); b.stamp(null);
    });
    if (won) stars(s, 206, 52);
    for (let i = 0; i < 16; i++) s.oval(0xffffff, noise2(i, 1, 96) * 256, 20 + noise2(i, 2, 96) * 110, 16 + noise2(i, 3, 96) * 18, 5 + noise2(i, 4, 96) * 5, 0.13);
  },
};
