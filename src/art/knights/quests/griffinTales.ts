// src/art/knights/quests/griffinTales.ts — the griffin that couldn't stay, and did: an egg, a hoard of hats, and a sulk.
import { noise2, shade } from '../../pixel';
import type { Brush } from '../brush';
import { dye } from '../../../labs/art/chibi/ink';
import { CREAM, GOLD, IRON, SILVER, STEEL, WOOD, type Ramp } from '../palette';
import { griffin, millersHat } from './beasts';
import { row } from './cast';
import { heart, stars, STONE } from './props';
import { enter, type Scene } from './scene';
import type { Stage } from './stage';
import { crag, FELL } from './tor';

const EGG: Ramp = [0x7a6a8c, 0xb0a0c0, 0xe4d8ec, 0xfbf4ff, 0xffffff], GORSE: Ramp = [0x20382c, 0x365438, 0x527a42, 0x7ea04c, 0xb8cc68];

function egg(b: Brush, x: number, y: number, r = 9): void { b.ball(EGG, x, y - r, r * 0.8, r); b.stamp(); for (const [dx, dy] of [[-3, -12], [2, -7], [-1, -4], [3, -13]] as const) b.dot(0x8a6ab0, x + dx, y + dy); b.stamp(null); }
function spoon(b: Brush, x: number, y: number, turn: number): void { b.at(x, y, turn, () => { b.limb(SILVER, [0, 0], [0, -9], 0.9); b.ball(SILVER, 0, -11, 2.2, 3); b.stamp(); }); }
function magpie(b: Brush, x: number, y: number): void {
  b.poly(IRON, 1, x - 8, y - 12, x - 34, y - 4, x - 30, y + 1, x - 6, y - 4); b.stamp(); b.ball(IRON, x, y - 12, 13, 11); b.ball(IRON, x + 10, y - 24, 8.4); b.stamp(); b.ball(CREAM, x + 3, y - 8, 8, 6.4); b.poly(CREAM, 3, x - 11, y - 14, x + 1, y - 18, x - 3, y - 11); b.stamp(null); b.poly(STEEL, 1, x + 17, y - 27, x + 29, y - 22, x + 17, y - 20); b.stamp(); b.ball([0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff], x + 12, y - 26, 2.4); b.dot(0x191629, x + 13, y - 26); b.stamp(null);
}
/** As big as a cart. `y` is the bottom of it. */
function nest(b: Brush, x: number, y: number): void {
  b.ball(WOOD, x, y - 11, 44, 13); b.stamp(); for (let i = 0; i < 60; i++) { const a = noise2(i, 1, 271) * Math.PI * 2, r = Math.sqrt(noise2(i, 2, 271)), px = x + Math.cos(a) * r * 40, py = y - 11 + Math.sin(a) * r * 11; b.line(WOOD[i % 2 ? 0 : 3 + (i % 3 ? 0 : 1)]!, px - 6, py - (i % 5) + 2, px + 6, py + (i % 5) - 2); } b.stamp(null);
  for (let i = 0; i < 12; i++) { const px = x - 42 + i * 7.6; b.line(WOOD[2], px, y - 14, px + (i % 2 ? 7 : -7), y - 24 - (i % 3) * 2); } b.stamp();
}
const HATS = [0x4a6bbd, 0xc9533f, 0x2f8f83, 0x7b4fa3, 0xb8862f] as const;
function hat(b: Brush, x: number, y: number, i: number, tall = 14, turn = 0): void {
  if (i % 6 === 5) { millersHat(b, x, y); return; }
  const c = dye(HATS[i % 5]!); b.at(x, y, turn, () => { b.poly(c, (px) => (px < -2 ? 3 : 1), -6, -1, -5, -tall, 5, -tall, 6, -1); b.stamp(); b.poly(GOLD, 2, -6, -5, 6, -5, 6, -2, -6, -2); b.stamp(null); b.poly(c, 2, -11, 1, 11, 1, 11, -2, -11, -2); b.stamp(); });
}
function moor(s: Stage, mood: 'day' | 'bright' | 'grey'): void {
  s.sky(mood === 'grey' ? [0x65658c, 0x8d86a4, 0xbba9b2, 0xdcc9ba] : mood === 'bright' ? [0x4b98d4, 0x7cc0ea, 0xbfe6ee, 0xf4f3d6] : [0x5f8fc4, 0x92b7da, 0xcadbe2, 0xf4e8d0], 0, 112);
  s.hill(mood === 'grey' ? 0x7a7a93 : 0x8fb0bf, 78, 10, 3); s.hill(mood === 'grey' ? 0x5e6a75 : 0x6e9690, 96, 7, 6); s.ground(FELL, s.hill(0, 114, 4, 2), 71);
}

