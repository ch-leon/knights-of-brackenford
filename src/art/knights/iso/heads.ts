// src/art/knights/iso/heads.ts — the eight heads from behind, facing up and to the left. No faces to
// go by, so each keeps the thing that makes its outline: plume, horns, wings, crown, bald spot.
//
// Origin is the middle of the skull, as in ../heads.ts.
import type { Brush, ToneAt } from '../brush';
import { BONE, BROWN, FLAME, GREY_HAIR, WHITE_HAIR, type Mood } from '../heads';
import { CREAM, GOLD, IRON, SILVER, SKIN, STEEL, TAN, type Livery, type Ramp } from '../palette';
import type { Head } from '../roster';

type DrawHead = (b: Brush, c: Livery, m: Mood) => void;

/** An ear and the edge of a cheek, on our side of a head turned away. */
function cheek(b: Brush, skin: Ramp): void {
  b.ball(skin, -9, 3.5, 4, 6); b.stamp(skin[0]);
  b.ball(skin, -4, 4, 2.4, 3); b.stamp(skin[0]);
}
const barrel: ToneAt = (x) => (x < -9 ? 2 : x < -2 ? 3 : x < 5 ? 2 : x < 9 ? 1 : 0);

const BACKS: Readonly<Record<Head, DrawHead>> = {
  bascinet(b, c, m) {
    b.ball(STEEL, 0, 0, 12.6, 13); b.stamp();
    // The visor's edge, just showing past the dome.
    b.poly(STEEL, 1, -12, -4, -14, 1, -12, 8, -9, 9, -9, -4); b.stamp();
    b.line(GOLD[2], -9, 8, 0, 10.5, 9, 8); b.line(STEEL[1], 2, -11, 5, -3, 5, 8); b.dot(GOLD[4], -9, -1); b.stamp(null);
    const s = -m.sway * 2.2, p = c.cloth;
    b.limb(p, [2, -11], [6, -21], 2.4, 3.4); b.limb(p, [6, -21], [15, -20 + s * 0.4], 3.6, 3.4); b.limb(p, [15, -20 + s * 0.4], [20, -16 + s * 0.65], 3.4, 1.5); b.stamp();
    b.line(p[1], 3, -14, 9, -19, 18, -17 + s * 0.5); b.line(p[4], 7, -23, 14, -23 + s * 0.3); b.stamp(null);
  },
  hood(b, c, m) {
    cheek(b, TAN);
    b.ball(c.cloth, 1, -1, 13, 13.6); b.limb(c.cloth, [6, -4], [15, 4 - m.sway], 6.4, 1.8); b.stamp();
    b.line(c.cloth[1], 2, -12, 7, -4, 9, 6); b.line(c.cloth[3], -7, -9, -9, 0, -7, 8); b.stamp(null);
    b.limb(CREAM, [-3, -10], [4, -21 - m.sway], 1.4, 2.6); b.limb(CREAM, [4, -21 - m.sway], [7, -24 - m.sway], 2, 0.8); b.stamp();
    b.line(CREAM[1], -2, -11, 5, -22 - m.sway); b.stamp(null);
  },
  cap(b, c, m) {
    cheek(b, SKIN);
    b.ball(BROWN, 1.5, 2, 11.8, 11); b.stamp();
    for (const [x, y] of [[-4, 8], [1, 9], [6, 8]] as const) b.line(BROWN[3], x, y - 5, x, y); b.stamp(null);
    b.limb(FLAME, [6, -9], [14, -17 - m.sway], 1.4, 2.2); b.stamp();
    b.ball(c.cloth, 1, -7.5, 12, 7, 8); b.limb(c.cloth, [-12, -5], [12, -3], 2.4, 2.4); b.stamp();
    b.line(c.trim[2], -12, -4, 0, -2.5, 12, -2); b.line(c.cloth[1], -9, -8, 2, -7, 11, -6); b.stamp(null);
  },
  winged(b, c, m) {
    const wing = (x: number, k: number, far: boolean): void => {
      const r = far ? ([SILVER[0], SILVER[1], SILVER[1], SILVER[2], SILVER[3]] as Ramp) : SILVER;
      b.limb(r, [x, -3], [x + 3 * k, -21 + m.sway * 0.4], 3.2, 1.4); b.limb(r, [x + 1, -2], [x + 8 * k, -17], 3, 1.3); b.limb(r, [x + 1, 0], [x + 10 * k, -11 - m.sway * 0.4], 2.8, 1.2); b.stamp();
      if (!far) { b.line(SILVER[1], x + 2, -6, x + 5 * k, -15); b.line(SILVER[1], x + 4, -4, x + 8 * k, -11); b.stamp(null); }
    };
    wing(8, 0.9, true);
    b.ball(SILVER, 0, 0, 12.2, 12.8); b.stamp();
    b.poly(c.trim, 3, -3, -13, 0, -13, 5, 9, 2, 11, -1, 4); b.dot(c.cloth[2], 0, -4); b.dot(c.cloth[3], 0, -5); b.stamp(null);
    b.line(SILVER[1], -9, 8, 0, 10.5, 9, 8); b.stamp(null);
    wing(-7, 0.5, false);
    b.ball(c.trim, -7, -1, 2.8); b.stamp();
  },
  greatHelm(b, c, m) {
    b.poly(STEEL, barrel, -12.5, -9, -9, -12.5, 9, -12.5, 12, -9, 12.5, 6, 8, 12, -10, 12, -13, 5); b.stamp();
    b.poly(STEEL, 3, -11, -9.5, -8, -12, 8, -12, 10.5, -9.5, 4, -7.8, -4, -7.8); b.line(STEEL[4], -5, -11.5, 7, -11.5); b.stamp(null);
    b.line(STEEL[1], 3, -7, 3, 11); for (const y of [-3, 1, 5, 9]) { b.dot(IRON[0], 1, y); b.dot(IRON[0], 5, y); } b.stamp(null);
    b.poly(GOLD, 2, -13, -3, -10, -3, -10, 2, -13, 2); b.stamp(null);
    b.limb(c.cloth, [-12, -8.6], [-3, -6.8], 1.7); b.limb(c.cloth, [-3, -6.8], [11.5, -8.6], 1.7); b.stamp();
    for (const x of [-9, -5, -1, 3, 7]) b.line(c.trim[2], x, -9, x + 2, -7); b.stamp(null);
    b.limb(c.cloth, [6, -7], [13, -1 - m.sway], 2.2, 1.6); b.limb(c.cloth, [5, -6], [10, 4 - m.sway], 2, 1.4); b.stamp();
  },
  horned(b, c, m) {
    const horn = (x: number, s: number, r: Ramp): void => { b.limb(r, [x, -5], [x + 7 * s, -8], 3.4, 2.8); b.limb(r, [x + 7 * s, -8], [x + 9 * s, -17], 2.8, 0.9); b.stamp(); };
    horn(9, 1, [BONE[0], BONE[1], BONE[1], BONE[2], BONE[3]]);
    // Beard past the jaw on our side; the mane of hair takes up the rest.
    b.limb(BROWN, [-9, 5], [-9, 13 + m.sway * 0.3], 4.4, 2); b.stamp();
    b.ball(BROWN, 1, 5, 12.4, 10); b.limb(BROWN, [-3, 9], [-2, 16 - m.sway * 0.3], 4.6, 1.8); b.limb(BROWN, [5, 9], [7, 15 - m.sway * 0.4], 4.6, 1.8); b.stamp();
    for (const [x, y] of [[-5, 6], [-1, 9], [4, 7], [8, 5]] as const) { b.line(BROWN[1], x, y, x + 0.5, y + 5); b.line(BROWN[3], x - 1, y - 2, x - 1, y + 2); } b.stamp(null);
    b.poly(IRON, (x, y) => (y < -9 && x < 2 ? 4 : x < -4 ? 3 : x < 6 ? 2 : 1), -13, -2, -12, -8, -7, -13, 1, -14.5, 8, -12.5, 12, -8, 13, -2); b.stamp();
    b.poly(c.trim, (x) => (x < 0 ? 3 : x < 8 ? 2 : 1), -13.5, -4.4, 13.3, -4.4, 13.3, -1.8, -13.5, -1.8); for (const x of [-10, -4, 2, 8]) b.dot(c.trim[4], x, -3); b.line(IRON[1], 1, -13, 2, -5); b.stamp(null);
    horn(-9, -0.85, BONE);
  },
  tonsure(b, c, m) {
    cheek(b, SKIN);
    b.ball(GREY_HAIR, 1, 2.5, 12, 10.4); b.stamp();
    b.ball(SKIN, 0, -5, 9.8, 7.6, 0, 0.18); b.stamp(GREY_HAIR[0]);
    b.line(SKIN[4], -4, -9, 1, -10); b.stamp(null);
    for (const [x, y] of [[-6, 4], [-1, 5], [4, 5], [8, 3]] as const) b.line(GREY_HAIR[1], x, y, x + 0.5, y + 5); b.stamp(null);
    b.limb(c.cloth, [-10, 11], [10, 11], 3.4); b.limb(c.cloth, [2, 12], [6, 17 - m.sway * 0.5], 4.6, 1.8); b.stamp(); b.line(c.trim[2], -9, 9.5, 0, 10.5, 9, 9.5); b.stamp(null);
  },
  crowned(b, c, _m) {
    b.limb(WHITE_HAIR, [-9, 6], [-9, 12], 3, 1.8); b.stamp(WHITE_HAIR[0]);
    b.ball(STEEL, 0, 1, 12.6, 12.6); for (let y = -4; y < 12; y += 3) for (let x = -9; x < 10; x += 3) b.dot(STEEL[1], x + (y % 2 ? 1 : 0), y); b.stamp();
    b.poly(GOLD, (x, y) => (y > -5 ? (x < -4 ? 3 : 1) : x < -5 ? 4 : x < 5 ? 3 : 2),
      -13.5, -3, -15, -13, -11, -9, -8, -17, -4, -10, 0, -18, 4, -10, 8, -16, 10, -9, 14, -14, 13.5, -3); b.stamp();
    b.line(GOLD[1], -13, -6, 12, -6); b.line(GOLD[4], -12, -4, -4, -4); for (const x of [-9, -1, 7]) { b.dot(c.cloth[2], x, -5); b.dot(c.cloth[3], x, -6); } b.stamp(null);
  },
};

/** Draw the back of a head, its middle at (0, 0) of the current frame. */
export function drawHeadBack(b: Brush, head: Head, colours: Livery, mood: Mood): void {
  BACKS[head](b, colours, mood);
}
