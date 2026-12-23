// src/art/knights/quests/mist.ts — "The lute that won't stop".
import { noise2 } from '../../pixel';
import type { Brush } from '../brush';
import { GOLD, LEATHER, WOOD, type Ramp } from '../palette';
import { folk } from './folk';
import { note, stars, STONE } from './props';
import { enter, type Scene } from './scene';

const DEW: Ramp = [0x3a4a5e, 0x587078, 0x7f9a86, 0xadc29a, 0xe0e8bf];
const STABLE = { gown: 0x9a6a3c, hair: 0xd99a3f, skin: 'rosy' } as const;

/** Lying along x, neck to the right. (0, 0) is the middle of its belly. */
function lute(b: Brush, awake: boolean): void {
  b.limb(WOOD, [10, 0], [38, 0], 2.4, 2); b.stamp(); b.limb(LEATHER, [38, 0], [44, 7], 2.4, 1.8); b.stamp(); for (const x of [37, 40, 43]) b.ball(GOLD, x, x - 42, 1.4); b.stamp();
  b.ball(WOOD, 0, 0, 16, 11.5); b.stamp(); b.ball([0x8a5a2c, 0xc98a3f, 0xefb95c, 0xffd98a, 0xfff0c0], 0, -1, 13.4, 9.2); b.stamp(null);
  b.ball(LEATHER, 5, -1, 3.4, 3.4, 0, -0.6); b.stamp(null); for (const y of [-2, 0, 2]) b.line(0xfff6d8, -9, y, 36, y * 0.5); b.stamp(null);
  if (awake) { for (const y of [-6, 4]) { b.dot(0x191629, -4, y); b.dot(0x191629, -4, y + 1); } b.stamp(null); }
}

export const mist: Scene = {
  says: {
    away: '{party} in thick mist, following a flying lute. A stable boy is hanging on underneath it, looking tired.',
    won: '{party} cheering as the mist lifts. The lute is lying quietly on the grass and the stable boy is fast asleep.',
    lost: '{party} in a heap at the bottom of a small cliff. At the top, the lute is playing them something sad.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    s.sky(won ? [0x7fb6dc, 0xb0d6e4, 0xf3e6c9, 0xffd9a0] : [0xa7afc6, 0xb9c1d2, 0xcdd4de, 0xe0e4e6], 0, 112);
    s.hill(won ? 0x9dbfb4 : 0xb3bccb, 58, 10, 7); s.mist(0xffffff, 74, 21, won ? 0.25 : 0.5); s.hill(won ? 0x7ca894 : 0x9aa7b8, 82, 6, 3);
    // The spring fair, back the way they came.
    for (const [x, c] of [[20, 0xd8574a], [52, 0x4a86c4], [80, 0xe0a63a]] as const) { b.poly([c, c, c, c, c], 2, x - 13, 88, x, 68, x + 13, 88); b.poly([0xf4ead2, 0xf4ead2, 0xf4ead2, 0xf4ead2, 0xf4ead2], 2, x - 4, 88, x, 68, x + 4, 88); b.line(0x5a4d66, x, 68, x, 62); b.stamp(null); b.poly([c, c, c, c, c], 2, x, 62, x + 7, 64, x, 66); b.stamp(null); }
    s.mist(0xffffff, 84, 22, won ? 0.3 : 0.6);
    s.ground(DEW, s.hill(0, 104, 3, 5), 141);
    if (lost) {
      for (let y = 62; y < 146; y++) for (let x = 0; x < 256; x++) {
        const edge = 158 + Math.sin(y / 9) * 5 + noise2(y >> 2, 1, 142) * 6;
        if (x < edge) continue;
        const crack = noise2(x >> 3, y >> 2, 143);
        s.out.set(x, y, y < 66 ? DEW[3] : y < 69 ? DEW[1] : x < edge + 2 ? STONE[0] : crack < 0.24 ? STONE[0] : crack > 0.74 ? STONE[2] : STONE[1]);
      }
      s.shadow(206, 66, 14); s.put(204, 66, true, (k) => folk(k, { ...STABLE, face: 'weeping', arms: 'out' }));
      b.at(176, 47, 206, () => lute(b, true)); for (const [x, y] of [[164, 26], [150, 40], [148, 18]] as const) note(s, x, y, 0xbfd4ff);
    } else if (won) {
      s.shadow(196, 135, 24); b.at(206, 128, -8, () => lute(b, false));
      s.shadow(170, 137, 24); b.at(150, 131, 90, () => folk(b, { ...STABLE, face: 'asleep' }));
      for (const [x, y] of [[204, 98], [214, 86]] as const) { b.grid(['zzzz', '..z.', '.z..', 'zzzz'], { z: 0xffffff }, x, y); b.stamp(); }
    } else {
      s.put(182, 100, false, (k) => folk(k, { ...STABLE, face: 'aghast', arms: 'up' }));
      b.at(188, 52, -16, () => lute(b, true)); for (const [x, y] of [[160, 34], [212, 24], [174, 20], [238, 62], [148, 58]] as const) note(s, x, y);
    }
    if (!won) s.mist(0xffffff, 112, 23, 0.42);
    const at = enter(s, cast, won
      ? [{ x: 92, y: 148, pose: 'cheer' }, { x: 50, y: 144, pose: 'cheer' }, { x: 230, y: 153, pose: 'cheer', flip: true }, { x: 20, y: 152, pose: 'cheer' }]
      : lost ? [{ x: 112, y: 150, pose: 'flat' }, { x: 52, y: 147, pose: 'sit' }, { x: 176, y: 156, pose: 'sit', flip: true }, { x: 26, y: 156, pose: 'sit' }]
        : [{ x: 122, y: 148, pose: 'point' }, { x: 78, y: 145, pose: 'ready' }, { x: 40, y: 151, pose: 'stand' }, { x: 226, y: 154, pose: 'stand', flip: true }]);
    if (!won) s.mist(0xffffff, 146, 24, 0.3);
    if (won) s.scatter([0xf7a8c0, 0xffffff, 0xffe27a], 46, 25, 10, 140);
    if (lost && at[0]) stars(s, at[0].head[0], at[0].head[1] - 13);
  },
};
