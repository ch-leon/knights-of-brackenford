// src/art/knights/quests/barricade.ts — "The pie rebellion".
import { noise2, shade } from '../../pixel';
import type { Brush } from '../brush';
import { CREAM, GOLD, STEEL, type Ramp } from '../palette';
import { folk, type Folk } from './folk';
import { heart, stars } from './props';
import { enter, type Scene } from './scene';
import type { Spot } from './cast';
import type { Stage } from './stage';

const PASTRY: Ramp = [0x7a3f1c, 0xb8692c, 0xe0a050, 0xf8cf84, 0xfff0c0];
const GRAVY: Ramp = [0x3f1f16, 0x65321c, 0x8a4a26, 0xb56a38, 0xe8a868];
const REBELS: readonly Folk[] = [{ gown: 0xa8453f, hat: 'baker', wide: 1.3, skin: 'rosy' }, { gown: 0x3f7a8c, hat: 'wimple', skin: 'deep' }, { gown: 0x7a6a3c, hat: 'baker', beard: true, skin: 'olive' }];

function pie(b: Brush, x: number, y: number, r: number, turn = 0): void {
  b.at(x, y, turn, () => {
    b.poly(PASTRY, (px) => (Math.floor(px / 2) % 2 ? 1 : 2), -r, -5, r, -5, r * 0.78, 3, -r * 0.78, 3); b.stamp(); b.ball(PASTRY, 0, -5, r + 1, r * 0.36, 0, 0.25); b.stamp();
    for (const dx of [-0.4, 0, 0.4]) b.line(PASTRY[0], r * dx - 1, -6, r * dx + 1, -4);
    b.stamp(null);
  });
}
function ladle(b: Brush, x: number, y: number, turn: number): void { b.at(x, y, turn, () => { b.limb(STEEL, [0, 0], [0, -22], 1.3); b.stamp(); b.ball(STEEL, 2, -24, 5, 4); b.stamp(); }); }
/** Main street, Lower Mump. The pies go all the way across. */
function wall(s: Stage, gap: boolean): void {
  const { b } = s;
  for (let row = 0; row < 5; row++) for (let i = 0; i < 9 - row; i++) {
    const x = 118 + i * 17 + row * 8 + (noise2(i, row, 231) - 0.5) * 3, y = 134 - row * 10;
    if (gap && x > 146 && x < 206) continue;
    pie(b, x, y, 9, (noise2(i, row, 232) - 0.5) * 8);
  }
}

