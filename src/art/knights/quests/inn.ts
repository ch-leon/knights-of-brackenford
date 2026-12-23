// src/art/knights/quests/inn.ts — "The heir is missing again".
import { noise2, shade } from '../../pixel';
import type { Brush } from '../brush';
import { CREAM, GOLD, IRON, WOOD, type Ramp } from '../palette';
import { folk, type Folk } from './folk';
import { stars } from './props';
import { enter, type Scene } from './scene';
import type { Stage } from './stage';

const HEIR: Folk = { gown: 0x4a78c4, hat: 'crown', hair: 0xe0b050 };
const KEEPER: Folk = { gown: 0xb8683a, hair: 0x3a2a35, skin: 'brown', wide: 1.3, beard: true };
const CRUST: Ramp = [0x7a3f1c, 0xb8692c, 0xe09a48, 0xf8c878, 0xffe8b4];

export function bun(b: Brush, x: number, y: number, r = 4): void { b.ball(CRUST, x, y, r, r * 0.75); b.stamp(); b.line(CREAM[3], x - 1, y - r * 0.4, x + 1, y - r * 0.4); b.stamp(null); }
function tray(b: Brush, x: number, y: number): void { b.poly(WOOD, 3, x - 14, y, x + 14, y, x + 12, y + 3, x - 12, y + 3); b.stamp(); for (const dx of [-9, 0, 9]) bun(b, x + dx, y - 3); bun(b, x - 4, y - 8); bun(b, x + 5, y - 8); }

/** Two house fronts: an inn with a stair up the outside, and the bakery next door. */
function street(s: Stage, dusk: boolean): void {
  const { b } = s, plaster = dusk ? 0xbfa38f : 0xe6d3ab, beam = 0x6a4532;
  const front = (x0: number, x1: number, tone: number, roof: number): void => {
    for (let y = 22; y < 116; y++) for (let x = x0; x < x1; x++) s.out.set(x, y, noise2(x >> 2, y >> 2, 171) < 0.2 ? shade(tone, 0.94) : tone);
    for (const x of [x0, x1 - 5]) for (let y = 22; y < 116; y++) for (let k = 0; k < 5; k++) s.out.set(x + k, y, k === 0 ? shade(beam, 1.25) : beam);
    for (const y of [22, 64]) for (let x = x0; x < x1; x++) for (let k = 0; k < 4; k++) s.out.set(x, y + k, k === 0 ? shade(beam, 1.25) : beam);
    for (let y = 0; y < 22; y++) for (let x = x0 - 4; x < x1 + 4; x++) s.out.set(x, y, y % 6 === 5 || (x + (Math.floor(y / 6) % 2) * 5) % 10 === 0 ? shade(roof, 0.78) : roof);
  };
  // Whatever is between them is dark, and probably cats.
  for (let y = 0; y < 116; y++) for (let x = 0; x < 256; x++) s.out.set(x, y, 0x2f2838);
  front(0, 138, plaster, 0x9c5548); front(146, 256, dusk ? 0xb59aa0 : 0xf0c9a8, 0x5f7a94);
  const pane = (x: number, y: number, w: number, h: number): void => { b.poly(WOOD, 1, x - 2, y - 2, x + w + 2, y - 2, x + w + 2, y + h + 2, x - 2, y + h + 2); b.stamp(); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s.out.set(x + i, y + j, i % 9 === 8 || j % 9 === 8 ? 0x8a5a34 : dusk ? 0xffd070 : 0xffe3a0); };
  pane(22, 34, 18, 20); pane(62, 34, 18, 20); pane(24, 76, 20, 22); pane(162, 34, 16, 20); pane(218, 34, 16, 20);
  // The shop window, wide, with a shelf.
  b.poly(WOOD, 1, 176, 70, 244, 70, 244, 106, 176, 106); b.stamp(); for (let y = 73; y < 104; y++) for (let x = 179; x < 241; x++) s.out.set(x, y, 0xffd98c);
  b.poly(WOOD, 1, 152, 74, 170, 74, 170, 116, 152, 116); b.stamp(); b.dot(GOLD[3], 166, 96); b.stamp(null);
  b.poly(WOOD, 1, 62, 74, 84, 74, 84, 116, 62, 116); b.stamp(); b.dot(GOLD[3], 79, 96); b.stamp(null);
  for (let i = 0; i < 8; i++) b.poly(i % 2 ? CREAM : [0xa33a3a, 0xa33a3a, 0xd8574a, 0xf07a68, 0xf07a68], 3, 172 + i * 9.5, 64, 181.5 + i * 9.5, 64, 181.5 + i * 9.5, 74, 176.7 + i * 9.5, 77, 172 + i * 9.5, 74);
  b.stamp();
  // Signs: a mug and a loaf.
  for (const x of [50, 160]) { b.line(IRON[1], x, 61, x + 14, 61); b.stamp(); b.poly(WOOD, 3, x, 64, x + 14, 64, x + 14, 78, x, 78); b.stamp(); }
  b.poly(GOLD, 3, 53, 67, 59, 67, 59, 75, 53, 75); b.line(GOLD[1], 60, 69, 62, 71, 60, 73); b.line(0xffffff, 53, 67, 59, 67); b.stamp(null); bun(b, 167, 71, 4.6);
}

