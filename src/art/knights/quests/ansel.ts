// src/art/knights/quests/ansel.ts — more of Duke Ansel: his socks, his long stay, and his search for a hobby.
import { noise2 } from '../../pixel';
import type { Brush } from '../brush';
import { CREAM, GOLD, LEATHER, livery, STEEL, WOOD, type Livery, type Ramp } from '../palette';
import { row } from './cast';
import { folk } from './folk';
import { wheel } from './hillRoad';
import { heart, stars, STONE } from './props';
import { enter, type Cast, type Scene } from './scene';
import type { Stage } from './stage';
import { DUKE, letter, pikes, sock, VALE } from './valley';

const HEDGE: Ramp = [0x1f3f2c, 0x2f5f38, 0x478244, 0x70a854, 0xa8d078], HIVE: Ramp = [0x7a4a1c, 0xb07a2c, 0xdca848, 0xf6cf78, 0xfff0b8];
const theirs = ({ house }: Cast): Livery => livery(house === 'lionheart' || house === 'lastlight-ruby' ? 'royal-guard' : 'lionheart');

/** He has never lost. It's in the letter. */
function champion(b: Brush, c: Livery, awake: 'fresh' | 'beaten'): void {
  folk(b, { gown: c.cloth[1], face: awake === 'fresh' ? 'happy' : 'aghast', arms: awake === 'fresh' ? 'up' : 'down', wide: 1.7, beard: true, hair: 0x2f2028, skin: 'brown' });
  b.poly(STEEL, (x) => (x < 0 ? 3 : 1), -12, -41, -9, -51, 0, -55, 9, -51, 13, -41); b.stamp(); b.limb(c.trim, [0, -55], [-8, -64], 3, 1.6); b.stamp();
}
function socks(b: Brush, x: number, y: number, n: number, wide: number, c: Livery): void { for (let i = 0; i < n; i++) sock(b, x + (noise2(i, 1, 261) - 0.5) * wide, y - noise2(i, 2, 261) * 14 * (1 - Math.abs(noise2(i, 1, 261) - 0.5)), [c.cloth, c.trim, CREAM][i % 3]!); }

export const sockWagon: Scene = {
  says: {
    away: '{party} on a ridge, watching the duke\'s army arrive with a whole wagon of dry socks.',
    won: '{party} cheering on the bank. The sock wagon is in the river, socks are floating off, and the duke is laughing.',
    lost: '{party} in a heap among the socks. The duke\'s champion is on the wagon, stretching after a very good sleep.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won', c = theirs(cast);
    s.sky(won ? [0x4f9fd6, 0x86c8ea, 0xc7e8ea, 0xfff2cf] : lost ? [0x8a83b0, 0xc79bb0, 0xf2b999, 0xffdca4] : [0x7d92b8, 0xa9bccb, 0xdcdccb, 0xf6e6bc], 0, 96);
    s.hill(lost ? 0x9a8c9c : 0x8fb5ae, 66, 9, 3); s.hill(lost ? 0x7a8462 : 0x6ea368, 84, 5, 7);
    pikes(s, c, won, lost ? 4 : 120, lost ? 120 : 256); s.ground(VALE, s.hill(0, 112, 2, 4), 262);
    if (won) { s.water(0x3f86ac, 0xa4d8e8, 114, 134); }
    const wagon = (x: number, y: number, turn: number): void => b.at(x, y, turn, () => {
      socks(b, 0, -38, 22, 66, c); b.poly(WOOD, (_x, py) => (Math.floor(py) % 5 === 0 ? 0 : 2), -42, -26, 42, -26, 38, -10, -38, -10); b.stamp(); for (const dx of [-25, 25]) wheel(b, dx, -10);
    });
    if (won) { wagon(204, 124, 15); s.water(0x3f86ac, 0xa4d8e8, 122, 134, 156, 254); for (const x of [150, 132, 112, 88, 246]) sock(b, x, 118 + (x % 3) * 3, x % 2 ? c.cloth : c.trim); s.shadow(236, 153, 13); s.put(236, 153, true, (k) => { folk(k, { ...DUKE(c), face: 'happy', arms: 'up' }); }); }
    else { s.shadow(200, 138, 46); wagon(200, 138, 0); if (lost) s.put(200, 108, true, (k) => champion(k, c, 'fresh')); else { s.shadow(150, 128, 12); s.put(146, 128, true, (k) => folk(k, { ...DUKE(c), face: 'happy', arms: 'wave' })); } }
    const at = enter(s, cast, won ? row([148, 104, 60, 20], 'cheer') : lost ? [...row([112], 'flat'), ...row([58, 24, 160], 'sit')] : row([100, 62, 28, 232], 'ready'));
    if (lost) { socks(b, 110, 146, 9, 90, c); if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 13); }
    if (won) s.scatter([GOLD[3], 0xffffff, cast.c.cloth[3]], 50, 65, 6, 90);
  },
};

