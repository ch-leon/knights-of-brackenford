// src/art/knights/people/hats.ts — the headgear in face.ts seen from the front, for portraits.
// head.ts has the same pieces at sprite size.
import { CREAM, FUR, GOLD, IRON, SILVER, type Ramp } from '../palette';
import type { Easel, Shade } from './easel';
import { BONE, hatPaint, type Headgear } from './face';
import type { Sitter } from './portrait';

const X = 36;
type Paint = (s: Sitter) => void;

const pair = (v: readonly number[], paint: (p: number[], side: 1 | -1) => void): void => { for (const s of [1, -1] as const) paint(v.map((n, i) => (i % 2 ? n : X + n * s)), s); };
/** Polished metal, curved about the middle of the head. */
const curved = (base: number, wide = 18): Shade => (x, y) => base + 1.1 - Math.abs((x - X) / wide + 0.35) * 1.9 - Math.max(0, y - 34) * 0.03;
const mail: Shade = (x, y) => ((Math.floor(x * 0.8 + (Math.floor(y * 0.8) % 2) * 0.5) % 2) ? 1.2 : 2.5) - Math.max(0, x - 44) * 0.05;
/** The brow throws a shadow on whatever is under it. */
function shade(e: Easel, y: number, half = 14): void { e.shape([0x2b1a2e, 0x2b1a2e, 0x2b1a2e, 0x2b1a2e, 0x2b1a2e], 0, [X - half, y - 1, X + half, y - 1, X + half, y + 1.6, X, y + 2.6, X - half, y + 1.6], false); e.glaze(0.38); }
function dome(e: Easel, r: Ramp, top = 3, base = 23, wide = 18): void {
  e.shape(r, curved(2.1, wide), [X - wide, base, X - wide + 0.6, base - 9, X - wide * 0.62, top + 3.4, X, top, X + wide * 0.62, top + 3.4, X + wide - 0.6, base - 9, X + wide, base, X, base + 1]); e.stamp();
}
function band(e: Easel, r: Ramp, y: number, half = 18.6, h = 4): void { e.shape(r, curved(2.4, half), [X - half, y, X, y + 1.4, X + half, y, X + half, y + h, X, y + h + 1.4, X - half, y + h], false); e.stamp(); }
function rivets(e: Easel, r: Ramp, y: number, ...xs: number[]): void { for (const x of xs) e.ball(r, X + x, y + 1.2 - Math.abs(x) * 0.06, 1.1); e.stamp(r[0], 0.4); }
function cheeks(e: Easel, r: Ramp, trim: Ramp): void {
  pair([19, 22, 19.4, 34, 17, 44, 11, 47, 12.6, 38, 13, 26, 14, 22], (p) => { e.shape(r, curved(2), p); e.stamp(); });
  pair([13.4, 26, 13, 37, 11.4, 45.6], (p) => { e.stroke(trim[2], 1, ...p); e.stamp(null); });
}
/** A curling horn or a beam of antler: a chain of tapering limbs. */
function chain(e: Easel, r: Ramp, side: number, v: readonly (readonly [x: number, y: number, r: number])[]): void {
  for (let i = 0; i + 1 < v.length; i++) { const a = v[i]!, b = v[i + 1]!; e.limb(r, [X + a[0] * side, a[1]], [X + b[0] * side, b[1]], a[2], b[2], side > 0 ? -0.25 : 0.1); }
}

const BEHIND: Partial<Record<Headgear, Paint>> = {
  hood({ e, c }) {
    e.shape(c.cloth, (x, y) => 1.9 - (x - X) * 0.04 + Math.sin((x - X) * 0.35) * 0.3 - Math.max(0, y - 40) * 0.03, [X - 20, 54, X - 21, 36, X - 19, 20, X - 11, 7, X + 1, 2, X + 12, 7, X + 19, 20, X + 21, 36, X + 20, 54, X, 60]); e.stamp();
  },
  coif({ e, metal }) { e.shape(metal, mail, [X - 19, 56, X - 18.4, 36, X - 17, 18, X - 9, 7, X, 5, X + 9, 7, X + 17, 18, X + 18.4, 36, X + 19, 56, X, 62]); e.stamp(); },
};