export const magpieNest: Scene = {
  says: {
    away: '{party} under a tree with a nest in it as big as a cart. A very large magpie has the egg, the miller\'s hat and most of the abbey\'s spoons.',
    won: '{party} cheering. The egg has hatched in the miller\'s hat and the griffin is looking down at it proudly.',
    lost: '{party} on the ground covered in feathers. The griffin is in the nest with its egg, and is not sorry.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won', low = lost ? 34 : 0;
    moor(s, won ? 'bright' : lost ? 'grey' : 'day');
    b.poly(WOOD, (x, y) => (Math.floor(x + Math.sin(y / 6) * 2) % 6 === 0 ? 0 : x < 206 ? 2 : 1), 190, 134, 200, 118, 200, 62 + low, 214, 62 + low, 216, 118, 228, 134); b.stamp(); for (const [x, y] of [[172, 58], [242, 56]] as const) b.limb(WOOD, [207, 84 + low], [x, y + low], 5, 3); b.stamp();
    for (const [x, y, r] of [[164, 66, 14], [250, 64, 15], [234, 84, 11]] as const) { b.ball(GORSE, x, y + low, r, r * 0.8); b.stamp(); }
    if (!won && !lost) { egg(b, 196, 42); spoon(b, 178, 42, -18); spoon(b, 184, 40, 8); spoon(b, 236, 42, 24); magpie(b, 214, 44); }
    if (lost) { egg(b, 174, 42 + low, 8); s.put(210, 50 + low, true, (k) => griffin(k, 'cross', true, false)); }
    nest(b, 207, 66 + low); if (!won && !lost) millersHat(b, 178, 50);
    if (won) { s.shadow(206, 150, 28); s.put(210, 150, true, (k) => griffin(k, 'happy', false, false)); s.shadow(160, 152, 11);
      // Out of the egg, into the hat.
      b.at(160, 151, 180, () => millersHat(b, 0, 13)); b.ball([0x7f5a35, 0xb88746, 0xdfb566, 0xf8e3a4, 0xfffbe0], 160, 130, 7); b.ball(CREAM, 161, 122, 6); b.stamp(); b.poly(GOLD, 3, 155, 123, 149, 125, 155, 127); b.stamp(); b.dot(0x191629, 158, 121); b.dot(0x191629, 158, 122); b.stamp(null); b.poly(EGG, 3, 154, 118, 157, 112, 163, 111, 167, 117, 164, 115, 161, 118, 158, 115); b.stamp(); heart(s, 172, 84); }
    const at = enter(s, cast, won ? row([112, 68, 28, 236], 'cheer') : lost ? [...row([118], 'flat'), ...row([60, 26, 170], 'sit')] : row([124, 80, 40, 158], 'point'));
    if (lost) { for (let i = 0; i < 18; i++) { const x = 30 + noise2(i, 3, 271) * 170, y = 70 + noise2(i, 4, 271) * 80; b.line(i % 2 ? 0xffffff : 0xdfb566, x, y, x + 4, y - 2, x + 6, y - 5); } b.stamp(); if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 13); }
  },
};

export const hatHoard: Scene = {
  says: {
    away: '{party} on Cold Tor in the tallest hats in the village. The griffin, already wearing one, has noticed.',
    won: '{party} cheering beside a heap of everybody\'s hats. The griffin has been allowed to keep one.',
    lost: '{party} in a gorse bush, bareheaded. The griffin has a tower of hats on and looks very pleased.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    moor(s, won ? 'bright' : lost ? 'grey' : 'day'); crag(s, 208, 130, 42, won || lost ? 30 : 46);
    if (won) { s.put(222, 100, true, (k) => griffin(k, 'happy', false, true)); s.shadow(172, 146, 36); for (let i = 0; i < 17; i++) { const r = i < 7 ? 0 : i < 12 ? 1 : i < 15 ? 2 : 3, k = i - [0, 7, 12, 15][r]!; hat(b, 138 + k * 12 + r * 9, 146 - r * 10, i * 5 + r, 12, (noise2(i, 1, 272) - 0.5) * 24); } b.poly(STEEL, (x) => (x < 174 ? 3 : 1), 163, 106, 166, 94, 174, 90, 182, 94, 185, 106); b.stamp(); }
    else s.put(208, lost ? 100 : 84, true, (k) => { griffin(k, lost ? 'happy' : 'calm', false, !lost); if (lost) for (let i = 0; i < 3; i++) hat(k, 12 + (i % 2), -61 - i * 9, i, 10, i % 2 ? 5 : -5); });
    if (lost) { for (const [x, y, r] of [[60, 148, 20], [92, 144, 24], [128, 146, 24], [158, 150, 17]] as const) b.ball(GORSE, x, y, r, r * 0.72); b.stamp(); }
    const at = enter(s, cast, won ? row([104, 62, 24, 234], 'cheer') : lost ? row([110, 66, 148, 28], 'sit', { bare: true }) : row([124, 82, 42, 160], 'ready'));
    if (lost) { for (const [x, y, r] of [[52, 157, 18], [84, 158, 20], [122, 158, 20], [156, 158, 17]] as const) b.ball(GORSE, x, y, r, r * 0.6); b.stamp(); for (let i = 0; i < 44; i++) { const x = 40 + noise2(i, 2, 272) * 130, y = 126 + noise2(i, 3, 272) * 32; b.dot(0xffd040, x, y); b.dot(0xffe88a, x + 1, y); } b.stamp(null); if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 13); }
    if (ending === 'away') at.forEach((p, i) => hat(b, p.head[0], p.head[1] - 9, i, 26 + (i % 2) * 6));
  },
};