function keepLawn(s: Stage, dusk: boolean): void {
  s.sky(dusk ? [0x8a83b0, 0xc79bb0, 0xf2b999, 0xffdca4] : [0x5fa5d2, 0x94cbe4, 0xcfe8e2, 0xf8f0cc], 0, 96); s.hill(dusk ? 0x9a8c9c : 0x8fbbb0, 76, 6, 2);
}
function sundial(s: Stage, x: number, y: number, broken: boolean): void {
  const { b } = s; s.shadow(x, y, 11); b.poly(STONE, 2, x - 5, y, x - 4, y - 18, x + 4, y - 18, x + 5, y); b.stamp();
  b.at(broken ? x + 17 : x, broken ? y - 2 : y - 19, broken ? 24 : 0, () => { b.ball(STONE, 0, 0, 12, 4, 0, 0.3); b.stamp(); b.poly(GOLD, 3, -1, -1, 7, -1, -1, -10); b.stamp(); });
}

export const longStay: Scene = {
  says: {
    away: '{party} on their own lawn, which is full of pikes. The duke is having tea on it and his champion is warming up.',
    won: '{party} cheering on the lawn. The champion is on the grass and the duke, who has packed, is clapping.',
    lost: '{party} on the lawn below a hole in the hedge exactly their shape. The sundial is broken, and the duke has sent soup.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won', c = theirs(cast);
    keepLawn(s, lost);
    // Home, with somebody else's flag on it until you do something about that.
    for (const [x, w, top] of [[10, 22, 34], [32, 60, 56], [92, 22, 40]] as const) { b.poly(STONE, (px, py) => (Math.floor(py) % 8 === 0 || Math.floor(px + (Math.floor(py / 8) % 2) * 6) % 12 === 0 ? 1 : 2), x, 112, x, top, x + w, top, x + w, 112); for (let i = x; i < x + w; i += 10) b.poly(STONE, 3, i, top, i, top - 6, i + 5, top - 6, i + 5, top); b.stamp(); }
    b.poly(WOOD, 1, 52, 112, 52, 86, 62, 78, 72, 86, 72, 112); b.stamp(); const f = won ? cast.c.cloth : c.cloth; b.line(WOOD[1], 21, 28, 21, 6); b.stamp(); b.poly(f, 3, 22, 6, 40, 10, 22, 16); b.stamp();
    if (!won) pikes(s, c, false, 124, 256);
    for (let i = 0; i < 27; i++) b.ball(HEDGE, i * 10, 112 + noise2(i, 1, 263) * 3, 9, 10); b.stamp(); for (let i = 0; i < 120; i++) { const x = noise2(i, 2, 263) * 256, y = 104 + noise2(i, 3, 263) * 12; b.dot(HEDGE[i % 2 ? 1 : 4], x, y); } b.stamp(null);
    if (lost) { b.ball([0x16241c, 0x16241c, 0x16241c, 0x16241c, 0x16241c], 126, 107, 8, 7); b.poly([0x16241c, 0x16241c, 0x16241c, 0x16241c, 0x16241c], 0, 116, 112, 136, 112, 140, 122, 112, 122); b.stamp(null); }
    s.ground(VALE, () => 120, 264);
    const tea = (x: number, y: number): void => { s.shadow(x, y, 13); b.limb(WOOD, [x, y], [x, y - 16], 1.8); b.stamp(); b.ball(CREAM, x, y - 18, 14, 4, 0, 0.3); b.stamp(); b.ball(cast.c.cloth, x - 3, y - 25, 6, 5); b.limb(cast.c.cloth, [x + 2, y - 25], [x + 8, y - 29], 1.6); b.stamp(); b.poly(CREAM, 3, x + 5, y - 24, x + 11, y - 24, x + 10, y - 20, x + 6, y - 20); b.stamp(); };
    if (won) {
      s.shadow(212, 136, 13); s.put(212, 136, true, (k) => folk(k, { ...DUKE(c), face: 'happy', arms: 'out' })); for (const [x, y, w] of [[236, 138, 11], [240, 126, 8]] as const) { b.poly(LEATHER, (_x, py) => (py < y - 9 ? 3 : 2), x - w, y - 13, x + w, y - 13, x + w, y, x - w, y); b.limb(LEATHER, [x - 3, y - 15], [x + 3, y - 15], 1.3); b.stamp(); for (const d of [-w + 3, w - 4]) b.line(GOLD[3], x + d, y - 12, x + d, y - 1); b.stamp(null); }
      s.shadow(172, 149, 20); s.put(176, 152, true, (k) => k.at(-10, -10, -90, () => k.at(0, 24, 0, () => champion(k, c, 'beaten')))); stars(s, 146, 122);
    } else { s.shadow(168, 146, 20); if (lost) { s.put(178, 142, true, (k) => champion(k, c, 'fresh')); sundial(s, 60, 134, true); } else { s.put(164, 146, true, (k) => champion(k, c, 'fresh')); } tea(238, 140); s.put(214, 134, !lost ? false : true, (k) => folk(k, { ...DUKE(c), face: 'happy', arms: 'out' })); if (!lost) sundial(s, 30, 132, false); }
    const at = enter(s, cast, won ? row([110, 66, 26, 236], 'cheer') : lost ? [...row([116], 'flat'), ...row([64, 26, 206], 'sit')] : row([112, 72, 40, 232], 'ready'));
    if (lost && at[0]) { stars(s, at[0].head[0], at[0].head[1] - 13); for (let i = 0; i < 14; i++) b.poly(HEDGE, 3, 84 + noise2(i, 4, 263) * 74, 124 + noise2(i, 5, 263) * 30, 88 + noise2(i, 4, 263) * 74, 122 + noise2(i, 5, 263) * 30, 90 + noise2(i, 4, 263) * 74, 126 + noise2(i, 5, 263) * 30); b.stamp(); }
    if (won) s.scatter([GOLD[3], 0xffffff, cast.c.cloth[3]], 50, 67, 6, 90);
  },
};

