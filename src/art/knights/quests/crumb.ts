// src/art/knights/quests/crumb.ts — what Baron Crumb did next: a pond, a great many beds, and dinner standing up.
import { noise2, shade } from '../../pixel';
import type { Brush } from '../brush';
import { drawBanner } from '../gear';
import { CREAM, GOLD, SILVER, STEEL, WOOD, type Ramp } from '../palette';
import { flame } from './beasts';
import { row } from './cast';
import { folk } from './folk';
import { heart, stars } from './props';
import { enter, type Scene } from './scene';
import { BARON, bed, castle, LAWN, POND } from './smallCastle';
import type { Stage } from './stage';

const DRAKE: Ramp = [0x1f5a3a, 0x1f5a3a, 0x2f8f5a, 0x5cc48a, 0xa4e8c0], TICKING: readonly Ramp[] = [[0x4a5a8c, 0x7a8cc0, 0xb4c4e8, 0xe4ecfc, 0xffffff], [0x8c4a5a, 0xc07a8a, 0xe8b4be, 0xfce4e8, 0xffffff], CREAM];
const SOFA: Ramp = [0x4a2458, 0x733a86, 0x9c58b0, 0xc488d4, 0xecc4f4];

/** Drilled, helmeted and quite cross. */
function duck(b: Brush, x: number, y: number, left: boolean, armed: boolean): void {
  const d = left ? -1 : 1;
  b.ball(CREAM, x, y - 4, 7.5, 4.6); b.poly(CREAM, 2, x - 6 * d, y - 6, x - 11 * d, y - 9, x - 7 * d, y - 2); b.stamp(); b.ball(DRAKE, x + 6 * d, y - 11, 4); b.stamp(); b.poly(GOLD, 2, x + 9 * d, y - 12, x + 14 * d, y - 10, x + 9 * d, y - 9); b.stamp(); b.dot(0xffffff, x + 7 * d, y - 12); b.stamp(null);
  if (armed) { b.poly(STEEL, 3, x + 1 * d, y - 13, x + 3 * d, y - 17, x + 8 * d, y - 17, x + 11 * d, y - 13); b.stamp(); }
}
function tub(b: Brush, x: number, y: number, turn = 0): void {
  b.at(x, y, turn, () => { b.poly(SILVER, (px) => (px < -8 ? 3 : px > 12 ? 1 : 2), -25, -18, 25, -18, 19, 0, -19, 0); b.stamp(); b.limb(SILVER, [-26, -18], [26, -18], 2.4); b.stamp(); for (const dx of [-15, 15]) b.ball(GOLD, dx, 2, 3); b.stamp(); });
}
function field(s: Stage, mood: 'day' | 'bright' | 'dusk'): void {
  s.sky(mood === 'bright' ? [0x4f9fd6, 0x86c8ea, 0xc7e8ea, 0xfff2cf] : mood === 'dusk' ? [0x8a7fae, 0xc295ac, 0xefb294, 0xffd9a0] : [0x6fa8d0, 0x9cc6dc, 0xd2e3d8, 0xf6ebc8], 0, 100);
  s.hill(mood === 'dusk' ? 0x9a8f98 : 0x92b09c, 74, 7, 6); s.hill(mood === 'dusk' ? 0x7d8a68 : 0x7c9f68, 92, 4, 2); s.ground(LAWN, s.hill(0, 106, 2, 3), 181);
}

