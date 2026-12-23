// src/art/knights/quests/hillRoad.ts — "A bride, eleven chests and a harp".
import { noise2 } from '../../pixel';
import type { Brush } from '../brush';
import { CREAM, GOLD, LEATHER, WOOD, type Ramp } from '../palette';
import { folk, type Folk } from './folk';
import { heart, note, stars, STONE } from './props';
import { enter, type Scene } from './scene';
import type { Spot } from './cast';
import type { Stage } from './stage';

const UPLAND: Ramp = [0x3a4a3c, 0x5a7048, 0x86965a, 0xb8bd72, 0xeae6a6];
const WENNA: Folk = { gown: 0xf6eee0, hat: 'veil', long: true, hair: 0x3a2a35, skin: 'umber' };
/** Three of them, and they have notes. */
const AUNTS: readonly Folk[] = [{ gown: 0x7b4fa3, skin: 'umber', hat: 'wimple', long: true, wide: 1.2 }, { gown: 0x2f7a70, skin: 'deep', hat: 'wimple', long: true }, { gown: 0xa8453f, skin: 'brown', hat: 'wimple', long: true, wide: 1.1 }];
const CASES: readonly Ramp[] = [WOOD, LEATHER, [0x2c2440, 0x4a3a6c, 0x6c559c, 0x9880c8, 0xcabdf0], [0x4a1e22, 0x7a3030, 0xa8483f, 0xcf7458, 0xf0ac84]];

function trunk(b: Brush, x: number, y: number, i: number, turn = 0): void {
  const w = 9 + (i % 3) * 1.5, h = 11 + (i % 2) * 2;
  b.at(x, y, turn, () => { b.poly(CASES[i % 4]!, (_x, py) => (py < -h + 4 ? 3 : 2), -w, -h, w, -h, w, 0, -w, 0); b.stamp(); b.line(CASES[i % 4]![0], -w, -h + 4, w, -h + 4); for (const dx of [-w + 3, w - 4]) b.line(GOLD[2], dx, -h, dx, -1); b.stamp(null); b.poly(GOLD, 3, -1.5, -h + 3, 1.5, -h + 3, 1.5, -h + 7, -1.5, -h + 7); b.stamp(); });
}
function harp(b: Brush, x: number, y: number, turn: number, broken = false): void {
  b.at(x, y, turn, () => {
    for (let i = 0; i < 6; i++) if (!broken || i % 2) b.line(CREAM[3], -8 + i * 4, -6 - i * 1.6, -8 + i * 4, -42 + i * 1.2);
    b.stamp(null);
    b.limb(GOLD, [-13, 0], [-13, -44], 2.6, 2); b.limb(GOLD, [-13, -44], [-2, -47], 2.4); b.limb(GOLD, [-2, -47], [16, -36], 2.4, 3); b.limb(GOLD, [16, -36], [-9, -2], 2.6, 4); b.limb(GOLD, [-16, 0], [2, 0], 2.4); b.ball(GOLD, -14, -47, 4); b.stamp();
    if (broken) for (const dx of [-4, 4]) b.line(CREAM[3], dx, -40, dx + 5, -48, dx + 3, -54, dx + 8, -58);
    b.stamp(null);
  });
}
export function wheel(b: Brush, x: number, y: number): void { b.ball(LEATHER, x, y, 11); b.stamp(); b.ball(WOOD, x, y, 8.4, 8.4, 0, 0.2); for (let i = 0; i < 4; i++) b.line(WOOD[0], x + Math.cos(i * 0.785) * 8, y + Math.sin(i * 0.785) * 8, x - Math.cos(i * 0.785) * 8, y - Math.sin(i * 0.785) * 8); b.stamp(null); b.ball(GOLD, x, y, 2); b.stamp(null); }
function cart(s: Stage, x: number, y: number, full: boolean): void {
  const { b } = s; s.shadow(x, y, 50);
  b.poly(WOOD, (_x, py) => (Math.floor(py - y) % 5 === 0 ? 0 : 2), x - 44, y - 24, x + 44, y - 24, x + 40, y - 10, x - 40, y - 10); b.limb(WOOD, [x + 42, y - 14], [x + 60, y - 9], 1.8); b.stamp();
  if (full) for (let i = 0; i < 11; i++) { const row = i < 5 ? 0 : i < 9 ? 1 : 2, at = i - [0, 5, 9][row]!; trunk(b, x - 36 + at * 18 + row * 9 + (noise2(i, 1, 221) - 0.5) * 3, y - 24 - row * 13, i, (noise2(i, 2, 221) - 0.5) * 8); }
  for (const dx of [-26, 26]) wheel(b, x + dx, y - 10);
}

