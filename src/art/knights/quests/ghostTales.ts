// src/art/knights/quests/ghostTales.ts — the Grey Lady after the wedding, or after there wasn't one.
import { noise2 } from '../../pixel';
import type { Brush } from '../brush';
import { CREAM, GOLD, WOOD } from '../palette';
import { ghost, type Mood } from './beasts';
import { row } from './cast';
import { candle, nave } from './chapel';
import { folk } from './folk';
import { heart, note, stars, STONE } from './props';
import { enter, type Scene } from './scene';
import type { Stage } from './stage';

const spook = (s: Stage, who: 'lady' | 'groom', x: number, y: number, left: boolean, mood: Mood, alpha = 0.82): void => s.put(x, y, left, (k) => ghost(k, who, mood), false, alpha);
const night = (s: Stage, depth: number, lit: number): void => s.dark(0x141a3c, depth, [{ x: 184, y: 40, r: 70 }, { x: 184, y: 100, r: 100 }, { x: lit, y: 134, r: 92 }]);
function paper(b: Brush, x: number, y: number, long: number, turn = 0): void { b.at(x, y, turn, () => { b.poly(CREAM, (_x, py) => (py > long - 5 ? 2 : 3), -7, 0, 7, 0, 7, long, -7, long); b.stamp(); for (let i = 3; i < long - 2; i += 3) b.line(0x6a5a8a, -5, i, i % 2 ? 4 : 1, i); b.stamp(null); }); }
function pew(b: Brush, x: number, y: number, turn: number): void { b.at(x, y, turn, () => { b.poly(WOOD, (_x, py) => (Math.floor(py) % 6 === 0 ? 0 : 1), -18, 0, -18, -20, 18, -20, 18, 0); b.limb(WOOD, [-19, -21], [19, -21], 1.6); b.stamp(); }); }

export const duets: Scene = {
  says: {
    away: '{party} in the chapel at night while two ghosts sing a duet, loudly. The priest has a pillow over each ear.',
    won: '{party} cheering outside an inn by the sea. Both ghosts are waving from the upstairs windows.',
    lost: '{party} on the chapel floor under two pews and a bell. The ghosts are still singing, now with harmonies.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost';
    if (ending === 'won') {
      s.sky([0x2f3a6c, 0x5a5a94, 0xb07a9c, 0xf2a88c, 0xffd49a], 0, 92); s.water(0x33588c, 0xe8a89c, 84, 118); s.ground([0x6a5a55, 0xa08a6c, 0xd4bc8c, 0xf0dcac, 0xfff6d8], s.hill(0, 114, 2, 5), 281);
      const x = 196; b.poly([0x5a4a58, 0x9c8a84, 0xd8c8a8, 0xf4e8c8, 0xffffff], (px) => (px > x + 34 ? 1 : 2), x - 46, 126, x - 46, 42, x + 46, 42, x + 46, 126); b.stamp(); b.poly([0x2f3a55, 0x435478, 0x5c729c, 0x86a0c4, 0xb8d0e8], (px, py) => (Math.floor(py) % 6 === 0 ? 0 : px < x ? 3 : 2), x - 54, 46, x - 36, 10, x + 36, 10, x + 54, 46); b.stamp();
      for (const dx of [-24, 24]) { b.poly(WOOD, 1, x + dx - 15, 52, x + dx + 15, 52, x + dx + 15, 86, x + dx - 15, 86); b.stamp(); for (let y = 55; y < 83; y++) for (let k = -12; k < 12; k++) s.out.set(x + dx + k, y, 0x2c3150); }
      for (const [dx, who] of [[-24, 'lady'], [24, 'groom']] as const) {
        // Only what shows through the window.
        s.put(x + dx, 118, dx > 0, (k) => { ghost(k, who, 'happy'); k.stamp(); for (let y = 0; y < 200; y++) for (let px = 0; px < 256; px++) if (Math.abs(px - 128) > 11 || y < 107 || y > 134) k.out.data.fill(0, (y * 256 + px) * 4, (y * 256 + px) * 4 + 4); }, false, 0.9);
        b.limb(WOOD, [x + dx - 15, 87], [x + dx + 15, 87], 2); b.stamp();
      }
      b.poly(WOOD, 1, x - 9, 126, x - 9, 98, x + 9, 98, x + 9, 126); b.stamp(); b.poly(WOOD, 3, x + 18, 98, x + 42, 98, x + 42, 110, x + 18, 110); b.stamp(); b.grid(['.xxx.', 'xoxox', 'xxxxx', 'xxxxx', 'x.x.x'], { x: 0xe4f4ff, o: 0x20335c }, x + 30, 104); b.stamp(null);
      for (const [nx, ny] of [[136, 58], [146, 40], [244, 30]] as const) note(s, nx, ny); heart(s, x, 66);
      s.shadow(236, 142, 12); s.put(236, 142, true, (k) => folk(k, { gown: 0x3f7a8c, skin: 'brown', face: 'happy', arms: 'up', beard: true, hair: 0x2f2028, wide: 1.3 }));
      enter(s, cast, row([134, 90, 48, 178], 'cheer')); return;
    }
    nave(s); night(s, lost ? 0.5 : 0.42, 100);
    for (const x of [140, 252]) candle(s, x, 124, true);
    spook(s, 'lady', 178, 120, false, 'cross'); spook(s, 'groom', 226, 120, true, 'cross');
    [[164, 44], [150, 60], [240, 40], [204, 28], [204, 50], [132, 40], [222, 24], [186, 20]].slice(0, lost ? 8 : 5).forEach(([x, y]) => note(s, x!, y!, 0xbfe0ff));
    if (!lost) { s.shadow(30, 134, 12); s.put(30, 134, false, (k) => { folk(k, { gown: 0x3a3448, hat: 'tonsure', long: true, face: 'weeping', arms: 'up' }); for (const x of [-12, 14]) k.ball(CREAM, x, -37, 5, 8); k.stamp(); }); }
    const at = enter(s, cast, lost ? [...row([104], 'flat'), ...row([48, 22, 210], 'sit')] : row([122, 82, 58, 210], 'stand'));
    if (lost) { pew(b, 160, 156, -14); pew(b, 72, 158, 12); b.at(134, 146, 28, () => { b.poly(GOLD, (x) => (x < -4 ? 3 : x > 6 ? 1 : 2), -14, 0, -9, -8, -8, -19, 0, -24, 8, -19, 9, -8, 14, 0); b.stamp(); b.ball(GOLD, 0, 2, 3.4); b.stamp(); }); if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 13); }
  },
};

