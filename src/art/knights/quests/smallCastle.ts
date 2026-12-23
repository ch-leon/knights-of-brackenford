// src/art/knights/quests/smallCastle.ts — "Siege of a very small castle".
import { noise2 } from '../../pixel';
import type { Brush } from '../brush';
import { drawBanner } from '../gear';
import { CREAM, GOLD, IRON, WOOD, type Ramp } from '../palette';
import { folk, type Folk } from './folk';
import { stars, STONE } from './props';
import { enter, type Scene } from './scene';
import type { Spot } from './cast';
import type { Stage } from './stage';

export const LAWN: Ramp = [0x2f4a35, 0x4c7040, 0x74984a, 0xa3bf5d, 0xd9e08a];
export const POND = [0x3a7ea6, 0x9fd6e6] as const;
export const BARON: Folk = { gown: 0xb0395a, hat: 'crown', hair: 0x8a4a2c, beard: true, wide: 1.3, skin: 'rosy' };

export function chair(b: Brush, x: number, y: number, turn = 0): void {
  b.at(x, y, turn, () => { for (const dx of [-5, 5]) b.limb(WOOD, [dx, 0], [dx, 9], 1.3); b.poly(WOOD, 3, -7, -2, 7, -2, 7, 1, -7, 1); b.poly(WOOD, 2, -7, -16, -4, -16, -4, 0, -7, 0); b.poly(WOOD, 2, -7, -16, 0, -15, 0, -11, -7, -11); b.stamp(); });
}
export function wardrobe(b: Brush, x: number, y: number, turn: number): void {
  b.at(x, y, turn, () => {
    b.poly(WOOD, (px) => (px < -9 ? 3 : px > 9 ? 1 : 2), -16, -54, 16, -54, 16, 0, -16, 0); b.poly(WOOD, 3, -19, -58, 19, -58, 17, -52, -17, -52); b.stamp();
    b.line(WOOD[0], 0, -51, 0, -2); for (const dx of [-13, 3]) b.line(WOOD[0], dx, -47, dx + 10, -47, dx + 10, -8, dx, -8, dx, -47); b.stamp(null); for (const dx of [-3, 3]) b.ball(GOLD, dx, -27, 1.6); b.stamp();
  });
}
export function bed(b: Brush, x: number, y: number, turn: number): void {
  b.at(x, y, turn, () => { for (const dx of [-20, 20]) b.limb(WOOD, [dx, 7], [dx, dx < 0 ? -12 : -5], 2); b.stamp(); b.poly(CREAM, 3, -19, -4, 19, -4, 19, 2, -19, 2); b.poly([0x3a4a8c, 0x3a4a8c, 0x5a78c4, 0x8aa4e0, 0x8aa4e0], (px) => (Math.floor(px / 4) % 2 ? 2 : 3), -6, -6, 19, -5, 19, 2, -6, 2); b.poly(WOOD, 2, -20, 2, 20, 2, 20, 5, -20, 5); b.stamp(); b.ball(CREAM, -13, -7, 5, 3); b.stamp(); });
}

/** All of it. One tower, one gate, and room on the roof for one king. */
export function castle(s: Stage, x: number, y: number, open: boolean): void {
  const { b } = s, stone = (px: number, py: number): 0 | 1 | 2 | 3 => { const row = Math.floor((py - y) / 8), off = (row & 1) * 7; return (Math.floor(py - y) % 8 === 0 || Math.floor(px + off) % 14 === 0) ? 1 : px < x - 16 ? 3 : px > x + 20 ? 1 : 2; };
  s.shadow(x, y, 44);
  for (const side of [-1, 1]) { b.poly(STONE, stone, x + side * 28, y, x + side * 28, y - 26, x + side * 46, y - 26, x + side * 46, y); for (const d of [30, 38, 46]) b.poly(STONE, 2, x + side * d - 2.4, y - 25, x + side * d - 2.4, y - 31, x + side * d + 2.4, y - 31, x + side * d + 2.4, y - 25); b.stamp(); }
  b.poly(STONE, stone, x - 28, y, x - 28, y - 50, x + 28, y - 50, x + 28, y); b.stamp(); b.poly(STONE, stone, x - 33, y - 48, x + 33, y - 48, x + 33, y - 58, x - 33, y - 58); for (let i = 0; i < 5; i++) b.poly(STONE, i < 2 ? 3 : 2, x - 33 + i * 14.5, y - 57, x - 33 + i * 14.5, y - 65, x - 25 + i * 14.5, y - 65, x - 25 + i * 14.5, y - 57); b.stamp();
  b.poly(open ? [0x1f1a2c, 0x1f1a2c, 0x1f1a2c, 0x1f1a2c, 0x1f1a2c] : WOOD, (px) => (Math.floor(px) % 5 === 0 ? 0 : 2), x - 13, y, x - 13, y - 24, x - 8, y - 32, x, y - 35, x + 8, y - 32, x + 13, y - 24, x + 13, y); b.stamp();
  if (!open) for (const dy of [-10, -23]) b.poly(IRON, 3, x - 13, y + dy, x + 13, y + dy, x + 13, y + dy + 2, x - 13, y + dy + 2);
  b.stamp(null); for (const dx of [-17, 17]) b.poly(IRON, 0, x + dx - 1.5, y - 44, x + dx + 1.5, y - 44, x + dx + 1.5, y - 34, x + dx - 1.5, y - 34); b.stamp(null);
}

