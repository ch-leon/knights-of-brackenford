// src/art/knights/quests/valley.ts — "The duke's turn to invade".
import { mix, noise2 } from '../../pixel';
import type { Brush } from '../brush';
import { CREAM, LEATHER, STEEL, WOOD, livery, type Livery, type Ramp } from '../palette';
import { folk, type Folk } from './folk';
import { stars } from './props';
import { enter, type Scene } from './scene';
import type { Spot } from './cast';
import type { Stage } from './stage';

export const VALE: Ramp = [0x2b4a3a, 0x457045, 0x6b9a4e, 0x9cc062, 0xd8e593];
export const DUKE = (c: Livery): Folk => ({ gown: c.cloth[2], hat: 'plumed', hatColour: c.cloth[1], hair: 0xb9b3bd, beard: true, wide: 1.1, skin: 'tan' });

/** Nine hundred of them, in very straight lines. `wet` has taken its boots off. */
export function pikes({ b }: Stage, c: Livery, wet: boolean, x0: number, x1: number): void {
  for (let row = 0; row < 3; row++) for (let x = x0 + (row % 2) * 5; x < x1; x += 10) {
    const y = 94 + row * 8, droop = wet ? 0.35 + noise2(x, row, 191) * 0.5 : 0;
    b.line(WOOD[row === 2 ? 2 : 1], x + 3, y, x + 3 + 34 * Math.sin(droop), y - 34 * Math.cos(droop)); b.stamp(null); b.dot(STEEL[4], x + 3 + 35 * Math.sin(droop), y - 35 * Math.cos(droop)); b.stamp(null);
    b.poly(c.cloth, x % 3 ? 2 : 1, x - 3, y - 7, x + 3, y - 7, x + 4, y + 2, x - 4, y + 2); b.stamp(); b.ball(wet ? [0xc66b56, 0xed9f78, 0xed9f78, 0xffc79b, 0xffe2bd] : STEEL, x, y - 10, 3.2); b.stamp(); b.dot(0x191629, x - 1, y - 9); b.stamp(null);
  }
}
export function sock(b: Brush, x: number, y: number, color: Ramp): void { b.poly(color, 3, x - 2, y, x + 2, y, x + 2, y + 7, x + 6, y + 9, x + 5, y + 12, x - 2, y + 11); b.stamp(); b.line(CREAM[4], x - 2, y + 2, x + 2, y + 2); b.stamp(null); }
export function letter(b: Brush, x: number, y: number): void { b.poly(CREAM, 3, x - 8, y - 6, x + 8, y - 6, x + 8, y + 6, x - 8, y + 6); b.stamp(); b.line(CREAM[1], x - 7, y - 5, x, y + 1, x + 7, y - 5); b.ball([0xa33a3a, 0xa33a3a, 0xd8475a, 0xf07a68, 0xf07a68], x, y + 1, 2.2); b.stamp(null); }
function cart(b: Brush, x: number, y: number): void {
  b.poly(WOOD, (_x, py) => (Math.floor(py - y) % 5 === 0 ? 0 : 2), x - 42, y - 22, x + 42, y - 22, x + 38, y - 8, x - 38, y - 8); b.limb(WOOD, [x + 40, y - 12], [x + 66, y - 8], 1.8); b.stamp();
  for (const dx of [-24, 24]) { b.ball(LEATHER, x + dx, y - 9, 10); b.stamp(); b.ball(WOOD, x + dx, y - 9, 7.4, 7.4, 0, 0.2); for (let i = 0; i < 4; i++) b.line(WOOD[0], x + dx + Math.cos(i * 0.785) * 7, y - 9 + Math.sin(i * 0.785) * 7, x + dx - Math.cos(i * 0.785) * 7, y - 9 - Math.sin(i * 0.785) * 7); b.stamp(null); b.ball(LEATHER, x + dx, y - 9, 2); b.stamp(null); }
}

