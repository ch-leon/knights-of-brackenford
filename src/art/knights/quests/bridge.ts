// src/art/knights/quests/bridge.ts — "The bridge trolls unite".
import { dye } from '../../../labs/art/chibi/ink';
import { noise2 } from '../../pixel';
import { CREAM, WOOD, type Ramp } from '../palette';
import { troll } from './beasts';
import { stars, STONE } from './props';
import { enter, type Scene } from './scene';
import type { Spot } from './cast';
import type { Stage } from './stage';

const BANK: Ramp = [0x2f4a35, 0x4b6d3f, 0x74964a, 0xa4bf5e, 0xdbe28e];

/** Demands. The goat one is non-negotiable. */
function placard({ b }: Stage, x: number, y: number, kind: 'goat' | 'words'): void {
  b.limb(WOOD, [x, y], [x, y - 40], 1.5); b.stamp(); b.poly(CREAM, 3, x - 15, y - 60, x + 15, y - 60, x + 15, y - 38, x - 15, y - 38); b.stamp();
  if (kind === 'words') { for (let i = 0; i < 4; i++) b.line(0x8a2320, x - 11, y - 56 + i * 5, x + (i % 2 ? 6 : 11), y - 56 + i * 5); b.stamp(null); return; }
  const g = dye(0x6d6172); b.ball(g, x - 1, y - 49, 6, 3.6); b.ball(g, x + 6, y - 53, 3, 2.6); for (const dx of [-5, 3]) b.line(g[1], x + dx, y - 47, x + dx, y - 42); b.line(g[0], x + 6, y - 56, x + 4, y - 58); b.stamp(null);
  b.line(0xd8433f, x - 11, y - 40, x + 11, y - 58); b.line(0xd8433f, x - 11, y - 41, x + 11, y - 59); b.stamp(null);
}

function span({ b }: Stage, y: number): void {
  const brick = (px: number, py: number): 0 | 1 | 2 | 3 => { const row = Math.floor(py / 6), off = (row % 2) * 6; return (Math.floor(py) % 6 === 0 || Math.floor(px + off) % 12 === 0 ? 1 : (Math.floor((px + off) / 12) * 7 + row * 3) % 5 === 0 ? 3 : 2); };
  const v: number[] = [70, y + 3, 100, y - 5, 163, y - 9, 226, y - 5, 256, y + 3, 256, 142];
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; v.push(163 + Math.cos(a) * 54, 142 - Math.sin(a) * 34); }
  b.poly(STONE, brick, ...v, 70, 142); b.stamp();
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; b.ball(STONE, 163 + Math.cos(a) * 58, 142 - Math.sin(a) * 38, 5, 4.4, 0, 0.1); b.stamp(); }
  b.poly(STONE, 3, 68, y + 4, 100, y - 4, 163, y - 8, 226, y - 4, 257, y + 4, 257, y - 1, 226, y - 9, 163, y - 13, 100, y - 9, 68, y - 1); b.stamp();
}

export const bridge: Scene = {
  says: {
    away: '{party} at the foot of a stone bridge. Two trolls are standing on it with placards, one of which is against goats.',
    won: '{party} cheering on the riverbank. The trolls have put down their placards and are cheering too.',
    lost: '{party} up to the chest in the river under the bridge. The trolls are waving.',
  },
  paint(s, cast) {
    const { ending } = cast, lost = ending === 'lost', won = ending === 'won', [deep, light] = [lost ? 0x35566e : 0x2f7d9c, lost ? 0x9cb6c0 : 0xa8e0e6];
    s.sky(lost ? [0x687393, 0x8f95ab, 0xb9b3b6, 0xd8c8b4] : won ? [0x4f9fd6, 0x86c8ea, 0xd2ecdf, 0xfff3c8] : [0x7f9fcf, 0xa9c1da, 0xdcd9cf, 0xfae5bd], 0, 88);
    s.hill(0x8aaba2, 58, 9, 8); s.hill(0x6b9376, 78, 5, 2);
    s.water(deep, light, 96);
    span(s, 96);
    for (const [x, y, w] of [[126, 90, 0], [204, 92, 1]] as const) {
      s.put(x + (won ? 14 : 0), y, true, (k) => troll(k, won ? 'happy' : lost ? 'happy' : 'cross', won || lost ? 'up' : 'down'));
      if (ending === 'away') placard(s, x - 33, y + 1, w ? 'words' : 'goat');
    }
    s.water(deep, light, 143);
    const { out } = s;
    // The near bank, on the left, where it is dry.
    for (let y = 104; y < 160; y++) for (let x = 0; x < 256; x++) if (x < (lost ? 26 : 150) + Math.sin(y / 5) * 5 + (y - 130) * (lost ? 0.3 : 1.5)) out.set(x, y, y < 107 ? BANK[3] : noise2(x >> 2, y >> 1, 141) < 0.28 ? BANK[1] : BANK[2]);
    if (won) { const { b } = s; b.at(196, 154, 70, () => { b.limb(WOOD, [0, 0], [0, -30], 1.5); b.stamp(); b.poly(CREAM, 3, -13, -48, 13, -48, 13, -28, -13, -28); b.stamp(); }); s.wade(deep, light, 214, 156, 4, 30); }
    if (lost) {
      const spots: readonly Spot[] = [{ x: 146, y: 172, pose: 'point', bare: true }, { x: 92, y: 168, pose: 'cheer', bare: true }, { x: 200, y: 170, pose: 'cheer', bare: true, flip: true }, { x: 52, y: 174, pose: 'point', bare: true }], at = enter(s, cast, spots);
      spots.forEach((p, i) => { if (at[i]) s.wade(deep, light, p.x, p.y, 25, 23); });
      if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 14);
      return;
    }
    enter(s, cast, won
      ? [{ x: 112, y: 152, pose: 'cheer' }, { x: 66, y: 149, pose: 'cheer' }, { x: 26, y: 153, pose: 'cheer' }, { x: 148, y: 156, pose: 'cheer' }]
      : [{ x: 92, y: 151, pose: 'point' }, { x: 54, y: 148, pose: 'stand' }, { x: 20, y: 152, pose: 'stand' }, { x: 130, y: 155, pose: 'ready' }]);
  },
};
