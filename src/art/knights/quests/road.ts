// src/art/knights/quests/road.ts — "Giant asleep on the north road".
import { dye } from '../../../labs/art/chibi/ink';
import { CREAM, GOLD, LEATHER, SKIN, WOOD, type Ramp } from '../palette';
import { GIANT_HIDE, giantHead, type Mood } from './beasts';
import { stars } from './props';
import { enter, type Scene } from './scene';
import type { Stage } from './stage';

const GRASS: Ramp = [0x2f4a35, 0x4c7040, 0x74984a, 0xa3bf5d, 0xd9e08a];
const SHIRT = dye(0x5f8a5a), PATCH = dye(0xc9893f);

/** Nine days of traffic, which has started selling itself lunch. */
function queue({ b }: Stage, mood: 'bored' | 'cheering' | 'clapping'): void {
  for (const [x, c] of [[14, 0xc9533f], [58, 0x3a78b4]] as const) {
    b.poly(WOOD, 2, x - 13, 88, x + 13, 88, x + 13, 98, x - 13, 98); b.limb(WOOD, [x - 12, 98], [x - 12, 74], 1); b.limb(WOOD, [x + 12, 98], [x + 12, 74], 1); b.stamp();
    for (let i = 0; i < 5; i++) b.poly(dye(i % 2 ? 0xf4ead2 : c), 3, x - 15 + i * 6, 76, x - 9 + i * 6, 76, x - 7 + i * 5, 66, x - 12 + i * 5, 66);
    b.stamp(); for (let i = 0; i < 5; i++) b.ball(dye([0xe8486f, 0xf39a35, 0x9acb52][i % 3]!), x - 9 + i * 4.5, 87, 2.2);
    b.stamp();
  }
  for (let i = 0; i < 11; i++) {
    const x = 6 + i * 11 + (i % 3) * 2, y = 106 + (i % 2) * 3, up = mood === 'cheering' ? i % 2 * 3 : 0, gown = dye([0x7b4fa3, 0x2f8f83, 0xc9533f, 0x4a6bbd, 0xb8862f][i % 5]!);
    b.poly(gown, (px) => (px < x ? 3 : 1), x - 3, y - 9 - up, x + 3, y - 9 - up, x + 4, y - up, x - 4, y - up);
    if (mood === 'cheering') { b.limb(gown, [x - 3, y - 9 - up], [x - 6, y - 16 - up], 1.2); b.limb(gown, [x + 3, y - 9 - up], [x + 6, y - 16 - up], 1.2); }
    if (mood === 'clapping') b.limb(gown, [x, y - 6], [x + 5, y - 8], 1.4);
    b.stamp(); b.ball(SKIN, x, y - 12 - up, 3.6); b.stamp(); b.poly(gown, 1, x - 4, y - 14 - up, x + 4, y - 14 - up, x + 2, y - 17 - up, x - 2, y - 17 - up); b.stamp();
  }
}

/** Boots to beard, right across the road. */
function lying(s: Stage, x: number, y: number, mood: Mood): void {
  const { b } = s;
  s.shadow(x - 30, y, 104);
  for (const dx of [-94, -78]) { b.limb(LEATHER, [x + dx, y - 6], [x + dx + 3, y - 32], 10, 11); b.stamp(); b.limb(WOOD, [x + dx - 9, y - 1], [x + dx - 6, y - 38], 2.4); b.stamp(); }
  b.limb(GIANT_HIDE, [x - 74, y - 13], [x - 40, y - 18], 13, 17); b.stamp();
  b.ball(SHIRT, x - 12, y - 25, 42, 34); b.stamp();
  b.poly(PATCH, (px, py) => ((Math.floor(px) + Math.floor(py)) % 7 === 0 ? 1 : 2), x - 18, y - 48, x - 4, y - 50, x - 2, y - 38, x - 16, y - 36); b.stamp();
  b.line(PATCH[4], x - 19, y - 45, x - 15, y - 44); b.line(PATCH[4], x - 4, y - 46, x - 1, y - 45); b.stamp(null);
  b.poly(LEATHER, (px) => (px < x - 30 ? 3 : 1), x - 49, y - 40, x - 43, y - 47, x - 34, y - 2, x - 43, y - 2); b.poly(GOLD, 3, x - 46, y - 26, x - 38, y - 27, x - 37, y - 17, x - 44, y - 16); b.stamp();
  s.put(x + 26, y, false, (k) => giantHead(k, mood));
  // A hand on the belly.
  b.limb(SHIRT, [x + 22, y - 34], [x + 4, y - 22], 10, 9); b.stamp(); b.ball(SKIN, x - 5, y - 20, 11, 9); b.stamp();
  for (const dy of [-26, -21, -16]) b.limb(SKIN, [x - 10, y + dy], [x - 19, y + dy + 1], 3, 2.6);
  b.stamp();
}

