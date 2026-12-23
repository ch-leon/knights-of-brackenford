// src/art/knights/quests/marsh.ts — "The toe of Saint Odd".
import { noise2 } from '../../pixel';
import type { Brush } from '../brush';
import { GOLD, LEATHER, SKIN, WOOD, type Ramp } from '../palette';
import { folk, type Folk } from './folk';
import { stars } from './props';
import { enter, type Scene } from './scene';
import type { Stage } from './stage';

const RUSH: Ramp = [0x2f3a36, 0x4b5b41, 0x71804c, 0x9ea65c, 0xd6d391];
const BOG = [0x3d4436, 0x7c8258] as const;
const PEDLAR: Folk = { gown: 0x8a4f7d, hat: 'cap', hatColour: 0x3f7a6a, beard: true, hair: 0x6b4a35, skin: 'olive' };
const MONK: Folk = { gown: 0x7a5a42, hat: 'tonsure', long: true, wide: 1.15 };

/** The holiest thing in the abbey, about life size if you were a giant. */
function toe(b: Brush, x: number, y: number, k = 1): void {
  b.limb(SKIN, [x, y], [x, y - 7 * k], 4 * k, 4.6 * k); b.stamp(); b.ball([0xe8b8a0, 0xffe4d0, 0xfff4e8, 0xffffff, 0xffffff], x + k, y - 9 * k, 2.6 * k, 2.2 * k); b.stamp(null);
}
/** Twelve of them, all guaranteed. */
function tray(b: Brush, x: number, y: number): void {
  for (let i = 0; i < 5; i++) toe(b, x - 12 + i * 6, y - 3, 0.7);
  b.poly(WOOD, (_x, py) => (py < y ? 3 : 1), x - 17, y - 3, x + 17, y - 3, x + 15, y + 4, x - 15, y + 4); b.stamp();
}
function reeds({ b }: Stage, x: number, y: number, seed: number): void {
  for (let i = 0; i < 6; i++) { const dx = i * 4 - 10, h = 14 + noise2(i, seed, 151) * 14, t = (noise2(i, seed, 152) - 0.5) * 8; b.line(RUSH[i % 2 ? 1 : 3], x + dx, y, x + dx + t, y - h); if (i % 2) b.limb(LEATHER, [x + dx + t, y - h], [x + dx + t, y - h - 5], 1.5); }
  b.stamp();
}