export const poems: Scene = {
  says: {
    away: '{party} with a letter in the chapel at three in the morning. The Grey Lady is reading them a poem. It is a long poem.',
    won: '{party} cheering. The groom has come to the chapel with flowers, and there are letters all over the floor.',
    lost: '{party} on the chapel floor among the millstones. The groom is shouting and the Grey Lady is writing it all down.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    nave(s); night(s, won ? 0.34 : 0.5, 104); for (const x of [140, 208, 252]) candle(s, x, 125, won || x !== 208);
    if (won) { spook(s, 'lady', 224, 122, true, 'happy'); spook(s, 'groom', 176, 124, false, 'happy'); for (const [x, y, c] of [[196, 88, 0xe8486f], [201, 84, 0xf7a8c0], [199, 91, 0xffe27a]] as const) { b.line(0x3f7d3a, 195, 98, x, y); b.ball([c, c, c, 0xffffff, 0xffffff], x, y, 3); b.stamp(); } heart(s, 200, 54); heart(s, 210, 44); }
    else if (lost) { spook(s, 'groom', 172, 116, true, 'cross'); spook(s, 'lady', 226, 118, true, 'happy', 0.7); paper(b, 206, 86, 18, 8); }
    else { spook(s, 'lady', 184, 122, true, 'calm'); paper(b, 164, 88, 46, 4); }
    for (let i = 0; i < (won ? 12 : 5); i++) { const x = 20 + noise2(i, 1, 282) * 216, y = 126 + noise2(i, 2, 282) * 30; b.poly(CREAM, 3, x, y, x + 9, y - 2, x + 11, y + 3, x + 2, y + 5); b.stamp(); b.dot(0xc8424c, x + 6, y + 1); b.stamp(null); }
    const at = enter(s, cast, won ? row([118, 74, 34, 150], 'cheer') : lost ? [...row([102], 'flat'), ...row([46, 20, 214], 'sit')] : row([120, 78, 40, 216], 'read'));
    if (ending === 'away' && at[0]) paper(b, at[0].hand[0] + 2, at[0].hand[1] - 7, 12, -10);
    if (lost) { for (const [x, y, r] of [[152, 138, 16], [74, 146, 10]] as const) { s.shadow(x, y + r, r); b.ball(STONE, x, y, r); b.stamp(); b.ball(STONE, x - 2, y, r * 0.8, r * 0.86, 0, 0.15); b.stamp(null); b.ball([0x191629, 0x191629, 0x191629, 0x191629, 0x191629], x - 2, y, 2.6); b.stamp(null); } if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 13); }
    if (won) s.scatter([0xffffff, 0xf7a8c0, 0xd8eef6], 46, 71, 8, 150);
  },
};
