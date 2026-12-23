// src/art/knights/quests/contest.ts — "Please win, then leave".
import { noise2, shade } from '../../pixel';
import type { Brush } from '../brush';
import { CREAM, GOLD, STEEL, type Ramp } from '../palette';
import { folk, type Folk } from './folk';
import { signpost, stars } from './props';
import { enter, type Scene } from './scene';
import type { Spot } from './cast';
import type { Stage } from './stage';

const GRASS: Ramp = [0x2f4a35, 0x4c7040, 0x74984a, 0xa3bf5d, 0xd9e08a];
const FLAME: Ramp = [0xf07a2c, 0xffb03a, 0xffdc6a, 0xfffbd8, 0xffffff];
const NIECE: Folk = { gown: 0xc9568a, hair: 0x3a2028, skin: 'brown' }, DUCHESS: Folk = { gown: 0x4a3a8c, hat: 'crown', long: true, hair: 0xc9c4d4, wide: 1.4, skin: 'brown' };
const ROBES = [0xa83248, 0x6b4aa0, 0x2f7a70, 0xb0752c] as const;
const TEN = ['x..xxx', 'x..x.x', 'x..x.x', 'x..x.x', 'x..xxx'];

const bishop = (b: Brush, i: number, o: Partial<Folk>): void => folk(b, { gown: ROBES[i % 4]!, hat: 'mitre', long: true, skin: (['fair', 'deep', 'tan', 'pale'] as const)[i % 4]!, hair: i % 2 ? 0x8a8494 : 0x5a3a2c, wide: i % 2 ? 1.25 : 1, ...o });
function candlestick({ b }: Stage, x: number, y: number, turn = 0): void {
  b.at(x, y, turn, () => {
    b.limb(GOLD, [0, 0], [0, -46], 1.8); b.limb(GOLD, [-7, 0], [7, 0], 1.8); b.limb(GOLD, [-13, -40], [13, -40], 1.4); b.stamp();
    for (const dx of [-13, 0, 13]) { const top = dx ? -41 : -47; b.poly(CREAM, 3, dx - 2, top, dx + 2, top, dx + 2, top - 8, dx - 2, top - 8); b.stamp(); if (!turn) { b.limb(FLAME, [dx, top - 10], [dx, top - 14], 2, 0.8); b.stamp(null); } }
  });
}
function ballroom(s: Stage): void {
  const wall = 0x7f8fc0, { b } = s;
  for (let y = 0; y < 108; y++) for (let x = 0; x < 256; x++) { const p = x % 64; s.out.set(x, y, y > 84 ? (y === 85 || y === 107 ? 0xf0d890 : 0xe8e0ec) : p === 6 || p === 57 || ((y === 8 || y === 78) && p > 5 && p < 58) ? 0xf0d890 : (x + y) % 12 === 0 && (x - y + 256) % 12 === 0 ? shade(wall, 1.18) : wall); }
  for (let y = 108; y < 160; y++) for (let x = 0; x < 256; x++) { const slope = (x - 128) / (1 + (y - 108) / 50), a = Math.floor((slope + 400) / 15), r = Math.floor(Math.sqrt(y - 107) * 1.3); s.out.set(x, y, y < 110 ? 0x4d4a70 : (a + r) % 2 ? 0xe8d8c0 : 0xb98f78); }
  for (const x of [32, 224]) { b.poly([0x6a2438, 0x96324c, 0xc24a62, 0xe07a86, 0xf8b0b0], (px) => (Math.floor(px) % 7 < 2 ? 1 : 2), x - 24, 6, x + 24, 6, x + 22, 26, x + 13, 40, x + 10, 84, x + 2, 84, x + 3, 40, x, 26, x - 3, 40, x - 2, 84, x - 10, 84, x - 13, 40, x - 22, 26); b.stamp(); }
  // A chandelier with ideas above its station.
  b.line(GOLD[2], 128, 0, 128, 14); b.limb(GOLD, [102, 26], [154, 26], 2); b.limb(GOLD, [128, 14], [104, 26], 1.2); b.limb(GOLD, [128, 14], [152, 26], 1.2); b.stamp();
  for (let i = 0; i < 5; i++) { const x = 104 + i * 12; b.poly(CREAM, 3, x - 1.5, 24, x + 1.5, 24, x + 1.5, 17, x - 1.5, 17); b.stamp(); b.limb(FLAME, [x, 15], [x, 12], 1.8, 0.8); b.stamp(null); b.ball([0x8fb7e8, 0xb4d4f4, 0xd8ecfc, 0xffffff, 0xffffff], x, 31, 1.8, 2.6); b.stamp(); }
}

