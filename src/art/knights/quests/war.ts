// src/art/knights/quests/war.ts — wars: your camp on this side, a great many of them on the other.
import { mix, noise2 } from '../../pixel';
import { drawBanner } from '../gear';
import { CREAM, GOLD, livery, WOOD, type Livery, type Ramp } from '../palette';
import { decorArt } from '../village/decor';
import { stars } from './props';
import { enter, type Scene } from './scene';
import type { Spot } from './cast';
import type { Stage } from './stage';

const TURF: Ramp = [0x2d3a2c, 0x4d6136, 0x748743, 0xa0ad55, 0xd2d27d];
const TRAMPLED: Ramp = [0x2f2830, 0x54443d, 0x786349, 0x9c835b, 0xc9b183];

/** The other side: a crowd of hats, pikes and flags, too far off to be anybody. */
function army({ b }: Stage, top: (x: number) => number, c: Livery, mood: 'waiting' | 'beaten' | 'smug'): void {
  for (let i = 0; i < 46; i++) {
    const x = 20 + i * 5 + noise2(i, 1, 31) * 3, y = top(Math.round(x)) + 2 + (i % 3) * 3;
    if (mood === 'beaten' && i % 3 === 0) continue;
    const up = mood === 'smug' ? (i % 2) * 2 : 0;
    if (mood === 'waiting') b.line(0x4b3a3a, x + 2, y, x + 2 + (i % 2), y - 15);
    b.poly(c.cloth, i % 2 ? 2 : 1, x - 2, y - 5 - up, x + 2, y - 5 - up, x + 2, y - up, x - 2, y - up);
    b.line(0x8a8fa6, x - 1, y - 7 - up, x + 1, y - 7 - up); b.line(0xedb48c, x - 1, y - 6 - up, x + 1, y - 6 - up);
    if (mood === 'smug') { b.line(0xedb48c, x - 3, y - 9 - up, x - 2, y - 7 - up); b.line(0xedb48c, x + 3, y - 9 - up, x + 2, y - 7 - up); }
  }
  b.stamp(null);
  for (const x of [38, 96, 158, 226]) {
    const y = top(x);
    b.line(0x4b3a3a, x, y + 4, x, y - 24);
    b.poly(mood === 'beaten' ? CREAM : c.cloth, mood === 'beaten' ? 4 : 2, x, y - 24, x + 13, y - 22, x + 9, y - 19, x + 13, y - 15, x, y - 15); b.stamp();
  }
}

function arrow({ b }: Stage, x: number, y: number, turn: number): void {
  b.at(x, y, turn, () => { b.line(WOOD[3], 0, 0, 0, -15); b.stamp(); b.line(0xffffff, -1, -15, -1, -12); b.line(0xffffff, 1, -15, 1, -12); b.stamp(null); });
}

export const war: Scene = {
  says: {
    away: '{party} at the edge of their camp, looking across a river at an awful lot of soldiers.',
    won: '{party} cheering under the house banner. Across the river, the other side has run up white flags.',
    lost: '{party} worn out beside a torn banner, with arrows all round. Across the river, the other side is waving.',
  },
  paint(s, cast) {
    const { b } = s, { ending, c } = cast, lost = ending === 'lost', won = ending === 'won';
    // They never wear your colours.
    const them = livery(cast.house === 'silverwind' || cast.house === 'shadow' ? 'rusty-hedge' : 'silverwind');
    s.sky(won ? [0x4f9fd6, 0x7fc0e6, 0xb8dfe8, 0xf6efd0] : lost ? [0x4a4560, 0x6f5a6e, 0x97716f, 0xc09073] : [0x59599a, 0x9a6d9c, 0xdb8a83, 0xf9b071, 0xffd985], 0, 84);
    s.hill(won ? 0x86b3ac : lost ? 0x6d5c6b : 0xa87590, 50, 7, 4);
    const ridge = s.hill(won ? 0x6d9c67 : lost ? 0x5a5358 : 0x83685f, 68, 4, 6);
    army(s, ridge, them, won ? 'beaten' : lost ? 'smug' : 'waiting');
    // The river between.
    for (let y = 87; y < 104; y++) for (let x = 0; x < 256; x++) {
      const n = noise2((x + y * 3) >> 3, y, 41);
      s.out.set(x, y, mix(won ? 0x4c9ac4 : lost ? 0x5b6d84 : 0xa7788f, 0xffffff, n > 0.82 ? 0.45 : n < 0.2 ? 0.05 : 0.14));
    }
    s.ground(lost ? TRAMPLED : TURF, s.hill(0, 104, 3, 8), 21);
    const tent = decorArt('tent', c);
    s.shadow(26, 126, 26); s.out.blit(tent.buf, 26 - tent.x, 126 - tent.y);
    if (lost) for (const [x, y, a] of [[72, 131, 20], [146, 124, -14], [158, 128, 8], [214, 130, 24], [238, 146, -18], [100, 156, 12], [22, 104, 34]] as const) arrow(s, x, y, a);

    // Your banner, planted in the turf.
    const emblem = cast.who[0]?.look.emblem ?? 'cross';
    b.at(won ? 146 : 60, won ? 128 : 134, lost ? 17 : 0, () => {
      b.limb(WOOD, [0, 0], [0, -62], 1.8); b.stamp();
      drawBanner(b, c, emblem, 0, -58, lost ? -1.5 : 0.8);
    });
    const spots: readonly Spot[] = won
      ? [{ x: 186, y: 147, pose: 'cheer' }, { x: 104, y: 145, pose: 'cheer' }, { x: 226, y: 139, pose: 'cheer', flip: true }, { x: 66, y: 141, pose: 'cheer' }]
      : lost ? [{ x: 122, y: 146, pose: 'sit' }, { x: 194, y: 149, pose: 'flat' }, { x: 86, y: 142, pose: 'sit' }, { x: 224, y: 136, pose: 'sit', flip: true }]
        : [{ x: 194, y: 148, pose: 'ready' }, { x: 148, y: 145, pose: 'stand' }, { x: 104, y: 147, pose: 'stand' }, { x: 228, y: 142, pose: 'point' }];
    const at = enter(s, cast, spots);
    if (lost && at[1]) stars(s, at[1].head[0], at[1].head[1] - 13);
    if (won) s.scatter([GOLD[3], c.cloth[3], c.trim[3], 0xffffff], 60, 7, 6, 100);
  },
};
