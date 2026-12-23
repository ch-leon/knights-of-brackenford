// src/art/knights/quests/trial.ts — "If anyone objects".
import { noise2 } from '../../pixel';
import type { Brush } from '../brush';
import { CREAM, GOLD, WOOD } from '../palette';
import { cake, guests, hall, ICING, ruins } from './court';
import { folk, type Folk } from './folk';
import { heart, stars } from './props';
import { enter, type Scene } from './scene';
import type { Spot } from './cast';

/** Built like a barn. */
const UNCLE: Folk = { gown: 0x4f6a3c, hair: 0x7a3a22, beard: true, wide: 2.1, skin: 'rosy' };
const BRIDE: Folk = { gown: 0xf6eee0, hat: 'veil', long: true, hair: 0x2f2028, skin: 'brown' }, GROOM: Folk = { gown: 0x44508c, hair: 0x3a2a35 };
const uncle = (b: Brush, o: Partial<Folk>): void => folk(b, { ...UNCLE, ...o });

export const trial: Scene = {
  says: {
    away: '{party} squaring up to the groom\'s uncle, who is about twice as wide as anybody. The groom is behind the bride, holding his wrist.',
    won: '{party} cheering in a shower of petals. The bride and groom are in front of the cake and the uncle is crying into a handkerchief.',
    lost: '{party} in what is left of the cake. The uncle has both arms in the air and the bride and groom are running off together.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    hall(s); guests(s, lost ? 'aghast' : won ? 'delighted' : 'polite');
    for (let i = 0; i < 26; i++) { const x = i * 10 + 2, y = 4 + Math.sin((i % 6.5) / 6.5 * Math.PI) * 9; b.poly(i % 2 ? cast.c.trim : CREAM, 3, x - 4, y, x + 4, y, x, y + 7); }
    b.stamp();
    // A ring, chalked on the floor, so as not to upset the carpet.
    for (let i = 0; i < 300; i++) { const a = (i / 300) * Math.PI * 2; if (noise2(i >> 2, 1, 201) > 0.15) { s.out.set(116 + Math.cos(a) * 112, 143 + Math.sin(a) * 14, 0xffffff, 0.8); s.out.set(116 + Math.cos(a) * 112, 144 + Math.sin(a) * 14, 0xffffff, 0.5); } }
    if (!lost) { s.shadow(30, 128, 24); b.poly(WOOD, 1, 10, 112, 13, 112, 13, 128, 10, 128); b.poly(WOOD, 1, 47, 112, 50, 112, 50, 128, 47, 128); b.stamp(); b.poly(CREAM, (px, py) => (py < 111 ? 4 : Math.floor(px / 6) % 2 ? 2 : 3), 5, 107, 55, 107, 57, 121, 48, 118, 39, 121, 30, 118, 21, 121, 12, 118, 3, 121); b.stamp(); cake(s, 30, 111); }
    if (won) {
      s.shadow(86, 127, 12); s.shadow(108, 127, 12); s.put(86, 127, false, (k) => folk(k, { ...GROOM, face: 'happy', arms: 'out' })); s.put(110, 127, true, (k) => folk(k, { ...BRIDE, face: 'happy', arms: 'out' })); heart(s, 98, 68);
      s.shadow(208, 146, 24); s.put(208, 146, true, (k) => { uncle(k, { face: 'weeping', arms: 'out' }); k.poly(CREAM, 3, 14, -31, 23, -33, 26, -22, 17, -18); k.stamp(); });
    } else if (lost) {
      for (const [x, who] of [[216, GROOM], [238, BRIDE]] as const) { s.shadow(x, 130, 11); s.put(x, 130, false, (k) => folk(k, { ...who, face: 'happy', arms: 'out' })); } heart(s, 228, 74);
      s.shadow(160, 136, 24); s.put(160, 136, true, (k) => uncle(k, { face: 'happy', arms: 'up' }));
    } else {
      s.shadow(236, 128, 11); s.put(240, 127, true, (k) => folk(k, { ...GROOM, face: 'aghast' })); s.put(222, 130, true, (k) => folk(k, { ...BRIDE, face: 'cross', arms: 'hips' }));
      s.shadow(178, 146, 24); s.put(178, 146, true, (k) => uncle(k, { face: 'cross', arms: 'hips' }));
    }
    const spots: readonly Spot[] = won
      ? [{ x: 150, y: 150, pose: 'cheer' }, { x: 62, y: 151, pose: 'cheer' }, { x: 26, y: 155, pose: 'cheer' }, { x: 108, y: 156, pose: 'cheer' }]
      : lost ? [{ x: 84, y: 148, pose: 'sit' }, { x: 32, y: 148, pose: 'sit' }, { x: 200, y: 155, pose: 'flat', flip: true }, { x: 124, y: 156, pose: 'sit' }]
        : [{ x: 112, y: 149, pose: 'ready' }, { x: 66, y: 148, pose: 'stand' }, { x: 26, y: 153, pose: 'stand' }, { x: 220, y: 156, pose: 'stand', flip: true }];
    if (lost) { s.shadow(80, 150, 44); b.at(108, 148, -22, () => b.poly(WOOD, (_px, py) => (py < -3 ? 3 : 1), -30, -5, 30, -5, 30, 1, -30, 1)); b.stamp(); ruins(s, 82, 151); }
    const at = enter(s, cast, spots);
    if (lost && at[0]) {
      const [x, y] = at[0].head;
      for (const [dx, dy, r] of [[-5, -8, 5], [3, -10, 6], [9, -6, 4]] as const) b.ball(ICING, x + dx, y + dy, r, r * 0.8);
      b.stamp(); b.dot(0xd8375e, x + 3, y - 14); b.stamp(); b.ball(ICING, 106, 151, 9, 5); b.ball(ICING, 70, 153, 10, 4); b.stamp(); stars(s, x + 2, y - 20);
    }
    if (won) s.scatter([0xf7a8c0, 0xffffff, 0xe8486f, GOLD[3]], 90, 49, 4, 150);
  },
};
