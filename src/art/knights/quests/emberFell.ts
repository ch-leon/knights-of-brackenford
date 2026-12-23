// src/art/knights/quests/emberFell.ts — the dragons at home: a naming day, and a dinner that needs a bucket.
import { bayer, noise2 } from '../../pixel';
import type { Brush } from '../brush';
import { CREAM, GOLD, IRON, WOOD, type Ramp } from '../palette';
import { dragon, DUSK, EMBER, flame, MOSS } from './beasts';
import { row, type Placed } from './cast';
import { heart, stars, STONE } from './props';
import { enter, type Scene } from './scene';
import type { Stage } from './stage';

const ROCK: Ramp = [0x2f2440, 0x4a3858, 0x6c5470, 0x927890, 0xc0a4b4], ROSE: Ramp = [0x6b2a4c, 0xa04870, 0xd4749a, 0xf4a4c0, 0xffdcea];

/** A cave with the lamps lit and a view of the fire. */
function cave(s: Stage): void {
  for (let y = 0; y < 116; y++) for (let x = 0; x < 256; x++) { const n = noise2(x >> 4, y >> 3, 291); s.out.set(x, y, n < 0.22 ? 0x4a3858 : n > 0.8 ? 0x745a76 : 0x5f4966); }
  for (let x = 0; x < 256; x++) { const h = 8 + noise2(x >> 3, 1, 292) * 20 * (0.4 + Math.abs(Math.sin(x / 11))); for (let y = 0; y < h; y++) s.out.set(x, y, y > h - 2 ? 0x4a3858 : 0x2f2440); }
  // The way out, and Ember Fell glowing past it.
  for (let y = 24; y < 116; y++) for (let x = 14; x < 86; x++) { const dx = (x - 50) / 34, dy = (y - 116) / 90; if (dx * dx + dy * dy < 1) s.out.set(x, y, y < 116 - Math.max(0, 40 - Math.abs(x - 54) * 1.4) ? (y + bayer(x, y) * 14 < 70 ? 0x4b3f7c : y + bayer(x, y) * 14 < 92 ? 0xb0688c : 0xf5a07a) : Math.abs(x - 54) < 5 && y < 84 ? 0xffb03a : 0x3f3560); }
  s.ground(ROCK, () => 114, 293);
}
function smoke(s: Stage, at: readonly Placed[]): void { for (const p of at) if (p) for (const [dx, dy, r] of [[-4, -20, 3], [2, -27, 4], [-1, -36, 5]] as const) { s.b.ball([0x4a4556, 0x5d5768, 0x77717f, 0x918b97, 0xb0aab2], p.head[0] + dx, p.head[1] + dy, r); s.b.stamp(); } }
function lantern(b: Brush, x: number, y: number): void { b.line(IRON[1], x, 0, x, y); b.stamp(null); b.ball([0xb5562a, 0xf39a35, 0xffc75a, 0xffe69a, 0xffffff], x, y + 5, 5, 6); b.stamp(); }

export const namingDay: Scene = {
  says: {
    away: '{party} in a dragons\' cave on naming day, holding out their arms. The baby is in the cradle and its parents are watching.',
    won: '{party} holding up a delighted baby dragon. Both parents are in tears and the godmother approves.',
    lost: '{party} singed all over beside an empty cradle. The baby dragon has just been tickled, and is still breathing out.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    cave(s); for (const x of [104, 150, 238]) lantern(b, x, 22 + (x % 5) * 3);
    s.shadow(190, 130, 24); s.shadow(236, 132, 24);
    s.put(194, 128, true, (k) => dragon(k, { skin: DUSK, size: 0.84, mood: won ? 'happy' : lost ? 'startled' : 'calm' })); s.put(238, 132, true, (k) => dragon(k, { skin: EMBER, size: 0.92, mood: won ? 'happy' : lost ? 'startled' : 'calm', dress: 'tie' }));
    const baby = (x: number, y: number, left: boolean, puff: boolean): void => s.put(x, y, left, (k) => { dragon(k, { skin: ROSE, size: 0.42, mood: puff ? 'startled' : 'happy', puff }); if (puff) k.at(16, -21, 0, () => flame(k, 40, 9)); });
    const cradle = (x: number, y: number): void => { s.shadow(x, y, 20); b.poly(WOOD, (_x, py) => (py < y - 14 ? 3 : 2), x - 20, y - 18, x + 20, y - 18, x + 14, y - 4, x - 14, y - 4); b.stamp(); b.limb(WOOD, [x - 18, y - 3], [x, y], 1.8); b.limb(WOOD, [x, y], [x + 18, y - 3], 1.8); b.stamp(); b.poly(CREAM, (px) => (Math.floor(px / 4) % 2 ? 3 : 2), x - 21, y - 20, x + 21, y - 20, x + 19, y - 14, x - 19, y - 14); b.stamp(); };
    if (ending === 'away') { baby(158, 136, true, false); cradle(158, 146); }
    if (won) cradle(168, 150);
    if (lost) { cradle(206, 154); s.shadow(160, 146, 11); baby(160, 146, true, true); }
    const at = enter(s, cast, won ? [...row([116], 'lift'), ...row([72, 34, 222], 'cheer')] : lost ? row([94, 50, 22, 236], 'sit', { state: 'sooty' }) : [...row([112], 'bow'), ...row([68, 30, 210], 'stand')]);
    if (won && at[0]) { baby(at[0].head[0] + 2, at[0].head[1] - 11, false, false); heart(s, 146, 66); heart(s, 156, 54); s.scatter([0xf7a8c0, 0xffffff, GOLD[3]], 60, 73, 10, 150); }
    if (lost) { smoke(s, at); }
  },
};

