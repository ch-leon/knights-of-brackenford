// src/art/knights/quests/tor.ts — "One griffin, slightly used".
import { noise2 } from '../../pixel';
import { type Ramp } from '../palette';
import { griffin, millersHat } from './beasts';
import { heart, stars, STONE } from './props';
import { enter, type Scene } from './scene';
import type { Stage } from './stage';

const FELL: Ramp = [0x2c4148, 0x48655a, 0x6c8a63, 0x9cb277, 0xd6dca0];

function sheep({ b }: Stage, x: number, y: number, left: boolean): void {
  const d = left ? -1 : 1, wool: Ramp = [0x9a94a8, 0xc9c4cf, 0xf1ede8, 0xffffff, 0xffffff], face: Ramp = [0x1f1a2c, 0x2f2838, 0x463c4e, 0x5e5266, 0x7a6d80];
  for (const dx of [-5, 5]) b.limb(face, [x + dx, y - 5], [x + dx, y], 1.4);
  b.stamp(); for (const [dx, dy, r] of [[-6, -9, 5], [0, -11, 6], [6, -9, 5], [0, -7, 6]] as const) b.ball(wool, x + dx, y + dy, r, r * 0.85);
  b.stamp(); b.ball(face, x + 11 * d, y - 12, 4, 4.4); b.stamp(); b.dot(0xffffff, x + 12 * d, y - 13); b.dot(0xffffff, x + 10 * d, y - 13); b.stamp(null);
}
function crag({ b }: Stage, x: number, y: number, w: number, h: number): void {
  b.poly(STONE, (px, py) => ((Math.floor((px + py * 0.6) / 7) + Math.floor((py - px * 0.3) / 11)) % 4 === 0 ? 1 : px < x - w * 0.2 ? 3 : px < x + w * 0.4 ? 2 : 1),
    x - w, y, x - w * 0.86, y - h * 0.44, x - w * 0.5, y - h * 0.62, x - w * 0.42, y - h, x + w * 0.5, y - h * 0.97, x + w * 0.7, y - h * 0.5, x + w, y - h * 0.3, x + w * 1.1, y); b.stamp();
}

export const tor: Scene = {
  says: {
    away: '{party} on a windy hill, looking up at a griffin on a crag. It is wearing the miller\'s hat. Some sheep look worried.',
    won: '{party} cheering on the hill, with the miller\'s hat back. The griffin is sitting beside them like a large dog.',
    lost: '{party} on the ground on a windy hill, covered in feathers. A griffin stands over them in the miller\'s hat.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    s.sky(lost ? [0x65658c, 0x8d86a4, 0xbba9b2, 0xdcc9ba] : won ? [0x4b98d4, 0x7cc0ea, 0xbfe6ee, 0xf4f3d6] : [0x5f8fc4, 0x92b7da, 0xcadbe2, 0xf4e8d0], 0, 112);
    for (const [x, y, w] of [[40, 28, 22], [66, 24, 15], [150, 16, 24], [128, 20, 14]] as const) { s.oval(0xffffff, x, y, w, 5, 0.75); s.oval(0xffffff, x + 4, y - 4, w * 0.6, 5, 0.75); }
    s.hill(lost ? 0x7a7a93 : 0x8fb0bf, 78, 10, 3); s.hill(lost ? 0x5e6a75 : 0x6e9690, 96, 7, 6);
    s.ground(FELL, s.hill(0, 114, 4, 2), 71);
    crag(s, 206, 128, 44, won ? 40 : lost ? 58 : 44);
    if (!won) for (const [x, y, l] of [[18, 124, false], [40, 119, false]] as const) { s.shadow(x, y, 10); sheep(s, x, y, l); }
    if (won) { sheep(s, 214, 88, true); s.shadow(196, 150, 30); s.put(190, 150, true, (k) => griffin(k, 'happy', false, false)); heart(s, 168, 82); heart(s, 158, 74); }
    else if (!lost) s.put(202, 86, true, (k) => griffin(k, 'calm', false, true));
    const at = enter(s, cast, won
      ? [{ x: 112, y: 149, pose: 'lift' }, { x: 66, y: 147, pose: 'cheer' }, { x: 28, y: 151, pose: 'cheer' }, { x: 90, y: 156, pose: 'cheer' }]
      : lost ? [{ x: 104, y: 152, pose: 'flat' }, { x: 48, y: 150, pose: 'sit' }, { x: 26, y: 156, pose: 'flat' }, { x: 76, y: 142, pose: 'sit' }]
        : [{ x: 128, y: 149, pose: 'point' }, { x: 86, y: 147, pose: 'point' }, { x: 56, y: 152, pose: 'stand' }, { x: 158, y: 153, pose: 'stand' }]);
    if (won && at[0]) millersHat(b, at[0].head[0] + 1, at[0].head[1] - 13);
    if (lost) {
      s.shadow(188, 144, 30); s.put(184, 144, true, (k) => griffin(k, 'cross', true, true));
      for (let i = 0; i < 16; i++) { const x = 20 + noise2(i, 1, 81) * 150, y = 60 + noise2(i, 2, 81) * 90; b.line(i % 2 ? 0xffffff : 0xdfb566, x, y, x + 4, y - 2, x + 6, y - 5); }
      b.stamp(); if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 13);
    }
  },
};
