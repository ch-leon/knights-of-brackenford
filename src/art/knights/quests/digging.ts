// src/art/knights/quests/digging.ts — "The map in the cheese".
import { noise2 } from '../../pixel';
import type { Brush } from '../brush';
import { CREAM, GOLD, IRON, WOOD, type Ramp } from '../palette';
import { drawShield } from '../gear';
import { folk } from './folk';
import { chest, map, stars } from './props';
import { enter, type Scene } from './scene';
import type { Spot } from './cast';
import type { Stage } from './stage';

const STUBBLE: Ramp = [0x6a4a2c, 0x99703a, 0xcaa04c, 0xe8c76c, 0xfbeaa8];
const RIND: Ramp = [0x8a4a1c, 0xc77a28, 0xf0ab3c, 0xffd06a, 0xffeeb0];
const EARTH: Ramp = [0x2f2028, 0x4f362f, 0x78543a, 0x9c734c, 0xc49a68];

const WELL = ['x.x.xxx.x...x..', 'x.x.x...x...x..', 'xxx.xx..x...x..', 'xxx.x...x...x..', 'x.x.xxx.xxx.xxx'], DONE = ['xx..xxx.x.x.xxx', 'x.x.x.x.xxx.x..', 'x.x.x.x.xxx.xx.', 'x.x.x.x.xxx.x..', 'xx..xxx.x.x.xxx'];

/** The harvest cheese. It keeps getting smaller. */
function cheese(s: Stage, x: number, y: number): void {
  const { b } = s; s.shadow(x, y, 30);
  b.poly(RIND, (px) => (px < x - 12 ? 3 : px > x + 14 ? 1 : 2), x - 28, y - 26, x + 28, y - 26, x + 28, y - 3, x + 18, y + 2, x - 18, y + 2, x - 28, y - 3); b.stamp();
  b.ball(RIND, x, y - 26, 28, 8, 0, 0.5); b.stamp();
  // Somebody has had a slice.
  b.poly(CREAM, 2, x - 1, y - 27, x + 22, y - 21, x + 9, y - 18); b.poly(RIND, 4, x - 1, y - 27, x + 9, y - 18, x + 9, y + 1, x - 1, y - 6); b.stamp();
  for (const [dx, dy, r] of [[-18, -14, 3], [-8, -6, 2], [18, -11, 3], [4, -14, 1.6]] as const) b.ball(RIND, x + dx, y + dy, r, r, 0, -0.9);
  b.stamp(null);
}
function spade(b: Brush, x: number, y: number, turn: number): void {
  b.at(x, y, turn, () => { b.limb(WOOD, [0, 0], [0, -24], 1.3); b.limb(WOOD, [-4, -25], [4, -25], 1.2); b.stamp(); b.poly(IRON, 3, -5, 0, 5, 0, 4, 9, 0, 12, -4, 9); b.stamp(); });
}
function hole(s: Stage, x: number, y: number, r: number): void {
  const { b } = s;
  b.ball(EARTH, x + r * 1.25, y - 3, r * 0.62, r * 0.42); b.stamp(); s.oval(EARTH[3], x, y, r + 2, r * 0.34 + 1.5, 1); s.oval(EARTH[0], x, y + 1, r, r * 0.34, 1);
}

