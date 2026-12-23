// src/knights/contest/screen/props.ts — the things in the odd contests: pies, dragons, scarecrows and
// what gets thrown at poets. Pure pixels, painted once each and kept by the stage.
import type { PixelBuffer } from '../../../art/pixel';
import { Brush } from '../../../art/knights/brush';
import { CREAM, FUR, GOLD, LEATHER, STEEL, WOOD, type Ramp } from '../../../art/knights/palette';
import { dye } from '../../../labs/art/chibi/ink';

/** A picture and the point in it that stands on the spot. */
export interface Prop { art: PixelBuffer; x: number; y: number }
const paint = (w: number, h: number, x: number, y: number, draw: (b: Brush) => void): Prop => {
  const b = new Brush(w, h, x, y);
  draw(b); b.stamp();
  return { art: b.out, x, y };
};

const CRUST: Ramp = [0x6b3a1c, 0xa7642c, 0xd2934a, 0xeebb6e, 0xffe0a0];
const EMBER: Ramp = [0x8c211b, 0xd6452b, 0xf08a35, 0xf9d765, 0xfff6c4];
const LEAF: Ramp = [0x24591f, 0x3b8a34, 0x63b041, 0x92d466, 0xc8f09a];
const TURNIP: Ramp = [0x6a2f5c, 0xa04c86, 0xe6cfe0, 0xf6eaf2, 0xffffff];

/** A pie on its plate, with this many bites out of it (0 to 3). Four bites is an empty plate. */
export const BITES = 4;
export const pie = (bites: number, burning = false): Prop => paint(34, 34, 17, 28, (b) => {
  b.ball(CREAM, 0, 0, 13, 3); b.stamp();
  if (bites >= BITES) { b.ball(CRUST, -3, -2, 2, 1); b.ball(CRUST, 4, -1, 1.5, 1); b.stamp(null); return; }
  const right = 11 - bites * 5;
  b.poly(CRUST, (x) => (x < -4 ? 3 : x > 4 ? 1 : 2), -11, -8, right, -8, right - 2, -1, -9, -1); b.stamp();
  b.poly(CRUST, (_x, y) => (y < -10 ? 4 : 3), -12, -8, -8, -12, Math.max(-6, right - 4), -12, right + 1, -8); b.stamp();
  for (let x = -7; x < right - 3; x += 5) b.line(CRUST[1], x, -10, x + 2, -10);
  b.stamp(null);
  if (burning) { b.limb(EMBER, [-4, -13], [-5, -19], 3, 0.6, 0.2); b.limb(EMBER, [2, -13], [3, -23], 4, 0.6, 0.2); b.stamp(EMBER[0]); }
});

/** A length of trestle table with a cloth over it. Tiles side by side. */
export const TABLE = { w: 24, h: 26 } as const;
export const table = (cloth: Ramp): Prop => paint(TABLE.w, TABLE.h, 0, 0, (b) => {
  b.poly(CREAM, 3, 0, 0, TABLE.w, 0, TABLE.w, 4, 0, 4);
  b.poly(CREAM, (x) => (x % 12 < 1.5 ? 1 : 2), 0, 4, TABLE.w, 4, TABLE.w, 17, 0, 17);
  b.poly(cloth, 2, 0, 14, TABLE.w, 14, TABLE.w, 17, 0, 17);
  for (let x = 0; x < TABLE.w; x += 12) b.poly(cloth, 1, x, 17, x + 12, 17, x + 6, 21);
  b.stamp(null);
});