export const hillRoad: Scene = {
  says: {
    away: '{party} on a steep hill road beside a cart piled with eleven chests and a harp. The bride looks calm. The aunts have opinions.',
    won: '{party} cheering at the chapel gate with the bride and her aunts, the chests, and most of the harp.',
    lost: '{party} under a harp on the hill road, with chests everywhere. The aunts are not impressed.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    s.sky(won ? [0x5aa7dc, 0x92cdec, 0xd2ecec, 0xfff0d4] : lost ? [0x8d8fb6, 0xb5a9bd, 0xdcc3b6, 0xf3dcb4] : [0x6aa6d2, 0x9ccae0, 0xd6e6da, 0xf8eccb], 0, 104);
    s.hill(lost ? 0xa09bb0 : 0xa3bfc6, 52, 13, 4); s.hill(lost ? 0x85889a : 0x82a69f, 74, 10, 8);
    const slope = (x: number): number => (won ? 108 : Math.round(126 - x * 0.13 + Math.sin(x / 15) * 1.5));
    s.ground(UPLAND, slope, 222);
    for (let x = 0; x < 256; x++) for (let y = slope(x) + 10; y < 160; y++) { const d = y - slope(x); if (d < 46) s.out.set(x, y, d < 13 ? 0xe2d2a8 : (x * 7 + y * 13) % 47 === 0 ? 0xa08a66 : 0xcab68a); }
    if (won) {
      // The far side of the hills, on time.
      const wall = 0xd6cbb4; s.out.fillPoly([{ x: 176, y: 116 }, { x: 176, y: 52 }, { x: 256, y: 52 }, { x: 256, y: 116 }], wall);
      for (let y = 52; y < 116; y += 8) for (let x = 176; x < 256; x++) if (y % 8 === 4) s.out.set(x, y, 0xb9ab95);
      b.poly([0x5a3040, 0x7f4650, 0xa86060, 0xc98478, 0xe8b09c], (x, y) => (Math.floor(y) % 6 === 0 || Math.floor(x + (Math.floor(y / 6) % 2) * 5) % 10 === 0 ? 1 : 2), 168, 56, 190, 18, 256, 18, 256, 56); b.stamp();
      b.poly(WOOD, (x) => (Math.floor(x) % 7 === 0 ? 0 : 2), 202, 116, 202, 84, 210, 74, 219, 70, 228, 74, 236, 84, 236, 116); b.stamp();
      for (let i = 0; i < 13; i++) { const a = Math.PI + (i / 12) * Math.PI; b.ball(i % 2 ? [0xa33a5c, 0xd85f86, 0xf58fae, 0xffc2d4, 0xffffff] : [0x2c5a35, 0x44803f, 0x68a850, 0x9cd070, 0xd4f0a4], 219 + Math.cos(a) * 21, 90 + Math.sin(a) * 23, 4); }
      b.stamp();
      cart(s, 46, 124, true); harp(b, 112, 122, 4, true);
      s.shadow(214, 138, 13); s.put(214, 138, true, (k) => folk(k, { ...WENNA, face: 'happy', arms: 'wave' })); heart(s, 200, 86);
      AUNTS.slice(0, 2).forEach((a, i) => { const x = 158 + i * 24; s.shadow(x, 126, 11); s.put(x, 126, i > 0, (k) => folk(k, { ...a, face: 'happy', arms: 'up' })); });
    } else if (!lost) {
      // Bandits, thinking better of it.
      b.ball([0x24382c, 0x345038, 0x4c7044, 0x6e9654, 0xa0c070], 20, 116, 24, 13); b.ball([0x24382c, 0x345038, 0x4c7044, 0x6e9654, 0xa0c070], 42, 120, 14, 9); b.stamp(); for (const x of [12, 26]) { b.ball([0x191629, 0x191629, 0x191629, 0x2f2850, 0x2f2850], x + 2, 112, 6, 3); b.stamp(null); b.dot(0xffffff, x, 112); b.dot(0xffffff, x + 4, 112); b.stamp(null); }
      cart(s, 172, 126, true); harp(b, 200, 78, 12);
      s.put(118, 130, false, (k) => folk(k, { ...WENNA, arms: 'hips' })); s.put(244, 126, true, (k) => folk(k, { ...AUNTS[0]!, face: 'cross', arms: 'wave' }));
    } else {
      cart(s, 208, 116, false);
      AUNTS.forEach((a, i) => { const x = 28 + i * 27; s.shadow(x, 134, 11); s.put(x, 134, false, (k) => folk(k, { ...a, face: 'cross', arms: 'hips' })); });
      for (const [x, y, i, a] of [[176, 130, 0, 24], [226, 142, 1, -14], [246, 150, 2, 40], [198, 148, 3, 96], [212, 128, 5, -30], [24, 156, 6, 12]] as const) trunk(b, x, y, i, a);
    }
    const spots: readonly Spot[] = won
      ? [{ x: 124, y: 150, pose: 'cheer' }, { x: 80, y: 149, pose: 'cheer' }, { x: 36, y: 152, pose: 'cheer' }, { x: 168, y: 156, pose: 'cheer' }]
      : lost ? [{ x: 140, y: 152, pose: 'flat' }, { x: 84, y: 156, pose: 'sit' }, { x: 50, y: 157, pose: 'sit' }, { x: 186, y: 157, pose: 'sit', flip: true }]
        : [{ x: 82, y: 150, pose: 'ready', flip: true }, { x: 146, y: 153, pose: 'stand' }, { x: 190, y: 152, pose: 'stand' }, { x: 40, y: 155, pose: 'stand', flip: true }];
    const at = enter(s, cast, spots);
    if (lost) { harp(b, 178, 148, -62, true); for (const [x, y] of [[118, 98], [140, 84], [162, 92], [130, 70]] as const) note(s, x, y); if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 13); }
    if (won) s.scatter([0xf7a8c0, 0xffffff, GOLD[3]], 70, 53, 6, 130);
    for (const [x, y] of [[8, 158], [250, 157]] as const) { b.ball(STONE, x, y, 9, 6); b.stamp(); }
  },
};