export const valley: Scene = {
  says: {
    away: '{party} in a green valley. The duke has arrived, on time, with a great many pikes behind him, and is handing over a lovely letter.',
    won: '{party} cheering. The duke is laughing and waving a sock, and his whole army has hung its socks out to dry.',
    lost: '{party} bandaged up in a cart. The duke, who lent it to them, is waving them off with a handkerchief.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    const them = livery(cast.house === 'lionheart' || cast.house === 'lastlight-ruby' ? 'royal-guard' : 'lionheart');
    s.sky(won ? [0x7f9ab8, 0xa4b9c8, 0xcfd9d4, 0xf3ecd0] : lost ? [0x8a83b0, 0xc79bb0, 0xf2b999, 0xffdca4] : [0x5fa5d2, 0x94cbe4, 0xcfe8e2, 0xf8f0cc], 0, 92);
    const far = won ? 0x86a5a0 : lost ? 0x9a8c9c : 0x8fbbb0;
    for (let x = 0; x < 256; x++) { const top = Math.round(82 - Math.abs(x - 128) ** 1.35 * 0.075 + Math.sin(x / 9) * 1.5); for (let y = Math.max(0, top); y < 160; y++) s.out.set(x, y, y < top + 2 ? mix(far, 0xffffff, 0.3) : far); }
    for (let x = 0; x < 256; x++) { const top = Math.round(94 - Math.max(0, Math.abs(x - 128) - 50) ** 1.3 * 0.09); for (let y = Math.max(0, top); y < 160; y++) s.out.set(x, y, y < top + 2 ? VALE[3] : won ? 0x5f8a62 : lost ? 0x7a8462 : 0x6ea368); }
    if (!lost) pikes(s, them, won, won ? 134 : 128, 256); else pikes(s, them, false, 4, 126);
    s.ground(VALE, s.hill(0, 116, 2, 4), 192);
    if (won) {
      // Washing day.
      b.limb(WOOD, [132, 124], [132, 46], 1.6); b.limb(WOOD, [250, 124], [250, 46], 1.6); b.stamp(); for (let x = 132; x < 250; x++) b.dot(CREAM[3], x, 48 + Math.sin(((x - 132) / 118) * Math.PI) * 6); b.stamp(null);
      for (let i = 0; i < 10; i++) { const x = 141 + i * 11; sock(b, x, 49 + Math.sin(((x - 132) / 118) * Math.PI) * 6, i % 3 ? them.cloth : them.trim); }
      s.oval(0x9fc7d8, 196, 150, 26, 4, 0.7);
    }
    if (won) { s.shadow(204, 145, 13); s.put(204, 145, true, (k) => { folk(k, { ...DUKE(them), face: 'happy', arms: 'wave' }); sock(k, 16, -44, CREAM); }); }
    else if (lost) { s.shadow(38, 136, 13); s.put(38, 136, false, (k) => { folk(k, { ...DUKE(them), face: 'happy', arms: 'wave' }); k.poly(CREAM, 3, 14, -46, 24, -52, 26, -43, 18, -40); k.stamp(); }); }
    else { s.shadow(188, 142, 13); s.put(188, 142, true, (k) => { folk(k, { ...DUKE(them), face: 'happy', arms: 'out' }); letter(k, 25, -25); }); }
    const spots: readonly Spot[] = won
      ? [{ x: 148, y: 149, pose: 'cheer' }, { x: 106, y: 146, pose: 'cheer' }, { x: 66, y: 149, pose: 'cheer' }, { x: 26, y: 154, pose: 'cheer' }]
      : lost ? [{ x: 144, y: 133, pose: 'sit', bare: true }, { x: 178, y: 132, pose: 'sit', bare: true }, { x: 112, y: 134, pose: 'sit', bare: true }, { x: 86, y: 154, pose: 'stand' }]
        : [{ x: 128, y: 148, pose: 'ready' }, { x: 88, y: 145, pose: 'stand' }, { x: 54, y: 149, pose: 'stand' }, { x: 20, y: 154, pose: 'stand' }];
    if (lost) s.shadow(152, 152, 50);
    const at = enter(s, cast, spots);
    if (lost) {
      cart(b, 152, 152);
      // Bandages, tied by somebody kind and in a hurry.
      at.slice(0, 3).forEach((p) => { b.limb(CREAM, [p.head[0] - 9, p.head[1] - 2], [p.head[0] + 9, p.head[1] - 6], 2.2); b.stamp(); b.limb(CREAM, [p.head[0] - 9, p.head[1] - 2], [p.head[0] - 15, p.head[1] + 3], 1.6); b.stamp(); });
      if (at[1]) stars(s, at[1].head[0], at[1].head[1] - 15);
    }
    if (won) s.rain(12);
  },
};