/** Whose dragon is whose. */
export const HIDES: readonly Ramp[] = [0x4aa84a, 0xd65a4a, 0x4b86d6, 0xb06ad0, 0xe0a13a].map((c) => dye(c));
export type Wings = 0 | 1 | 2;
export interface DragonArt { behind: Prop; front: Prop }
const DRAGON = { w: 104, h: 84, x: 46, y: 58 } as const;
/** (0, 0) is the middle of its back, where the rider sits. It faces right. Asleep, it has landed. */
export function dragon(hide: Ramp, wings: Wings, asleep = false, cross = false): DragonArt {
  const belly: Ramp = [hide[0], CREAM[1], CREAM[2], CREAM[3], CREAM[4]], { w, h, x, y } = DRAGON;
  const wing = (b: Brush, side: number, lift: number): void => {
    const top = asleep ? 2 : [-30, -12, 8][wings]! + lift, out = asleep ? -18 : -24;
    b.poly(hide, (px, py) => ((px + py) % 9 < 1.4 ? 1 : 3), side, 4, side - 4, top * 0.7, side + out, top, side + out + 3, top * 0.4 + 6, side + out + 9, 9, side - 12, 10);
    b.stamp(); b.limb(hide, [side, 4], [side - 4, top * 0.7], 1.6, 1.2); b.limb(hide, [side - 4, top * 0.7], [side + out, top], 1.2, 0.8); b.stamp();
  };
  const behind = paint(w, h, x, y, (b) => {
    if (!asleep) wing(b, 4, -3);
    b.limb(hide, [-14, 10], [-30, 14], 5, 3); b.limb(hide, [-30, 14], [-40, asleep ? 16 : 6], 3, 1.4); b.stamp();
    b.poly(EMBER, 2, -44, asleep ? 14 : 2, -36, asleep ? 13 : 1, -39, asleep ? 20 : 9); b.stamp();
  });
  const front = paint(w, h, x, y, (b) => {
    for (const lx of [-10, 9]) { b.limb(hide, [lx, 14], [lx + (asleep ? 5 : -2), asleep ? 19 : 22], 3.4, 2.6); b.stamp(); }
    b.ball(hide, 0, 9, 20, 10); b.stamp();
    b.ball(belly, 3, 14, 13, 4); b.stamp(null);
    // Neck, then the head: up and proud, or flat on the grass.
    const head: readonly [number, number] = asleep ? [31, 14] : [29, -13];
    b.limb(hide, [14, 6], asleep ? [24, 13] : [24, -6], 6.5, 4.5); b.stamp();
    b.limb(LEATHER, [head[0] - 4, head[1] - 5], [head[0] - 9, head[1] - 11], 1.8, 0.7); b.stamp();
    b.ball(hide, head[0], head[1], 8, 7); b.limb(hide, [head[0] + 4, head[1] + 2], [head[0] + 12, head[1] + 3], 4.6, 3.6); b.stamp();
    b.dot(hide[0], head[0] + 13, head[1] + 1);
    if (asleep) b.line(hide[0], head[0] + 1, head[1] - 1, head[0] + 5, head[1] - 1);
    else {
      b.poly(CREAM, 4, head[0], head[1] - 5, head[0] + 5, head[1] - 5, head[0] + 5, head[1], head[0], head[1]);
      b.poly(STEEL, 0, head[0] + 3, head[1] - 4, head[0] + 5, head[1] - 4, head[0] + 5, head[1], head[0] + 3, head[1]);
      if (cross) { b.line(hide[0], head[0] - 1, head[1] - 7, head[0] + 5, head[1] - 4); b.line(hide[0], head[0] - 1, head[1] - 6, head[0] + 5, head[1] - 3); }
    }
    b.stamp(null);
    for (const [sx, sy] of [[13, -4], [18, -9]] as const) if (!asleep) b.poly(EMBER, 2, sx, sy + 4, sx - 3, sy - 2, sx + 4, sy);
    b.stamp();
    b.poly(LEATHER, 2, -8, -1, 8, -1, 10, 4, -10, 4); b.stamp();
    wing(b, -6, 0);
  });
  return { behind, front };
}