export const pondRepublic: Scene = {
  says: {
    away: '{party} up to the knees in a pond. A baron is ruling it from a raft, with a bathtub for a navy and ducks in helmets.',
    won: '{party} cheering by the pond. The bathtub is upside down and the baron is on the bank in a towel, with soup.',
    lost: '{party} soaked and sitting on the bank, surrounded by ducks in helmets. The baron is waving a flag with a duck on it.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    field(s, won ? 'bright' : lost ? 'dusk' : 'day');
    s.oval(LAWN[1], 164, 120, 116, 20, 1); s.oval(POND[0], 164, 120, 113, 18, 1); for (let i = 0; i < 26; i++) s.oval(POND[1], 70 + noise2(i, 1, 251) * 180, 107 + noise2(i, 2, 251) * 26, 7, 0.8, 0.7);
    // Out there, you are in it with them.
    if (ending === 'away') s.water(POND[0], POND[1], 112);
    const flag = (x: number, y: number): void => { b.limb(WOOD, [x, y], [x, y - 58], 1.6); b.stamp(); b.poly(CREAM, 3, x + 1, y - 58, x + 34, y - 56, x + 34, y - 34, x + 1, y - 36); b.stamp(); if (lost) duck(b, x + 16, y - 40, false, false); else { b.grid(['x.x.x', 'xxxxx', 'xxxxx'], { x: 0xb0395a }, x + 18, y - 46); b.stamp(null); } };
    if (!won) {
      const rx = 176, ry = 116; b.poly(WOOD, (px) => (Math.floor(px) % 8 === 0 ? 0 : 2), rx - 36, ry - 6, rx + 36, ry - 6, rx + 40, ry + 4, rx - 40, ry + 4); b.stamp();
      flag(rx + 14, ry - 4); s.put(rx - 8, ry - 3, true, (k) => folk(k, { ...BARON, face: lost ? 'happy' : 'cross', arms: lost ? 'up' : 'wave' }));
      if (!lost) { tub(b, 234, 124); duck(b, 234, 109, true, true); }
    } else { tub(b, 196, 110, 180); duck(b, 226, 118, false, false); duck(b, 150, 114, true, false); for (const [x, y, r] of [[182, 92, 2], [190, 84, 3], [198, 90, 2]] as const) { b.ball([0x9fd6e6, 0xc4e8f0, 0xe4f6fa, 0xffffff, 0xffffff], x, y, r); b.stamp(); } }
    if (won) { s.shadow(212, 146, 14); s.put(212, 146, true, (k) => { folk(k, { ...BARON, gown: 0xe6eef6, face: 'happy', arms: 'out', long: true }); k.poly(CREAM, 3, 12, -26, 26, -26, 23, -19, 15, -19); k.stamp(); k.line(0xffffff, 18, -29, 20, -33, 18, -37); k.stamp(null); }); }
    const at = enter(s, cast, won ? row([134, 90, 48, 166], 'cheer') : lost ? row([104, 58, 24, 146], 'sit') : row([112, 72, 36, 146], 'ready', { bare: true }));
    if (ending === 'away') row([112, 72, 36, 146], 'ready').slice(0, at.length).forEach(({ x, y }) => s.wade(POND[0], POND[1], x, y, 14));
    if (lost) { duck(b, 134, 154, true, true); duck(b, 160, 146, true, true); duck(b, 186, 153, true, true); duck(b, 78, 156, false, true); duck(b, 214, 148, true, true); if (at[0]) { duck(b, at[0].head[0], at[0].head[1] - 9, false, true); stars(s, at[0].head[0], at[0].head[1] - 32); } }
    if (won) s.scatter([GOLD[3], 0xffffff, cast.c.cloth[3]], 50, 61, 6, 90);
  },
};

function mattress(b: Brush, x: number, y: number, i: number, turn = 0): void { b.at(x, y, turn, () => { b.poly(TICKING[i % 3]!, (px) => (Math.floor(px / 4) % 2 ? 2 : 3), -21, -7, 21, -7, 22, -1, 21, 1, -21, 1, -22, -1); b.stamp(); }); }