function stairs({ b }: Stage): void {
  for (let i = 0; i < 9; i++) { const x = 92 + i * 5, y = 70 + i * 6; b.poly(WOOD, (_x, py) => (py < y + 2 ? 3 : 1), x, y, x + 14, y, x + 14, y + 5, x, y + 5); b.stamp(); }
  b.limb(WOOD, [94, 50], [138, 100], 1.5); for (const [x, y] of [[94, 50], [116, 75], [138, 100]] as const) b.limb(WOOD, [x, y], [x, y + 22], 1.5); b.stamp();
}

export const inn: Scene = {
  says: {
    away: '{party} asking an innkeeper if anyone has seen the heir. In the bakery window next door is somebody in a crown, making buns.',
    won: '{party} cheering outside a bakery with the heir, who is still in the crown and has brought a tray of buns.',
    lost: '{party} at the bottom of the inn\'s outside stairs with the bill. The heir is strolling past and wondering where everyone was.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    street(s, lost); stairs(s);
    for (let y = 116; y < 160; y++) for (let x = 0; x < 256; x++) { const row = Math.floor(Math.sqrt(y - 115) * 1.6), wide = 9 + row * 1.4, i = Math.floor((x + (row % 2) * wide * 0.5) / wide), n = noise2(i, row, 172), c = lost ? 0x877c8c : 0xb9ab9b; s.out.set(x, y, y < 118 ? 0x4b4256 : (x + (row % 2) * wide * 0.5) % wide < 1 ? shade(c, 0.72) : n < 0.3 ? shade(c, 0.9) : n > 0.8 ? shade(c, 1.08) : c); }
    if (ending === 'away') {
      // In the window, behind the counter, not hiding at all.
      const shop = (k: Brush): void => { folk(k, { ...HEIR, face: 'happy', arms: 'out' }); k.poly(CREAM, 2, -6, -24, 7, -24, 8, -12, -7, -12); k.stamp(); };
      s.put(202, 122, false, shop); tray(b, 224, 100); b.poly(WOOD, (_x, y) => (y < 105 ? 3 : 1), 174, 103, 246, 103, 246, 109, 174, 109); b.stamp();
      for (let y = 109; y < 116; y++) for (let x = 176; x < 247; x++) s.out.set(x, y, 0xf0c9a8);
      for (let y = 116; y < 124; y++) for (let x = 176; x < 230; x++) s.out.set(x, y, y < 118 ? 0x4b4256 : noise2(x >> 3, y >> 1, 173) < 0.3 ? shade(0xb9ab9b, 0.9) : 0xb9ab9b);
      s.shadow(66, 126, 14); s.put(66, 126, false, (k) => folk(k, { ...KEEPER, arms: 'hips' }));
    }
    if (won) { for (const x of [190, 210, 230]) bun(b, x, 100, 5); s.shadow(202, 143, 13); s.put(202, 143, true, (k) => { folk(k, { ...HEIR, face: 'happy', arms: 'out' }); tray(k, 22, -24); }); }
    if (lost) {
      for (const x of [190, 210, 230]) bun(b, x, 100, 5);
      s.shadow(210, 139, 13); s.put(210, 139, true, (k) => { folk(k, { ...HEIR, face: 'plain', arms: 'out' }); bun(k, 20, -27, 4.4); });
      s.put(98, 72, false, (k) => folk(k, { ...KEEPER, face: 'cross', arms: 'wave' }));
    }
    const at = enter(s, cast, won
      ? [{ x: 144, y: 149, pose: 'cheer' }, { x: 98, y: 147, pose: 'cheer' }, { x: 236, y: 155, pose: 'cheer', flip: true }, { x: 54, y: 151, pose: 'cheer' }]
      : lost ? [{ x: 134, y: 150, pose: 'flat' }, { x: 74, y: 149, pose: 'sit' }, { x: 32, y: 147, pose: 'sit' }, { x: 176, y: 157, pose: 'sit', flip: true }]
        : [{ x: 108, y: 146, pose: 'point', flip: true }, { x: 146, y: 150, pose: 'stand', flip: true }, { x: 30, y: 152, pose: 'stand' }, { x: 188, y: 154, pose: 'stand', flip: true }]);
    if (lost && at[0]) {
      // The bill, which goes on a bit.
      b.poly(CREAM, (_x, y) => (y > 140 ? 2 : 3), 146, 128, 156, 126, 159, 140, 168, 149, 160, 154, 149, 143); b.stamp(); for (let i = 0; i < 5; i++) b.line(0x8a6a4a, 149 + i * 1.2, 131 + i * 3.4, 154 + i * 1.4, 130 + i * 3.4); b.stamp(null);
      stars(s, at[0].head[0], at[0].head[1] - 13);
    }
    if (won) s.scatter([GOLD[3], CREAM[3], cast.c.cloth[3]], 50, 45, 6, 110);
  },
};