export const contest: Scene = {
  says: {
    away: '{party} in a ballroom, bowing to the Duchess of Marl. Four bishops are watching the manners. The niece is watching the door.',
    won: '{party} cheering at a milestone on the road home. The niece is running after them with a sword and a packed lunch.',
    lost: '{party} on the ballroom floor in a heap with two bishops and a candlestick. The niece is still looking for a way out.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    if (won) {
      s.sky([0x5aa7dc, 0x92cdec, 0xd8ecdf, 0xfff0c8], 0, 104); s.hill(0x9cc4bc, 72, 8, 5);
      // The palace, getting smaller.
      const wall = 0xe8dfe8, roof = 0x5a6cae;
      for (const [x, w, top] of [[14, 14, 44], [28, 46, 60], [74, 14, 44], [42, 18, 36]] as const) { s.out.fillPoly([{ x, y: 100 }, { x, y: top }, { x: x + w, y: top }, { x: x + w, y: 100 }], x === 42 ? 0xd8cce0 : wall); if (w < 40) s.out.fillPoly([{ x: x - 2, y: top + 1 }, { x: x + w / 2, y: top - 18 }, { x: x + w + 2, y: top + 1 }], roof); for (let y = top + 6; y < 88; y += 12) s.out.fillPoly([{ x: x + w / 2 - 2, y: y + 6 }, { x: x + w / 2 - 2, y }, { x: x + w / 2 + 2, y }, { x: x + w / 2 + 2, y: y + 6 }], 0x5a5f8c); }
      s.hill(0x7fae74, 90, 4, 3); s.ground(GRASS, s.hill(0, 106, 2, 4), 241);
      for (let y = 116; y < 160; y++) for (let x = 0; x < 256; x++) { const e = Math.sin(x / 19) * 3; if (y > 120 + e && y < 157 + e * 0.5) s.out.set(x, y, y < 123 + e ? 0xe6d6ac : (x * 7 + y * 13) % 51 === 0 ? 0xa48f6a : 0xcdb98c); }
      s.shadow(236, 126, 9); signpost(s, 236, 126, 3);
      s.shadow(48, 142, 14); s.put(48, 142, false, (k) => { folk(k, { ...NIECE, face: 'happy', arms: 'wave' }); k.at(15, -43, 24, () => { k.poly(STEEL, (x) => (x < 0 ? 4 : 2), -2, -4, -2, -26, 0, -30, 2, -26, 2, -4); k.stamp(); k.limb(GOLD, [-5, -3], [5, -3], 1.4); k.stamp(); });
        // Lunch, in a spotted cloth.
        k.ball([0x9c2f3a, 0xc8424c, 0xe8646a, 0xf79a94, 0xffd0c8], -14, -9, 7.4, 6.4); k.poly([0x9c2f3a, 0xc8424c, 0xe8646a, 0xf79a94, 0xffd0c8], 3, -18, -18, -14, -14, -10, -19, -12, -13, -16, -13); k.stamp(); for (const [x, y] of [[-17, -10], [-13, -7], [-11, -11]] as const) k.dot(0xffffff, x, y); k.stamp(null); });
      for (let i = 0; i < 3; i++) { b.ball(CREAM, 20 - i * 8, 140 + i, 4 - i, 3 - i * 0.6); } b.stamp();
    } else {
      ballroom(s);
      candlestick(s, 14, 126); if (!lost) candlestick(s, 246, 126);
      // Judges. They have cards for this.
      for (let i = lost ? 2 : 0; i < 4; i++) { const x = 36 + i * 25; s.put(x, 122, false, (k) => bishop(k, i, { face: lost ? 'aghast' : i === 1 ? 'happy' : 'plain', arms: lost ? 'up' : 'down' })); if (!lost) { b.poly(CREAM, 3, x + 3, 99, x + 17, 99, x + 17, 110, x + 3, 110); b.stamp(); b.grid(TEN, { x: 0x3a2a55 }, x + 10, 105); b.stamp(null); } }
      s.shadow(188, 134, 16); s.put(188, 134, true, (k) => folk(k, { ...DUCHESS, face: lost ? 'aghast' : 'plain', arms: lost ? 'up' : 'hips' }));
      s.shadow(222, 130, 12); s.put(222, 130, false, (k) => folk(k, { ...NIECE, arms: 'hips' }));
      if (lost) {
        b.at(196, 150, 84, () => bishop(b, 0, { face: 'aghast' })); candlestick(s, 22, 142, 74);
        for (let i = 0; i < 9; i++) { const x = 40 + noise2(i, 1, 242) * 180, y = 124 + noise2(i, 2, 242) * 30; b.poly(CREAM, 3, x, y, x + 7, y - 3, x + 9, y + 3); b.stamp(); }
      }
    }
    const spots: readonly Spot[] = won
      ? [{ x: 140, y: 149, pose: 'cheer', flip: true }, { x: 186, y: 147, pose: 'cheer' }, { x: 226, y: 152, pose: 'cheer' }, { x: 100, y: 156, pose: 'cheer' }]
      : lost ? [{ x: 134, y: 151, pose: 'flat' }, { x: 60, y: 150, pose: 'sit' }, { x: 24, y: 153, pose: 'sit' }, { x: 236, y: 157, pose: 'sit', flip: true }]
        : [{ x: 142, y: 150, pose: 'bow' }, { x: 88, y: 151, pose: 'stand' }, { x: 44, y: 152, pose: 'stand' }, { x: 224, y: 156, pose: 'stand', flip: true }];
    const at = enter(s, cast, spots);
    if (lost && at[0]) { s.b.at(102, 157, -78, () => bishop(b, 1, { face: 'cross' })); stars(s, at[0].head[0], at[0].head[1] - 13); }
    if (won) s.scatter([0xffffff, 0xf7a8c0, GOLD[3]], 40, 57, 6, 100);;
  },
};