export const bedCastle: Scene = {
  says: {
    away: '{party} looking up at a small castle with every bed it owns piled on the roof. The baron looks tired.',
    won: '{party} cheering on and around a hill of mattresses. Their banner is on the tower and the baron is asleep on top of the pile.',
    lost: '{party} flat, soaked and covered in bubbles beside a bath. The baron has crowned himself again.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    field(s, won ? 'bright' : lost ? 'dusk' : 'day');
    if (won) { b.at(204, 82, 0, () => { b.limb(WOOD, [0, 0], [0, -52], 1.8); b.stamp(); drawBanner(b, cast.c, cast.who[0]?.look.emblem ?? 'cross', 0, -50, 0.8); }); }
    else if (lost) s.put(196, 78, true, (k) => folk(k, { ...BARON, face: 'happy', arms: 'up' }));
    else { bed(b, 178, 58, -8); bed(b, 214, 58, 6); bed(b, 196, 44, 3); s.put(196, 78, true, (k) => folk(k, { ...BARON, face: 'asleep', arms: 'down' })); }
    castle(s, 196, 126, won);
    if (won) {
      // Straight up the bedding and in at the window.
      s.shadow(150, 146, 50); for (let r = 0; r < 6; r++) for (let i = 0; i < Math.ceil((6 - r) / 2); i++) mattress(b, 150 + (i - (Math.ceil((6 - r) / 2) - 1) / 2) * 40 + (noise2(r, i, 252) - 0.5) * 6, 145 - r * 8, r + i, (noise2(i, r, 252) - 0.5) * 6);
      b.at(128, 91, 90, () => folk(b, { ...BARON, face: 'asleep' }));
      for (const [x, y] of [[172, 74], [182, 62]] as const) { b.grid(['zzzz', '..z.', '.z..', 'zzzz'], { z: 0xffffff }, x, y); b.stamp(); }
    }
    if (!won) { mattress(b, 134, 126, 1, 8); mattress(b, 238, 138, 0, -12); }
    if (lost) { s.oval(POND[0], 128, 151, 74, 8, 0.9); s.oval(POND[1], 118, 150, 50, 3, 0.7); tub(b, 172, 142, 156); }
    const at = enter(s, cast, won ? row([92, 48, 226, 24], 'cheer') : lost ? [...row([112], 'flat'), ...row([56, 24, 212], 'sit')] : row([112, 70, 32, 146], 'ready'));
    if (lost) { for (let i = 0; i < 22; i++) { b.ball([0xb49ad8, 0xd4c4f0, 0xf0e8fc, 0xffffff, 0xffffff], 60 + noise2(i, 1, 253) * 130, 112 + noise2(i, 2, 253) * 42, 1.6 + noise2(i, 3, 253) * 3); b.stamp(0x8a78b4); } if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 13); }
    if (won) { for (let i = 0; i < 24; i++) { const x = 60 + noise2(i, 4, 253) * 150, y = 40 + noise2(i, 5, 253) * 90; b.line(0xffffff, x, y, x + 3, y - 1, x + 5, y - 3); } b.stamp(null); }
  },
};