export const marsh: Scene = {
  says: {
    away: '{party} on the edge of a bog, after a pedlar with a tray of toes. A monk is pointing the wrong way.',
    won: '{party} holding up the holy toe, which is glowing. Two monks weep with joy and the pedlar looks at his boots.',
    lost: '{party} up to the waist in a bog. The pedlar is on dry land, waving a toe.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    s.sky(won ? [0x6faed8, 0xa5d0e0, 0xf5e9c4, 0xffdf9c] : lost ? [0x5d6478, 0x7b7f8c, 0x9c988f, 0xb8ab90] : [0x86a3b8, 0xadc0c0, 0xd6d3b8, 0xefdcb0], 0, 100);
    s.hill(won ? 0x9dbb9a : lost ? 0x70766f : 0x99a692, 72, 6, 2);
    // The abbey, where it was at breakfast.
    const wall = lost ? 0x8b8478 : 0xcabf9f, roof = lost ? 0x5d4f52 : 0x9a6a58;
    s.out.fillPoly([{ x: 20, y: 90 }, { x: 20, y: 58 }, { x: 74, y: 58 }, { x: 74, y: 90 }], wall); s.out.fillPoly([{ x: 15, y: 60 }, { x: 24, y: 46 }, { x: 72, y: 46 }, { x: 79, y: 60 }], roof);
    s.out.fillPoly([{ x: 60, y: 90 }, { x: 60, y: 36 }, { x: 78, y: 36 }, { x: 78, y: 90 }], wall); s.out.fillPoly([{ x: 57, y: 37 }, { x: 69, y: 16 }, { x: 81, y: 37 }], roof);
    for (const x of [27, 39, 51]) s.out.fillPoly([{ x, y: 78 }, { x, y: 67 }, { x: x + 3, y: 64 }, { x: x + 6, y: 67 }, { x: x + 6, y: 78 }], 0x54506a);
    s.out.fillPoly([{ x: 66, y: 52 }, { x: 66, y: 43 }, { x: 72, y: 43 }, { x: 72, y: 52 }], 0x54506a); b.line(GOLD[2], 69, 16, 69, 7); b.line(GOLD[2], 66, 10, 72, 10); b.stamp(null);
    s.hill(won ? 0x83a474 : lost ? 0x5c6657 : 0x7f9170, 86, 3, 8); s.mist(lost ? 0xa6a596 : 0xf4efd6, 92, 31, 0.4);
    s.ground(RUSH, s.hill(0, 104, 2, 7), 153);
    if (lost) s.water(BOG[0], BOG[1], 122);
    else for (const [x, y, r] of [[222, 122, 26], [30, 124, 18], [150, 118, 12]] as const) { s.oval(BOG[0], x, y, r, r * 0.22, 0.9); s.oval(BOG[1], x - 3, y - 1, r * 0.6, r * 0.08, 0.7); }
    reeds(s, 240, 126, 1); reeds(s, 14, 122, 2); if (!won) reeds(s, 146, 118, 3);

    const pedlar = (x: number, y: number, left: boolean, o: Partial<Folk>, busy: 'tray' | 'toe'): void => {
      s.shadow(x, y, 13);
      s.put(x, y, left, (k) => { k.ball(LEATHER, -13, -22, 9, 12); k.stamp(); folk(k, { ...PEDLAR, ...o }); if (busy === 'tray') tray(k, 17, -20); else toe(k, 15, -44); });
    };
    if (won) {
      pedlar(214, 134, true, { face: 'weeping' }, 'tray');
      for (const [x, y] of [[30, 134], [172, 130]] as const) { s.shadow(x, y, 13); s.put(x, y, x > 100, (k) => folk(k, { ...MONK, skin: x > 100 ? 'deep' : 'fair', face: 'weeping', arms: 'up' })); }
    } else if (!lost) {
      pedlar(206, 128, false, { face: 'happy', arms: 'out' }, 'tray');
      s.shadow(30, 132, 13); s.put(30, 132, true, (k) => folk(k, { ...MONK, arms: 'out', face: 'aghast' }));
    } else { s.ground(RUSH, (x) => Math.min(160, Math.round(122 + Math.max(0, 204 - x) ** 1.25 * 0.9)), 154); pedlar(218, 138, true, { face: 'happy', arms: 'wave' }, 'toe'); }
    const spots = won
      ? [{ x: 112, y: 149, pose: 'lift' }, { x: 70, y: 147, pose: 'cheer' }, { x: 150, y: 154, pose: 'cheer', flip: true }, { x: 36, y: 156, pose: 'cheer' }] as const
      : lost ? [{ x: 122, y: 152, pose: 'cheer', bare: true }, { x: 76, y: 148, pose: 'cheer', bare: true }, { x: 36, y: 153, pose: 'cheer', bare: true }, { x: 158, y: 160, pose: 'cheer', bare: true }] as const
        : [{ x: 134, y: 148, pose: 'point' }, { x: 92, y: 146, pose: 'ready' }, { x: 60, y: 153, pose: 'stand' }, { x: 172, y: 154, pose: 'ready' }] as const;
    const at = enter(s, cast, spots);
    if (lost) spots.slice(0, cast.who.length).forEach(({ x, y }) => s.wade(BOG[0], BOG[1], x, y, 24));
    if (lost && at[0]) stars(s, at[0].head[0], at[0].head[1] - 16);
    if (won && at[0]) {
      const x = at[0].head[0] + 1, y = at[0].head[1] - 18;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.line(i % 2 ? 0xfff3b0 : 0xffd45a, x + Math.cos(a) * 14, y - 5 + Math.sin(a) * 14, x + Math.cos(a) * (i % 2 ? 20 : 26), y - 5 + Math.sin(a) * (i % 2 ? 20 : 26)); }
      b.stamp(null); toe(b, x, y, 1.2);
    }
  },
};