export const smallCastle: Scene = {
  says: {
    away: '{party} in front of a castle with one tower and a pond. On the roof, a baron in a crown is about to throw a chair.',
    won: '{party} cheering with their banner on the tower. The baron is by the open gate, sitting on the last chair.',
    lost: '{party} on the grass under a wardrobe. On the tower, the baron has started on the beds.',
  },
  paint(s, cast) {
    const { b } = s, { ending, c } = cast, lost = ending === 'lost', won = ending === 'won';
    s.sky(won ? [0x4f9fd6, 0x86c8ea, 0xc7e8ea, 0xfff2cf] : lost ? [0x8a7fae, 0xc295ac, 0xefb294, 0xffd9a0] : [0x6fa8d0, 0x9cc6dc, 0xd2e3d8, 0xf6ebc8], 0, 100);
    s.hill(won ? 0x8cbf9f : lost ? 0x9a8f98 : 0x92b09c, 78, 7, 6); s.hill(won ? 0x6da467 : lost ? 0x7d8a68 : 0x7c9f68, 94, 4, 2);
    s.ground(LAWN, s.hill(0, 108, 2, 3), 181);
    if (!won) s.put(190, 78, true, (k) => { folk(k, { ...BARON, face: lost ? 'happy' : 'cross', arms: 'up' }); if (lost) bed(k, 0, -52, 4); else chair(k, 0, -54, 172); });
    else { b.at(194, 82, 0, () => { b.limb(WOOD, [0, 0], [0, -52], 1.8); b.stamp(); drawBanner(b, c, cast.who[0]?.look.emblem ?? 'cross', 0, -50, 0.8); }); }
    castle(s, 190, 126, won);
    // The kingdom's navy, on the kingdom's pond.
    s.oval(LAWN[1], 36, 120, 33, 7, 1); s.oval(POND[0], 36, 120, 31, 5.6, 1); s.oval(POND[1], 30, 118.6, 20, 2, 0.7);
    for (const [x, y] of [[30, 118], [46, 121]] as const) { b.ball(CREAM, x, y - 2, 5, 3); b.ball([0x1f5a3a, 0x1f5a3a, 0x2f8f5a, 0x5cc48a, 0x5cc48a], x + 5, y - 7, 2.6); b.stamp(); b.line(0xf39a35, x + 8, y - 7, x + 10, y - 7); b.stamp(null); }
    for (const [x, y, a] of (won ? [[138, 128, 92], [116, 122, -70], [246, 134, 100]] : lost ? [[146, 126, 100], [240, 140, -80], [96, 122, 80]] : [[146, 128, 96]]) as readonly (readonly [number, number, number])[]) chair(b, x, y - 5, a);
    if (won) { s.shadow(226, 146, 14); chair(b, 224, 137); s.put(226, 144, true, (k) => folk(k, { ...BARON, hat: 'none', face: 'weeping' })); b.at(212, 150, -20, () => { b.poly(GOLD, (_x, y) => (y > -3 ? 1 : 3), -8, 0, -9, -10, -5, -5, -1, -11, 3, -5, 8, -10, 8, 0); b.stamp(); }); }
    const spots: readonly Spot[] = won
      ? [{ x: 144, y: 148, pose: 'cheer' }, { x: 98, y: 146, pose: 'cheer' }, { x: 56, y: 150, pose: 'cheer' }, { x: 176, y: 156, pose: 'cheer', flip: true }]
      : lost ? [{ x: 114, y: 150, pose: 'flat' }, { x: 60, y: 149, pose: 'sit' }, { x: 236, y: 153, pose: 'sit', flip: true }, { x: 26, y: 154, pose: 'sit' }]
        : [{ x: 118, y: 148, pose: 'ready' }, { x: 74, y: 146, pose: 'ready' }, { x: 34, y: 151, pose: 'stand' }, { x: 154, y: 156, pose: 'ready' }];
    const at = enter(s, cast, spots);
    if (lost && at[0]) {
      wardrobe(b, 206, 147, -86); for (let i = 0; i < 16; i++) b.line(WOOD[i % 3 + 1]!, 90 + noise2(i, 1, 182) * 80, 126 + noise2(i, 2, 182) * 30, 93 + noise2(i, 1, 182) * 80, 124 + noise2(i, 2, 182) * 30);
      b.stamp(null); stars(s, at[0].head[0], at[0].head[1] - 13);
    }
    if (won) s.scatter([GOLD[3], c.cloth[3], c.trim[3], 0xffffff], 60, 47, 6, 100);
  },
};