export const HATS = ['bonnet', 'topper', 'straw'] as const;
export type Hat = (typeof HATS)[number];
/** Stands on its brim. */
export const hat = (kind: Hat): Prop => paint(28, 22, 14, 18, (b) => {
  const cloth: Ramp = kind === 'straw' ? GOLD : kind === 'topper' ? STEEL : dye(0xd65a8a);
  b.ball(cloth, 0, 0, 11, 2.6); b.stamp();
  if (kind === 'topper') b.poly(cloth, (x) => (x < -2 ? 2 : 1), -6, -1, -7, -13, 7, -13, 6, -1); else b.ball(cloth, 0, -3, 7, kind === 'straw' ? 6 : 7);
  b.stamp();
  b.poly(EMBER, 1, -6, -3, 6, -3, 6, -1, -6, -1); b.stamp(null);
});
/** A turnip on a stick, without a hat. Its head is `CROWN` above the ground. */
export const CROWN = 40;
export const scarecrow = (coat: Ramp): Prop => paint(48, 58, 24, 54, (b) => {
  b.limb(WOOD, [0, 0], [0, -30], 1.6); b.stamp();
  b.limb(WOOD, [-17, -22], [17, -22], 1.4); b.stamp();
  b.poly(coat, (x) => (x < -2 ? 3 : 2), -6, -26, 6, -26, 9, -7, 5, -9, 1, -6, -4, -9, -9, -7); b.stamp();
  for (const s of [-1, 1]) { b.limb(coat, [s * 5, -23], [s * 13, -22], 3.4, 3); b.stamp(); b.limb(GOLD, [s * 15, -22], [s * 19, -19], 1.4, 0.7); b.stamp(); }
  b.ball(TURNIP, 0, -32, 7, 7); b.stamp();
  b.dot(TURNIP[0], -3, -33); b.dot(TURNIP[0], 2, -33); b.line(TURNIP[0], -3, -29, 0, -28, 3, -29); b.stamp(null);
});

export const bow = (): Prop => paint(18, 40, 6, 20, (b) => {
  b.limb(WOOD, [0, -16], [6, -6], 1.2, 1.6); b.limb(WOOD, [6, -6], [6, 6], 1.6); b.limb(WOOD, [6, 6], [0, 16], 1.6, 1.2); b.stamp();
  b.line(CREAM[3], 0, -16, 0, 16); b.stamp(null);
});
export const arrow = (): Prop => paint(26, 9, 13, 4, (b) => {
  b.line(WOOD[3], -10, 0, 9, 0); b.line(EMBER[1], -11, -1, -7, -1); b.line(EMBER[1], -11, 1, -7, 1); b.line(STEEL[3], 9, -1, 11, 0); b.line(STEEL[3], 9, 1, 11, 0); b.stamp();
});
export const turnip = (): Prop => paint(22, 24, 11, 14, (b) => {
  b.limb(LEAF, [0, -5], [-4, -11], 1.6, 0.8); b.limb(LEAF, [0, -5], [4, -11], 1.6, 0.8); b.stamp();
  b.ball(TURNIP, 0, 0, 7, 6.5); b.stamp();
});
export const sausage = (): Prop => paint(22, 14, 11, 7, (b) => { b.limb(dye(0xb4553a), [-5, 1], [5, -1], 3.2); b.stamp(); });
export const lectern = (): Prop => paint(30, 38, 15, 35, (b) => {
  b.limb(WOOD, [0, 0], [0, -20], 2); b.stamp(); b.limb(WOOD, [-6, 0], [6, 0], 1.6); b.stamp();
  b.poly(WOOD, 3, -10, -18, 10, -18, 8, -26, -8, -26); b.stamp(); b.poly(CREAM, 3, -7, -20, 7, -20, 6, -25, -6, -25); b.line(FUR[1], -4, -23, 4, -23); b.stamp(null);
});

/** Little signs that pop up over people. */
const SIGNS = {
  heart: ['.oo.oo.', 'orrorro', 'orrrrro', '.orrro.', '..oro..', '...o...'],
  laugh: ['.ooooo.', 'oyyyyyo', 'oyoyoyo', 'oyyyyyo', 'oyoooyo', 'oyyyyyo', '.ooooo.'],
  shock: ['ooooo', 'orrro', 'orrro', 'orrro', 'orrro', 'ooooo', 'orrro', 'orrro', 'ooooo'],
  star: ['...o...', '..oyo..', 'oooyooo', 'oyyyyyo', '.oyyyo.', 'oyyoyyo', 'ooo.ooo'],
  sleep: ['ooooooooo', 'owwwwwwwo', 'oooooowwo', '...oowwo.', '..owwoo..', '.owwooooo', 'owwwwwwwo', 'ooooooooo'],
} as const;
export type Sign = keyof typeof SIGNS;
const INKS = { o: 0x2a1d2b, r: 0xe8505b, y: 0xf9d765, w: 0xffffff } as const;
export const sign = (id: Sign): Prop => paint(13, 11, 6, 5, (b) => { b.grid(SIGNS[id], INKS, 0, 0); b.stamp(null); });