export const twoFamilies: Scene = {
  says: {
    away: '{party} at dinner between two dragon grandmothers who are not speaking. There is a bucket of water by the table.',
    won: '{party} cheering at the table. Both grandmothers are laughing, and the only fire is going out of the cave mouth.',
    lost: '{party} singed all over in front of the table. Both grandmothers are cross with the same person at last.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    cave(s); for (const x of [112, 146]) lantern(b, x, 20);
    const mood = won ? 'happy' : 'cross';
    const nan = (k: Brush, skin: Ramp): void => { dragon(k, { skin, size: 0.98, mood }); k.ball(CREAM, 6, -70, 9, 4); k.ball(CREAM, 4, -74, 5, 4); k.stamp(); for (const x of [11, 19]) { k.line(GOLD[3], x - 3, -60, x, -63, x + 3, -60, x, -57, x - 3, -60); } k.stamp(null); };
    s.shadow(76, 132, 26); s.shadow(222, 132, 26);
    // Not speaking: facing opposite ways. Shouting: facing in. The nearer one giggles out of the cave mouth.
    s.put(66, 130, !lost, (k) => nan(k, MOSS)); s.put(230, 130, ending !== 'away', (k) => nan(k, DUSK));
    for (const x of [106, 190]) b.poly(WOOD, 1, x - 3, 118, x + 3, 118, x + 3, 138, x - 3, 138); b.stamp(); b.poly(CREAM, (px, y) => (y < 114 ? 4 : Math.floor(px / 7) % 2 ? 2 : 3), 92, 108, 204, 108, 208, 126, 88, 126); b.stamp();
    for (const [x, c] of [[108, GOLD], [186, GOLD]] as const) { b.ball(c, x, 107, 9, 2.6); b.stamp(); b.ball([0x6a2f1c, 0x9c4c28, 0xc87440, 0xeca468, 0xffd8a4], x, 103, 6, 4.4); b.stamp(); } b.poly(CREAM, 3, 144, 108, 145, 98, 151, 98, 152, 108); b.stamp(); b.dot(0x47425a, 147, 100); b.dot(0x47425a, 149, 100); b.stamp(null);
    s.shadow(230, 154, 9); b.poly(IRON, (x) => (x < 228 ? 3 : 2), 222, 142, 238, 142, 236, 155, 224, 155); b.stamp(); b.ball([0x3f86ac, 0x3f86ac, 0x6cb4d4, 0xa4d8e8, 0xffffff], 230, 142, 7, 1.8); b.stamp(null);
    if (won) { b.at(35, 78, 184, () => flame(b, 32, 9)); heart(s, 148, 62); heart(s, 138, 74); }
    const at = enter(s, cast, won ? row([148, 104, 190, 30], 'cheer') : lost ? row([148, 100, 194, 28], 'sit', { state: 'sooty' }) : row([148, 108, 188, 30], 'stand'));
    if (lost) { smoke(s, at); if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 46); }
    if (won) s.scatter([GOLD[3], 0xffffff, 0xf7a8c0], 40, 75, 20, 140);
    b.ball(STONE, 250, 158, 10, 6); b.stamp();
  },
};