/** A dining hall with everything in it but somewhere to sit. */
export const standingDinner: Scene = {
  says: {
    away: '{party} at dinner with Baron Crumb. Everyone is standing up, and nobody has mentioned it.',
    won: '{party} cheering in the baron\'s hall. The baron has put his crown down and is sitting on a new sofa.',
    lost: '{party} on the floor of the baron\'s hall, wearing the soup tureen. The baron has put his crown straight.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won', wall = 0x8f8a9c;
    for (let y = 0; y < 112; y++) for (let x = 0; x < 256; x++) { const r = Math.floor(y / 9), off = (r % 2) * 10; s.out.set(x, y, y % 9 === 0 || (x + off) % 20 === 0 ? shade(wall, 0.76) : noise2(Math.floor((x + off) / 20), r, 254) < 0.3 ? shade(wall, 0.92) : wall); }
    for (let y = 112; y < 160; y++) for (let x = 0; x < 256; x++) s.out.set(x, y, y < 114 ? 0x3f342f : (y - 112) % 9 === 0 ? 0x5a3c2c : noise2(x >> 4, Math.floor((y - 112) / 9), 255) < 0.3 ? 0x86583c : 0x936544);
    // Paler patches, where the furniture was.
    for (const [x, y, w, h] of [[14, 60, 34, 50], [206, 72, 38, 38]] as const) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) s.out.set(i, j, shade(0xb4aebc, noise2(i >> 3, j >> 3, 256) < 0.3 ? 0.96 : 1));
    b.poly([0x1f1a2c, 0x1f1a2c, 0x2f2838, 0x2f2838, 0x2f2838], 2, 104, 112, 104, 76, 114, 66, 142, 66, 152, 76, 152, 112); b.stamp();
    b.at(128, 110, -90, () => flame(b, 30, 11)); b.poly(WOOD, 3, 98, 66, 158, 66, 158, 60, 98, 60); b.stamp();
    // His portrait, by him.
    b.poly(GOLD, 2, 112, 12, 144, 12, 144, 52, 112, 52); b.stamp(); b.poly([0x3f5a6c, 0x3f5a6c, 0x5a7a8c, 0x5a7a8c, 0x5a7a8c], 2, 116, 16, 140, 16, 140, 48, 116, 48); b.stamp(null); b.ball([0x74383a, 0xc66b56, 0xed9f78, 0xffc79b, 0xffe2bd], 128, 33, 6); b.ball([0x4a2a1c, 0x6b3a22, 0x8a4a2c, 0xa8643c, 0xc88850], 128, 39, 6, 4); b.poly(GOLD, 3, 121, 28, 121, 21, 125, 25, 128, 20, 131, 25, 135, 21, 135, 28); b.poly([0xb0395a, 0xb0395a, 0xb0395a, 0xb0395a, 0xb0395a], 2, 119, 48, 121, 43, 135, 43, 137, 48); b.stamp(null);
    const soup = (x: number, y: number, turn = 0): void => { b.at(x, y, turn, () => { b.ball(SILVER, 0, 0, 13, 9); b.poly(SILVER, 3, -14, -3, 14, -3, 14, -6, -14, -6); b.stamp(); for (const d of [-15, 15]) b.ball(SILVER, d, -2, 3); b.stamp(); }); };
    if (won) {
      s.shadow(196, 146, 42); b.poly(SOFA, (_x, y) => (y < 112 ? 3 : 2), 160, 106, 232, 106, 234, 140, 158, 140); b.stamp(); s.put(196, 142, true, (k) => folk(k, { ...BARON, hat: 'none', face: 'happy', arms: 'up' }));
      b.poly(SOFA, 3, 162, 128, 230, 128, 230, 144, 162, 144); b.stamp(); for (const x of [156, 236]) { b.ball(SOFA, x, 126, 8, 7); b.poly(SOFA, 2, x - 6, 126, x + 6, 126, x + 6, 145, x - 6, 145); b.stamp(); } heart(s, 196, 76);
      s.shadow(244, 156, 9); b.poly(GOLD, (_x, y) => (y > 152 ? 1 : 3), 236, 156, 235, 147, 239, 151, 243, 146, 247, 151, 251, 147, 250, 156); b.stamp();
    } else {
      s.shadow(214, 140, 14); s.put(214, 140, true, (k) => folk(k, { ...BARON, face: lost ? 'cross' : 'plain', arms: lost ? 'hips' : 'out' }));
      if (!lost) { for (const x of [152, 192]) b.poly(WOOD, 1, x - 2, 116, x + 2, 116, x + 2, 148, x - 2, 148); b.stamp(); b.poly(CREAM, (px, y) => (y < 112 ? 4 : Math.floor(px / 6) % 2 ? 2 : 3), 142, 108, 204, 108, 206, 122, 142, 122); b.stamp(); soup(172, 101); b.line(0xffffff, 170, 90, 172, 86, 170, 82); b.line(0xffffff, 176, 90, 178, 85, 176, 80); b.stamp(null); }
      else { b.at(170, 146, 18, () => { b.poly(CREAM, 3, -34, -6, 34, -6, 34, 0, -34, 0); b.stamp(); for (const x of [-26, 26]) b.poly(WOOD, 1, x - 2, -26, x + 2, -26, x + 2, -6, x - 2, -6); b.stamp(); }); }
    }
    const at = enter(s, cast, won ? row([112, 70, 28, 140], 'cheer') : lost ? row([98, 48, 22, 134], 'sit') : row([116, 74, 36, 236], 'stand'));
    if (lost && at[0]) { const [x, y] = at[0].head; soup(x, y - 8, 176); for (const [dx, l] of [[-10, 9], [-3, 5], [8, 11]] as const) b.limb([0x8a5a1c, 0xb87c28, 0xe0a440, 0xf8cc70, 0xfff0b4], [x + dx, y - 5], [x + dx, y - 5 + l], 1.8); b.stamp(); stars(s, x, y - 24); }
    if (won) s.scatter([GOLD[3], 0xffffff], 40, 63, 6, 90);
  },
};