function hive(s: Stage, x: number, y: number): void { const { b } = s; s.shadow(x, y, 14); b.poly(WOOD, 2, x - 13, y - 8, x + 13, y - 8, x + 13, y - 5, x - 13, y - 5); for (const d of [-10, 10]) b.limb(WOOD, [x + d, y - 5], [x + d, y], 1.4); b.stamp(); for (const [dy, r] of [[-11, 12], [-17, 11], [-23, 9], [-28, 6]] as const) { b.ball(HIVE, x, y + dy, r, 4.4); b.stamp(HIVE[0]); } b.ball([0x2f1c1c, 0x2f1c1c, 0x2f1c1c, 0x2f1c1c, 0x2f1c1c], x, y - 12, 2.6, 2); b.stamp(null); }
function bee(b: Brush, x: number, y: number): void { b.grid(['.ww.', 'ykyk', 'ykyk'], { w: 0xe4f4ff, y: 0xffd040, k: 0x2a1d2b }, x, y); b.stamp(); }

export const beekeeping: Scene = {
  says: {
    away: '{party} showing the duke some beehives. He has a list of hobbies with most of them crossed out.',
    won: '{party} cheering among the beehives. The duke, in a straw hat, is waving to every bee by name.',
    lost: '{party} under a cloud of furious bees. The duke has lined up the rest and is giving them an order.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won', c = theirs(cast);
    keepLawn(s, lost); s.hill(lost ? 0x7a8462 : 0x6ea368, 94, 4, 6); s.ground(VALE, s.hill(0, 108, 2, 4), 265);
    for (let i = 0; i < 46; i++) { const x = noise2(i, 1, 266) * 256, y = 112 + noise2(i, 2, 266) * 12; b.line(0x457045, x, y, x, y - 5); b.dot([0xf58fae, 0xffffff, 0x9a8de6, 0xffd040][i % 4]!, x, y - 6); b.dot([0xf58fae, 0xffffff, 0x9a8de6, 0xffd040][i % 4]!, x + 1, y - 6); } b.stamp(null);
    for (const x of [28, 74, 238]) hive(s, x, 126);
    s.shadow(192, 142, 13);
    s.put(192, 142, true, (k) => { folk(k, { ...DUKE(c), ...(won ? { hat: 'straw' } : {}), face: lost ? 'cross' : 'happy', arms: won || lost ? 'wave' : 'out' }); if (ending === 'away') { letter(k, 22, -24); k.poly(CREAM, 3, 14, -32, 30, -32, 30, -8, 14, -8); k.stamp(); for (let i = 0; i < 5; i++) { k.line(0x8a6a4a, 17, -29 + i * 4, 27, -29 + i * 4); if (i < 4) k.line(0xc8342f, 16, -28 + i * 4, 28, -30 + i * 4); } k.stamp(null); } });
    if (lost) for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) bee(b, 140 + i * 8, 92 + r * 7);
    const at = enter(s, cast, won ? row([124, 78, 34, 156], 'cheer') : lost ? row([98, 50, 22, 144], 'sit') : row([124, 80, 42, 230], 'point'));
    if (won) { for (const [x, y] of [[214, 144], [226, 150], [240, 145]] as const) { b.poly([0x8a4a10, 0xc8781c, 0xf0a830, 0xffd468, 0xfff4c0], (px) => (px < x ? 3 : 2), x - 5, y - 11, x + 5, y - 11, x + 5, y, x - 5, y); b.stamp(); b.poly(CREAM, 3, x - 6, y - 14, x + 6, y - 14, x + 6, y - 11, x - 6, y - 11); b.stamp(); } heart(s, 192, 72); }
    for (let i = 0; i < (lost ? 16 : 9); i++) { const near = lost && at[0] ? at[0].head : null; bee(b, near ? near[0] - 34 + noise2(i, 3, 266) * 68 : 20 + noise2(i, 3, 266) * 220, near ? near[1] - 30 + noise2(i, 4, 266) * 40 : 54 + noise2(i, 4, 266) * 44); }
    if (lost && at[0]) stars(s, at[0].head[0], at[0].head[1] - 34);
    if (won) s.scatter([0xf58fae, 0xffffff, GOLD[3]], 40, 69, 6, 90);
  },
};