const FRONT: Partial<Record<Headgear, Paint>> = {
  hood({ e, c }) {
    // The rim, standing proud of the face, and its shadow.
    shade(e, 17, 11);
    e.shape(c.cloth, (x, y) => 3 - (x - X) * 0.045 - Math.max(0, y - 36) * 0.03, [X, 8, X + 11, 12, X + 17.6, 24, X + 18, 38, X + 12, 53, X + 9.6, 51, X + 14.4, 38, X + 13.4, 25, X + 8, 17.6, X, 15.4, X - 8, 17.6, X - 13.4, 25, X - 14.4, 38, X - 9.6, 51, X - 12, 53, X - 18, 38, X - 17.6, 24, X - 11, 12]); e.stamp();
    pair([0, 15, 8, 17.2, 13.6, 25, 14.6, 38, 10.4, 50], (p) => e.stroke(c.trim[2], 0.9, ...p)); e.stamp(null);
  },
  coif({ e, metal, c }) {
    e.shape(metal, mail, [X, 8, X + 11, 12, X + 17, 24, X + 17.4, 40, X + 11, 53, X, 56, X - 11, 53, X - 17.4, 40, X - 17, 24, X - 11, 12, X, 8, X, 17, X - 9, 19, X - 13.2, 27, X - 13.6, 38, X - 9.6, 47, X, 51.4, X + 9.6, 47, X + 13.6, 38, X + 13.2, 27, X + 9, 19, X, 17], false); e.stamp();
    e.limb(c.cloth, [X - 15.6, 17], [X, 14], 2); e.limb(c.cloth, [X, 14], [X + 15.6, 17], 2, 2, -0.3); e.stamp(); e.ball(GOLD, X, 14.4, 2.2); e.stamp();
  },
  cap({ e, c }) {
    shade(e, 21);
    e.shape(CREAM, 2.8, [X + 14, 16, X + 18, 6, X + 25, 0, X + 24, 8, X + 18, 17]); e.stamp(); e.stroke(CREAM[1], 0.7, X + 15, 16, X + 23.6, 2); e.stamp(null);
    e.shape(c.cloth, (x, y) => 2.6 - (x - X) * 0.045 - Math.max(0, y - 14) * 0.05, [X - 17, 20, X - 15, 10, X - 6, 3, X + 5, 4, X + 14, 10, X + 17, 20, X, 22]); e.stamp();
    e.shape(c.cloth, (x, y) => 3 - (x - X) * 0.035 - (y - 17) * 0.16, [X - 24, 20, X - 14, 15.6, X, 14.4, X + 14, 15.6, X + 24, 20, X + 19, 24.6, X, 22, X - 19, 24.6]); e.stamp();
    e.stroke(c.trim[2], 1, X - 21, 21.4, X - 10, 19.4, X, 19, X + 10, 19.4, X + 21, 21.4); e.stamp(null);
  },
  kettle({ e, metal, c }) {
    shade(e, 23); dome(e, metal, 2, 20, 15.6); e.stroke(metal[4], 1.1, X - 1, 3, X - 1, 17); e.glaze(0.6);
    e.shape(metal, (x, y) => 2.9 - (x - X) * 0.03 - (y - 18) * 0.2, [X - 28, 23, X - 17, 17.4, X, 16, X + 17, 17.4, X + 28, 23, X + 17, 26, X, 24.4, X - 17, 26]); e.stamp();
    e.stroke(c.trim[2], 1.5, X - 14.6, 15.4, X, 14, X + 14.6, 15.4); e.stamp(null); rivets(e, metal, 21.4, -18, -9, 0, 9, 18);
  },
  nasal({ e, metal, c }) {
    shade(e, 25);
    e.shape(metal, curved(2.1), [X - 17.6, 23, X - 16, 14, X - 8, 5, X, -1, X + 8, 5, X + 16, 14, X + 17.6, 23], false); e.stamp(); e.stroke(metal[1], 0.9, X, 0, X, 22); e.stamp(null);
    band(e, c.trim, 20); rivets(e, c.trim, 22.2, -14, -7, 7, 14);
    e.shape(metal, (x) => (x < X ? 3.2 : 2), [X - 3, 22, X + 3, 22, X + 2.6, 36, X + 3.4, 40, X - 3.4, 40, X - 2.6, 36], false); e.stamp();
  },
  sallet({ e, metal, c }) {
    shade(e, 22); pair([18.6, 18, 20, 32, 23, 44, 14, 41, 14, 24], (p) => { e.shape(metal, curved(1.9, 20), p); e.stamp(); });
    dome(e, metal, 4, 23);
    // The visor, pushed up like spectacles.
    e.shape(metal, curved(2.7, 21), [X - 20.6, 14, X - 13, 6.4, X, 4.4, X + 13, 6.4, X + 20.6, 14, X + 17.6, 20.4, X, 16.4, X - 17.6, 20.4]); e.stamp();
    e.stroke(IRON[0], 1.5, X - 14, 12.4, X - 3, 10.4); e.stroke(IRON[0], 1.5, X + 3, 10.4, X + 14, 12.4); e.stamp(null);
    e.stroke(c.trim[2], 1, X - 17, 19, X, 15.2, X + 17, 19); e.stamp(null); for (const s of [1, -1]) e.ball(GOLD, X + s * 18.4, 18, 2.6); e.stamp();
  },
  crested({ e, metal, c }) {
    e.shape(c.cloth, (x, y) => 2.4 + Math.sin(y * 1.9) * 0.6 - (x - X) * 0.08, [X - 4.6, 18, X - 6, 6, X - 4, 0, X, -2, X + 4, 0, X + 6, 6, X + 4.6, 18]); e.stamp();
    shade(e, 24); cheeks(e, metal, GOLD); dome(e, metal, 7, 22); band(e, GOLD, 19.4);
    e.shape(c.cloth, (x) => 2.8 - (x - X) * 0.12 + Math.sin(x * 2.4) * 0.4, [X - 3.6, 17, X - 4.6, 7, X, 1, X + 4.6, 7, X + 3.6, 17]); e.stamp(); e.ball(GOLD, X, 19, 3); e.stamp();
  },
  horned({ e, metal, c }) {
    for (const s of [1, -1]) { chain(e, BONE, s, [[14, 16, 4.6], [23, 15, 4], [28, 9, 3], [28.6, 0, 1]]); e.stamp(); e.stroke(BONE[1], 0.8, X + s * 19, 12.4, X + s * 20, 18.6); e.stroke(BONE[1], 0.8, X + s * 23, 11, X + s * 25.4, 16); e.glaze(0.8); }
    shade(e, 24); dome(e, metal, 3, 22); e.stroke(metal[3], 3, X, 4, X, 21); e.stamp(metal[1], 0.7); band(e, c.trim, 19.4); rivets(e, metal, 21.6, -14, -7, 0, 7, 14);
    e.shape(metal, (x) => (x < X ? 3 : 2), [X - 2.4, 23, X + 2.4, 23, X + 2.8, 32, X, 34, X - 2.8, 32], false); e.stamp();
  },
  antlers({ e, c }) {
    for (const s of [1, -1]) { chain(e, WOODY, s, [[10, 12, 2.6], [18, 7, 2.3], [22, -2, 1.8]]); chain(e, WOODY, s, [[17, 8, 1.9], [26, 8, 1.6], [31, 2, 0.8]]); chain(e, WOODY, s, [[25, 8, 1.4], [30, 11, 0.7]]); chain(e, WOODY, s, [[14, 9.6, 1.7], [14, 2, 0.8]]); e.stamp(); }
    shade(e, 23);
    e.shape(FUR, (x, y) => 2.3 - (x - X) * 0.04 + Math.sin(x * 1.7 + y * 1.3) * 0.35, [X - 18, 21, X - 15, 10, X - 6, 5, X + 6, 5, X + 15, 10, X + 18, 21]); e.stamp();
    for (let x = -18; x <= 18; x += 3) e.limb(FUR, [X + x, 19 - Math.abs(x) * 0.03], [X + x + (x % 2 ? 0.8 : -0.6), 25.4], 2.6, 0.9, 0.2); e.stamp(FUR[0], 0.7); e.ball(c.trim, X, 15, 3); e.stamp(); e.ball(c.cloth, X, 15, 1.5); e.stamp(null);
  },
  winglet({ e, metal, c }) {
    for (const s of [1, -1]) {
      for (const [a, b, r] of [[[17, 26], [28, 12], 2.4], [[17, 23], [27, 4], 2.6], [[17, 20], [23.4, -1], 2.6]] as const) { e.limb(SILVER, [X + a[0] * s, a[1]], [X + b[0] * s, b[1]], r, 1, s > 0 ? -0.3 : 0); e.stamp(SILVER[0], 0.8); }
    }
    shade(e, 24); cheeks(e, metal, GOLD); dome(e, metal, 4, 22); e.shape(GOLD, curved(2.4), [X - 18.6, 20, X - 8, 19, X, 11, X + 8, 19, X + 18.6, 20, X + 18.6, 24, X + 7, 23.6, X, 26, X - 7, 23.6, X - 18.6, 24], false); e.stamp();
    e.ball(c.cloth, X, 19, 2.4, 3); e.stamp(GOLD[0], 0.6); e.dot(c.cloth[4], X - 0.8, 17.8, 0.7); e.stamp(null); for (const s of [1, -1]) e.ball(GOLD, X + s * 17.6, 23, 3); e.stamp();
  },
  circlet({ e, c }) {
    e.limb(GOLD, [X - 17.4, 20], [X - 7, 22], 1.7); e.limb(GOLD, [X - 7, 22], [X + 7, 22], 1.7); e.limb(GOLD, [X + 7, 22], [X + 17.4, 20], 1.7, 1.7, -0.3); e.shape(GOLD, 3, [X - 5, 21, X, 13.6, X + 5, 21, X, 24.6], false); e.stamp();
    e.ball(c.cloth, X, 19.8, 2, 2.6); e.stamp(GOLD[0], 0.5); e.dot(c.cloth[4], X - 0.6, 18.8, 0.6); e.stamp(null);
  },
  chaplet({ e, c }) {
    const leaf: Ramp = [0x1f4a2c, 0x2f6e3a, 0x4a9a48, 0x7cc562, 0xb8e890];
    for (let x = -18; x <= 18; x += 4) { const y = 20.6 - (x / 18) ** 2 * 1.6; e.limb(leaf, [X + x, y], [X + x + 3, y - 3.6], 1.7, 0.5); e.limb(leaf, [X + x, y], [X + x - 2, y + 3.2], 1.6, 0.5, -0.3); } e.stamp(leaf[0], 0.8);
    [-15.4, -8, 0, 8, 15.4].forEach((x, i) => {
      const y = 19.4 - (x / 18) ** 2 * 1.6, r = i % 2 ? c.cloth : CREAM;
      for (let a = 0; a < 5; a++) e.ball(r, X + x + Math.cos(a * 1.257 - 1.57) * 2.3, y + Math.sin(a * 1.257 - 1.57) * 2.3, 1.8); e.stamp(r[0], 0.6); e.ball(GOLD, X + x, y, 1.3); e.stamp(null);
    });
  },
  wrap({ e, c }) {
    e.shape(c.cloth, 1.5, [X + 16, 20, X + 25, 24, X + 27, 34, X + 21, 30, X + 22, 38, X + 16.6, 26]); e.stamp();
    e.shape(c.cloth, (x, y) => 2.7 - (x - X) * 0.05 + Math.sin(y * 1.7 + (x - X) * 0.12) * 0.55, [X - 18.4, 16, X, 17.6, X + 18.4, 16, X + 18, 23, X, 25, X - 18, 23]); e.stamp(); e.ball(c.cloth, X + 16.8, 20, 3); e.stamp();
    e.stroke(c.trim[2], 1, X - 17, 20.4, X, 22, X + 14, 21); e.stamp(null);
  },
  pot({ e }) {
    e.limb(IRON, [X + 16, 12], [X + 34, 8], 2, 2.6); e.stamp(); e.dot(IRON[0], X + 32, 8.4, 1); e.stamp(null); shade(e, 25);
    e.shape(IRON, curved(2.5), [X - 17, 22, X - 16.6, 4, X - 14, 2, X + 14, 2, X + 16.6, 4, X + 17, 22], false); e.stamp(); band(e, IRON, 20.6, 19, 3);
    e.stroke(IRON[1], 1, X + 5, 8, X + 8, 11, X + 6.6, 14); e.stroke(IRON[4], 1.3, X - 10, 5, X - 10.4, 17); e.glaze(0.6);
  },
  greathelm({ e, metal, c }) {
    e.shape(metal, curved(2.2, 20), [X - 19, 10, X - 14, 5, X, 3.4, X + 14, 5, X + 19, 10, X + 19.4, 40, X + 12, 50, X, 55, X - 12, 50, X - 19.4, 40], false); e.stamp();
    e.shape(metal, 3.3, [X - 18, 9.6, X - 13.6, 5.6, X, 4, X + 13.6, 5.6, X + 18, 9.6, X, 12.4], false); e.stamp(metal[1], 0.6);
    e.shape(GOLD, curved(2.7, 20), [X - 19.6, 23, X, 25, X + 19.6, 23, X + 19.6, 32.6, X, 34.6, X - 19.6, 32.6], false); e.shape(GOLD, (x) => (x < X ? 3 : 2), [X - 3, 9, X + 3, 9, X + 3, 53, X - 3, 53], false); e.stamp();
    pair([5, 26.8, 16, 25.8, 16, 29.6, 5, 30.6], (p) => e.shape(IRON, 0.2, p, false)); e.stamp(GOLD[1], 0.5);
    for (const y of [38, 41.6, 45.2]) pair([7, y, 10.6, y - 0.4, 14.2, y - 0.8], (p) => { for (let i = 0; i < 6; i += 2) e.dot(IRON[0], p[i]!, p[i + 1]!, 0.9, 1.2); }); e.stamp(null);
    e.limb(c.cloth, [X - 18.6, 13], [X, 15.6], 2.2); e.limb(c.cloth, [X, 15.6], [X + 18.6, 13], 2.2, 2.2, -0.4); e.stamp(); for (const x of [-15, -9, -3, 3, 9, 15]) e.stroke(c.trim[2], 1, X + x - 1, 13, X + x + 1, 16.4); e.stamp(null);
  },
  bascinet({ e, metal, c }) {
    // The plume falls to one side.
    for (const [a, b, r, q] of [[[36, 6], [44, -1], 2.6, 4.4], [[44, -1], [56, 3], 4.6, 5], [[56, 3], [63, 14], 5, 3], [[63, 14], [64, 24], 3, 0.8]] as const) e.limb(c.cloth, a, b, r, q); e.stamp(); e.stroke(c.cloth[1], 0.9, 46, 2, 55, 6, 61, 16); e.stroke(c.cloth[4], 0.9, 46, -1, 55, 0.4); e.stamp(null);
    e.shape(metal, curved(2.1, 20), [X - 19, 40, X - 19.6, 24, X - 14, 11, X, 4, X + 14, 11, X + 19.6, 24, X + 19, 40, X + 12, 50, X, 53, X - 12, 50]); e.stamp(); e.stroke(GOLD[2], 1.4, X, 4.6, X, 20); e.stamp(GOLD[0], 0.4);
    e.shape(metal, curved(2.8, 20), [X - 20, 22, X, 19, X + 20, 22, X + 19, 36, X + 9, 47, X, 52, X - 9, 47, X - 19, 36], false); e.stamp();
    pair([3.4, 27, 16, 26, 16, 29, 3.4, 30.2], (p) => e.shape(IRON, 0.2, p, false)); e.stamp(metal[1], 0.5);
    for (const x of [5, 9, 13]) pair([x, 34.6, x - 0.8, 41.6 - x * 0.12], (p) => e.stroke(IRON[0], 1.2, ...p)); e.stroke(metal[4], 0.9, X, 21, X, 50); e.stamp(null);
    for (const s of [1, -1]) e.ball(GOLD, X + s * 19, 23, 2.8); e.stamp();
  },
};
const WOODY: Ramp = [0x33211c, 0x5c3e2c, 0x8a6242, 0xb48a5e, 0xd8b588];

/** What of a hat goes behind the face. */
export const behindHat: Paint = (s) => BEHIND[s.face.headgear]?.({ ...s, ...hatPaint(s.face, s) });
/** What goes over it. */
export const frontHat: Paint = (s) => { FRONT[s.face.headgear]?.({ ...s, ...hatPaint(s.face, s) }); s.e.stamp(null); };
