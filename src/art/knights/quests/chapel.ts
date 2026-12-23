// src/art/knights/quests/chapel.ts — "Two hundred years late".
import { noise2, shade } from '../../pixel';
import { CREAM, GOLD, WOOD } from '../palette';
import { ghost } from './beasts';
import { heart, stars, STONE } from './props';
import { enter, type Scene } from './scene';
import type { Stage } from './stage';

export function candle({ b }: Stage, x: number, y: number, lit: boolean): void {
  b.limb(GOLD, [x, y], [x, y - 20], 1.4); b.limb(GOLD, [x - 5, y], [x + 5, y], 1.4); b.stamp(); b.poly(CREAM, 3, x - 2, y - 30, x + 2, y - 30, x + 2, y - 21, x - 2, y - 21); b.stamp();
  if (lit) { b.limb([0xf07a2c, 0xffb03a, 0xffdc6a, 0xfffbd8, 0xffffff], [x, y - 32], [x, y - 37], 2.2, 0.8); b.stamp(null); }
}

/** Night in the chapel: a moonlit window, an altar, and pews nobody has sat in for a while. */
export function nave(s: Stage): void {
  const { b } = s, wall = 0x6a7290;
  for (let y = 0; y < 116; y++) for (let x = 0; x < 256; x++) { const row = Math.floor(y / 10), off = (row % 2) * 11; s.out.set(x, y, y % 10 === 0 || (x + off) % 22 === 0 ? shade(wall, 0.74) : noise2(Math.floor((x + off) / 22), row, 121) < 0.3 ? shade(wall, 0.9) : wall); }
  for (let y = 116; y < 160; y++) for (let x = 0; x < 256; x++) { const col = Math.floor(((x - 128) / (1 + (y - 116) / 55) + 400) / 20), row = Math.floor(Math.sqrt(y - 115) * 1.1); s.out.set(x, y, y < 118 ? 0x343a55 : (col + row) % 2 ? 0x8088a0 : 0x6d7590); }
  // A round window, with the moon behind it.
  for (let y = -30; y <= 30; y++) for (let x = -30; x <= 30; x++) {
    const r = Math.hypot(x, y); if (r > 30) continue;
    const spoke = Math.abs(Math.sin(Math.atan2(y, x) * 4)) < 2.6 / Math.max(3, r);
    s.out.set(184 + x, 40 + y, r > 27 || (r > 11 && spoke) || (r > 10 && r < 13) ? 0x2c3150 : r <= 10 ? 0xfdfbe6 : [0x8fb7e8, 0xb7a4e6, 0x8fd6d8][Math.floor(((Math.atan2(y, x) + Math.PI) / Math.PI) * 4) % 3]!);
  }
  for (const x of [22, 104]) { for (let y = 26; y < 92; y++) for (let k = -10; k <= 10; k++) { const arch = y < 38 ? 10 - ((38 - y) ** 2) / 15 : 10; if (Math.abs(k) <= arch) s.out.set(x + k, y, Math.abs(k) > arch - 2 || k === 0 || y % 14 === 0 ? 0x2c3150 : (k + y) % 8 < 2 ? 0x6f8fc4 : 0x4c68a0); } }
  // The altar, and pews nobody has sat in for a while.
  b.poly(STONE, 2, 214, 118, 250, 118, 248, 90, 216, 90); b.stamp(); b.poly(CREAM, (px, py) => (py > 100 ? 1 : Math.floor(px / 5) % 2 ? 2 : 3), 212, 88, 252, 88, 252, 103, 244, 100, 236, 104, 228, 100, 220, 104, 212, 101); b.stamp();
  b.limb(GOLD, [232, 86], [232, 68], 1.8); b.limb(GOLD, [226, 75], [238, 75], 1.8); b.stamp();
  for (const x of [16, 56]) { b.poly(WOOD, (_x, py) => (Math.floor(py) % 6 === 0 ? 0 : 1), x - 18, 118, x - 18, 98, x + 18, 98, x + 18, 118); b.limb(WOOD, [x - 19, 97], [x + 19, 97], 1.6); b.stamp(); }
}

export const chapel: Scene = {
  says: {
    away: '{party} in the chapel at midnight, bowing to a ghost in a wedding veil. There is nobody beside her.',
    won: '{party} cheering in the candlelit chapel while two ghosts hold hands at the altar.',
    lost: '{party} in a heap in the dark chapel beside a millstone. The ghost of the groom is shouting.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    nave(s);
    s.dark(0x141a3c, won ? 0.34 : 0.5, [{ x: 184, y: 40, r: 70 }, { x: 176, y: 100, r: 100 }, ...(won ? [{ x: 100, y: 126, r: 110 }] : [{ x: 110, y: 136, r: 80 }])]);
    for (const x of [140, 208, 252]) candle(s, x, x === 140 ? 122 : 126, won || x === 208);
    if (won) {
      s.put(168, 126, false, (k) => ghost(k, 'lady', 'happy'), false, 0.82); s.put(198, 126, true, (k) => ghost(k, 'groom', 'happy'), false, 0.82);
      heart(s, 183, 54); heart(s, 174, 44); heart(s, 193, 42); s.scatter([0xffffff, 0xf7a8c0, 0xd8eef6], 46, 14, 8, 150);
    } else if (lost) {
      s.put(168, 118, true, (k) => ghost(k, 'groom', 'cross'), false, 0.82); s.put(228, 114, true, (k) => ghost(k, 'lady', 'calm'), false, 0.55);
    } else s.put(174, 122, true, (k) => ghost(k, 'lady', 'calm'), false, 0.82);
    const at = enter(s, cast, won
      ? [{ x: 114, y: 151, pose: 'cheer' }, { x: 70, y: 149, pose: 'cheer' }, { x: 224, y: 154, pose: 'cheer', flip: true }, { x: 30, y: 152, pose: 'cheer' }]
      : lost ? [{ x: 100, y: 150, pose: 'flat' }, { x: 44, y: 150, pose: 'sit' }, { x: 214, y: 154, pose: 'sit', flip: true }, { x: 74, y: 156, pose: 'sit' }]
        : [{ x: 118, y: 151, pose: 'bow' }, { x: 74, y: 149, pose: 'stand' }, { x: 38, y: 152, pose: 'stand' }, { x: 214, y: 155, pose: 'stand', flip: true }]);
    if (lost) {
      // One of the reasons he gave.
      s.shadow(154, 153, 21); b.ball(STONE, 154, 134, 19, 19); b.stamp(); b.ball(STONE, 151, 134, 16, 17, 0, 0.15); b.stamp(null);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; b.line(STONE[1], 151 + Math.cos(a) * 6, 134 + Math.sin(a) * 6, 151 + Math.cos(a + 0.3) * 14, 134 + Math.sin(a + 0.3) * 15); }
      b.poly([0x191629, 0x191629, 0x191629, 0x191629, 0x191629], 0, 148, 131, 154, 131, 154, 137, 148, 137); b.stamp(null);
      if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 13);
    }
  },
};