export const weathercock: Scene = {
  says: {
    away: '{party} calling up to the griffin, which is sulking on a weathercock and will not look round.',
    won: '{party} cheering on the way home with the griffin walking beside them, pretending it was its own idea.',
    lost: '{party} on the ground with a weathercock and some of the roof. The griffin is having lunch.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    moor(s, won ? 'bright' : lost ? 'grey' : 'day');
    const x0 = won ? 26 : 200, low = ending === 'away' ? 30 : 0, wall = 0xd8ccb0;
    s.out.fillPoly([{ x: x0 - 26, y: 128 }, { x: x0 - 26, y: 72 + low }, { x: x0 + 26, y: 72 + low }, { x: x0 + 26, y: 128 }], wall); for (let y = 78 + low; y < 128; y += 8) for (let x = x0 - 26; x < x0 + 26; x++) if ((x + y) % 17) s.out.set(x, y, shade(wall, 0.86));
    b.poly(dye(0x6a7a9c), (x, y) => (Math.floor(y) % 5 === 0 ? 0 : x < x0 ? 3 : 1), x0 - 32, 74 + low, x0, 40 + low, x0 + 32, 74 + low); b.stamp(); if (lost) { b.ball([0x2a2438, 0x2a2438, 0x2a2438, 0x2a2438, 0x2a2438], x0 - 4, 58, 9, 7); b.stamp(); }
    b.poly(WOOD, 1, x0 - 8, 128, x0 - 8, 104, x0, 97, x0 + 8, 104, x0 + 8, 128); b.stamp();
    const cock = (x: number, y: number, turn: number): void => b.at(x, y, turn, () => { b.limb(IRON, [0, 0], [0, -14], 1.4); b.limb(IRON, [-13, -7], [13, -7], 1.2); b.stamp(); b.poly(GOLD, (_x, py) => (py < -20 ? 3 : 2), -10, -18, -14, -28, -5, -21, 4, -22, 6, -30, 10, -30, 14, -26, 9, -25, 6, -14, -4, -14); b.stamp(); });
    if (ending === 'away') s.put(x0 + 4, 76, false, (k) => griffin(k, 'cross', false, false));
    if (!lost) cock(x0, 42 + low * 1.3, 0);
    if (won) { s.shadow(196, 150, 28); s.put(192, 150, false, (k) => griffin(k, 'happy', false, true)); heart(s, 206, 74); }
    if (lost) { s.shadow(222, 146, 26); s.put(224, 146, true, (k) => griffin(k, 'happy', false, false)); b.ball(CREAM, 186, 146, 11, 3); b.stamp(); b.ball(dye(0xb0643c), 186, 142, 7, 4.4); b.limb(CREAM, [191, 141], [197, 138], 1.6); b.stamp(); }
    const at = enter(s, cast, won ? row([140, 98, 62, 236], 'cheer') : lost ? [...row([104], 'flat'), ...row([54, 24, 156], 'sit')] : row([134, 92, 50, 166], 'point'));
    if (lost) { cock(140, 154, 62); for (let i = 0; i < 9; i++) { const x = 40 + noise2(i, 1, 273) * 120, y = 128 + noise2(i, 2, 273) * 28; b.poly(dye(0x6a7a9c), 3, x, y, x + 8, y - 3, x + 10, y + 2, x + 2, y + 5); b.stamp(); } if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 13); }
    b.ball(STONE, 8, 157, 9, 6); b.stamp();
  },
};