/** Sitting up behind the hedge, and very sorry about all this. */
function sitting(s: Stage, x: number, y: number): void {
  const { b } = s;
  b.ball(SHIRT, x, y - 12, 50, 52); b.stamp();
  b.poly(PATCH, (px, py) => ((Math.floor(px) + Math.floor(py)) % 7 === 0 ? 1 : 2), x + 12, y - 40, x + 26, y - 38, x + 24, y - 26, x + 10, y - 28); b.stamp();
  s.put(x + 8, y - 48, true, (k) => giantHead(k, 'happy'));
  b.limb(SHIRT, [x - 44, y - 34], [x - 58, y - 62], 11, 9); b.stamp(); b.ball(SKIN, x - 61, y - 74, 11, 10); b.stamp();
  for (const dx of [-9, -3, 3, 9]) b.limb(SKIN, [x - 61 + dx, y - 80], [x - 61 + dx * 1.3, y - 91 + Math.abs(dx) * 0.4], 2.8, 2.4);
  b.stamp();
}

const ZED = ['zzzzz', '...z.', '..z..', '.z...', 'zzzzz'];

export const road: Scene = {
  says: {
    away: '{party} looking up at a giant, who is fast asleep across the road. Behind them, the queue has opened a market.',
    won: '{party} cheering with everyone in the queue. The giant has sat up and is waving sorry.',
    lost: '{party} flat on the road beside a giant who has rolled over and slept through it. The queue is clapping.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    s.sky(won ? [0x4f9fd6, 0x86c8ea, 0xc7e8ea, 0xfff2cf] : lost ? [0x8a86b6, 0xc09cb4, 0xefb79a, 0xffd59a] : [0x6fa8d0, 0x9cc6dc, 0xd2e3d8, 0xf6ebc8], 0, 92);
    s.hill(won ? 0x86b8a4 : 0x8fa9a4, 62, 9, 5); s.hill(won ? 0x68a070 : 0x6f9472, 80, 5, 9);
    if (won) sitting(s, 196, 118);
    s.ground(GRASS, s.hill(0, 98, 2, 4), 61);
    for (let y = 106; y < 160; y++) for (let x = 0; x < 256; x++) { const edge = Math.sin(x / 17) * 2; if (y > 112 + edge && y < 156 - edge) s.out.set(x, y, (x * 7 + y * 13) % 53 === 0 ? 0xa48a64 : y < 115 + edge ? 0xe0cda0 : 0xcbb487); }
    queue(s, won ? 'cheering' : lost ? 'clapping' : 'bored');
    if (!won) lying(s, 184, lost ? 142 : 132, 'asleep');
    if (!won) for (const [x, y, k] of [[214, 62, 0], [226, 48, 1], [240, 32, 2]] as const) { b.grid(ZED, { z: 0xffffff }, x, y - (lost ? 0 : 6)); if (k) b.grid(ZED, { z: 0xffffff }, x + 1, y - (lost ? 0 : 6)); b.stamp(); }
    if (won) { b.line(WOOD[3], 214, 122, 226, 144); b.stamp(); b.ball(GOLD, 213, 120, 5, 5.4); b.poly(GOLD, 2, 206, 124, 220, 124, 218, 121, 208, 121); b.stamp(); for (const [x, y] of [[202, 114], [224, 113]] as const) b.line(CREAM[4], x, y, x + (x < 210 ? -4 : 4), y - 3); b.stamp(null); }
    const at = enter(s, cast, won
      ? [{ x: 112, y: 150, pose: 'cheer' }, { x: 160, y: 152, pose: 'cheer', flip: true }, { x: 64, y: 151, pose: 'cheer' }, { x: 26, y: 154, pose: 'cheer' }]
      : lost ? [{ x: 122, y: 153, pose: 'flat' }, { x: 66, y: 151, pose: 'flat' }, { x: 190, y: 156, pose: 'flat', flip: true }, { x: 26, y: 148, pose: 'sit' }]
        : [{ x: 92, y: 151, pose: 'point' }, { x: 56, y: 148, pose: 'stand' }, { x: 126, y: 154, pose: 'ready' }, { x: 22, y: 153, pose: 'stand' }]);
    if (lost && at[0]) stars(s, at[0].head[0], at[0].head[1] - 13);
  },
};