export const digging: Scene = {
  says: {
    away: '{party} in a harvest field, reading a map with a hole in it. Behind them the whole village is running past with spades.',
    won: '{party} cheering beside an open chest and a fine shield. A sign next to it says "well done".',
    lost: '{party} at night in a field full of holes, some of them in the holes. The cheese is watching.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    s.sky(lost ? [0x23264d, 0x343a68, 0x4d5583, 0x6d739a] : won ? [0x4f9fd6, 0x82c4e8, 0xc4e6e6, 0xfff0c4] : [0x5fa5d2, 0x9accde, 0xe6e2be, 0xffd890], 0, 96);
    if (lost) { b.ball([0xe9ecd8, 0xe9ecd8, 0xf5f4e0, 0xfffdee, 0xffffff], 198, 26, 12); b.stamp(null); s.scatter([0xffffff, 0xc9d4ff], 26, 41, 2, 60); }
    s.hill(lost ? 0x3f4a6c : 0x9dbb86, 70, 8, 3); s.hill(lost ? 0x4b5468 : 0xc2b465, 86, 4, 8);
    s.ground(STUBBLE, s.hill(0, 100, 3, 4), 161);
    for (const [x, y] of [[24, 106], [66, 103], [234, 105]] as const) { b.poly(STUBBLE, (px) => (Math.floor(px) % 3 === 0 ? 1 : 3), x - 7, y, x - 3, y - 11, x - 7, y - 20, x + 7, y - 20, x + 3, y - 11, x + 7, y); b.stamp(); b.line(EARTH[1], x - 3, y - 11, x + 3, y - 11); b.stamp(null); }
    cheese(s, won ? 40 : 222, won ? 124 : 122);
    if (ending === 'away') for (let i = 0; i < 4; i++) {
      const x = 26 + i * 43, y = 114 + (i % 2) * 4; s.shadow(x, y, 9);
      s.put(x, y, false, (k) => { spade(k, -10, -28, -118); folk(k, { gown: [0x7b4fa3, 0x2f8f83, 0xc9533f, 0x4a6bbd][i]!, hat: (['straw', 'cap', 'wimple', 'straw'] as const)[i]!, skin: (['tan', 'deep', 'pale', 'brown'] as const)[i]!, face: 'happy', arms: i % 2 ? 'out' : 'up' }); });
    }
    if (won) {
      hole(s, 164, 142, 24); chest(s, 164, 143);
      b.at(206, 135, 5, () => { drawShield(b, 'heater', cast.c, cast.who[0]?.look.emblem ?? 'cross'); b.stamp(); });
      b.limb(WOOD, [230, 122], [230, 98], 1.8); b.stamp(); b.poly(WOOD, 3, 210, 83, 250, 83, 250, 100, 210, 100); b.stamp();
      for (const [row, word] of [WELL, DONE].entries()) b.grid(word, { x: EARTH[0] }, 230, 88 + row * 7);
      b.stamp(null);
    }
    if (lost) for (const [x, y, r] of [[34, 118, 9], [92, 114, 8], [150, 116, 9], [178, 128, 9], [60, 130, 10], [224, 140, 13], [24, 150, 14]] as const) hole(s, x, y, r);
    const spots: readonly Spot[] = won
      ? [{ x: 112, y: 149, pose: 'cheer' }, { x: 66, y: 147, pose: 'cheer' }, { x: 236, y: 156, pose: 'cheer', flip: true }, { x: 26, y: 153, pose: 'cheer' }]
      : lost ? [{ x: 106, y: 152, pose: 'sit' }, { x: 164, y: 154, pose: 'flat' }, { x: 224, y: 156, pose: 'cheer', bare: true, flip: true }, { x: 60, y: 146, pose: 'sit' }]
        : [{ x: 122, y: 149, pose: 'read' }, { x: 176, y: 147, pose: 'point', flip: true }, { x: 78, y: 150, pose: 'stand' }, { x: 214, y: 154, pose: 'point' }];
    const at = enter(s, cast, spots);
    if (ending === 'away' && at[0]) { const [x, y] = at[0].hand; map(s, x + 3, y - 1, 188); b.ball(RIND, x + 7, y + 2, 2.4, 2.4, 0, -1.2); b.stamp(null); }
    if (lost) {
      spade(b, 132, 140, 14);
      if (at[2]) { s.oval(EARTH[3], 224, 150, 17, 6, 1); s.oval(EARTH[2], 224, 154, 24, 7, 1); for (let i = 0; i < 30; i++) s.out.set(202 + noise2(i, 1, 162) * 44, 147 + noise2(i, 2, 162) * 12, EARTH[i % 2 ? 1 : 3]); }
      s.dark(0x171a3d, 0.5, [{ x: 198, y: 26, r: 60 }, { x: 118, y: 140, r: 96 }]);
      if (at[1]) stars(s, at[1].head[0], at[1].head[1] - 13); if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 13);
    }
    if (won) s.scatter([GOLD[3], 0xffffff, cast.c.cloth[3]], 50, 43, 6, 90);
  },
};