export const barricade: Scene = {
  says: {
    away: '{party} facing a barricade made of pies. The townsfolk are on top of it with ladles, and they mean it.',
    won: '{party} cheering in front of a large hole in the pies, eating. The rebels are cheering too.',
    lost: '{party} sitting in a great deal of gravy. On top of the pies, the rebels are tipping up another pot.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    s.sky(won ? [0x5aa7dc, 0x92cdec, 0xd2ecec, 0xfff0d4] : lost ? [0x8f6f8f, 0xc48a88, 0xeeb083, 0xffd592] : [0x7d9fc4, 0xadc0cc, 0xdcd6c4, 0xf6e4c0], 0, 116);
    // Rooftops, and a mill at the end of the lane.
    const tint = lost ? 0.86 : 1;
    for (const [x, w, h, wallC, roof] of [[-6, 40, 46, 0xe0c9a0, 0x9c5548], [38, 34, 36, 0xd8b894, 0x5f7a94], [76, 40, 50, 0xe8d6b0, 0x8a6a4a], [122, 36, 40, 0xdcc09c, 0x9c5548], [162, 42, 52, 0xe6cfa8, 0x5f7a94], [208, 52, 44, 0xdabf98, 0x8a6a4a]] as const) {
      s.out.fillPoly([{ x, y: 116 }, { x, y: 116 - h }, { x: x + w, y: 116 - h }, { x: x + w, y: 116 }], shade(wallC, tint)); s.out.fillPoly([{ x: x - 4, y: 118 - h }, { x: x + w / 2, y: 92 - h }, { x: x + w + 4, y: 118 - h }], shade(roof, tint));
      for (const k of [0, w - 3]) s.out.fillPoly([{ x: x + k, y: 116 }, { x: x + k, y: 118 - h }, { x: x + k + 3, y: 118 - h }, { x: x + k + 3, y: 116 }], shade(0x6a4532, tint));
      for (const k of [w * 0.28, w * 0.62]) s.out.fillPoly([{ x: x + k, y: 136 - h }, { x: x + k, y: 126 - h }, { x: x + k + 7, y: 126 - h }, { x: x + k + 7, y: 136 - h }], lost ? 0xffd070 : 0x5a5f7c);
    }
    for (let y = 114; y < 160; y++) for (let x = 0; x < 256; x++) { const row = Math.floor(Math.sqrt(y - 113) * 1.7), w = 8 + row, n = noise2(Math.floor((x + (row % 2) * w * 0.5) / w), row, 233); s.out.set(x, y, shade((x + (row % 2) * w * 0.5) % w < 1 ? 0x8a7a72 : n < 0.3 ? 0xa8988a : n > 0.8 ? 0xc6b6a4 : 0xb6a696, tint)); }
    const rebel = (i: number, x: number, y: number, o: Partial<Folk>, busy: 'ladle' | 'pie'): void => s.put(x, y, true, (k) => { folk(k, { ...REBELS[i]!, ...o }); if (busy === 'ladle') ladle(k, 15, -40, 18); else pie(k, 20, -27, 7); });
    if (!won) { rebel(0, 172, 92, { face: 'cross', arms: 'wave' }, 'ladle'); rebel(1, 200, 92, { face: 'cross', arms: 'wave' }, 'ladle'); if (!lost) rebel(2, 226, 94, { face: 'cross', arms: 'wave' }, 'ladle'); }
    s.shadow(188, 138, 74); wall(s, won);
    if (won) [0, 1, 2].forEach((i) => { const x = 164 + i * 24, y = 128 + (i % 2) * 5; s.shadow(x, y, 12); rebel(i, x, y, { face: 'happy', arms: i === 1 ? 'out' : 'wave' }, i === 1 ? 'pie' : 'ladle'); });
    if (lost) {
      // The pot, the pour, and where it went.
      for (const [x, y, rx] of [[104, 147, 82], [56, 152, 48], [160, 151, 44]] as const) { s.oval(GRAVY[1], x, y, rx, 9, 1); s.oval(GRAVY[2], x - 3, y - 1, rx - 4, 7, 1); s.oval(GRAVY[3], x - 14, y - 3, rx * 0.4, 1.6, 0.9); }
      b.limb(GRAVY, [140, 68], [128, 88], 5, 7); b.limb(GRAVY, [128, 88], [124, 144], 7, 10); b.stamp(GRAVY[0]);
      s.put(166, 92, true, (k) => folk(k, { ...REBELS[2]!, face: 'happy', arms: 'out' }));
      b.at(148, 64, -58, () => { b.ball([0x1b1a28, 0x302f42, 0x4a4a60, 0x6e6f88, 0xa4a6bd], 0, 0, 14, 12); b.poly([0x1b1a28, 0x302f42, 0x4a4a60, 0x6e6f88, 0xa4a6bd], 3, -14, -12, 14, -12, 14, -8, -14, -8); b.stamp(); b.ball(GRAVY, 0, -12, 11, 2.4); b.stamp(null); });
    }
    if (won) for (const [x, y, a] of [[136, 152, 24], [214, 152, -18], [244, 148, 160]] as const) pie(b, x, y, 9, a);
    const spots: readonly Spot[] = won
      ? [{ x: 112, y: 149, pose: 'cheer' }, { x: 70, y: 147, pose: 'cheer' }, { x: 28, y: 151, pose: 'cheer' }, { x: 152, y: 157, pose: 'cheer' }]
      : lost ? [{ x: 106, y: 149, pose: 'sit' }, { x: 58, y: 151, pose: 'sit' }, { x: 26, y: 146, pose: 'sit' }, { x: 176, y: 157, pose: 'sit', flip: true }]
        : [{ x: 90, y: 149, pose: 'ready' }, { x: 50, y: 147, pose: 'ready' }, { x: 20, y: 152, pose: 'stand' }, { x: 126, y: 157, pose: 'ready' }];
    const at = enter(s, cast, spots);
    if (lost) at.forEach(({ head: [x, y] }, i) => { for (const [dx, dy, r] of [[-6, -9, 4], [1, -11, 6], [8, -8, 4]] as const) b.ball(GRAVY, x + dx, y + dy, r, r * 0.8); b.limb(GRAVY, [x - 8, y - 8], [x - 9, y + 2], 2, 1.6); b.stamp(); if (!i) stars(s, x, y - 22); });
    if (lost) for (const [x, y] of [[84, 108], [132, 104], [40, 112]] as const) { b.line(0xffffff, x, y, x + 2, y - 4, x, y - 8, x + 2, y - 12); b.stamp(null); }
    if (won) { heart(s, 188, 74); s.scatter([PASTRY[3], PASTRY[2], CREAM[3], GOLD[3]], 70, 55, 30, 150); }
  },
};
