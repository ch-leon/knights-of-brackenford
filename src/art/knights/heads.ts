// src/art/knights/heads.ts — eight heads, one per knight. At this size the head is the person:
// each has its own outline, so they can be told apart as solid black shapes.
//
// Origin is the middle of the skull, facing right in three-quarter view.
import type { Brush, ToneAt } from './brush';
import { faceGrid } from './facePixels';
import { portraitHead } from './portraitHead';
import { CREAM, GOLD, IRON, SILVER, STEEL, type Livery, type Ramp } from './palette';
import type { Head } from './roster';

export interface Mood { blink: boolean; shout: boolean; sway: number; reaction?: 'victory' | 'defeat' }
type DrawHead = (b: Brush, c: Livery, m: Mood) => void;

export const BROWN: Ramp = [0x2f1a1a, 0x55301f, 0x7d4a29, 0xa9693a, 0xd29a5e];
export const WHITE_HAIR: Ramp = [0x6d6a80, 0xa9a8ba, 0xd7d6e0, 0xf3f2f6, 0xffffff];
export const GREY_HAIR: Ramp = [0x4a4658, 0x75718a, 0xa09cb0, 0xc6c3d0, 0xe8e6ee];
export const BONE: Ramp = [0x6b5648, 0xa8917a, 0xdccbaa, 0xf4e8cd, 0xffffff];

/** Pip's cream feather, seen from either side. */
export function capFeather(b: Brush, sway: number, side: number): void {
  b.limb(CREAM, [6 * side, -10], [12 * side, -17 + sway], 1, 2.5);
  b.limb(CREAM, [12 * side, -17 + sway], [17 * side, -20 + sway], 2.5, 0.8);
  b.stamp();
  b.line(CREAM[1], 7 * side, -11, 12 * side, -16 + sway, 15 * side, -18 + sway);
  b.stamp(null);
}

/** A crest of feathers streaming back from a point on the crown. */
function plume(b: Brush, ramp: Ramp, x: number, y: number, sway: number, size = 1): void {
  const s = sway * 1.6;
  b.limb(ramp, [x, y], [x - 3 * size, y - 7 * size], 2.2, 3 * size);
  b.limb(ramp, [x - 3 * size, y - 7 * size], [x - 10 * size, y - 8 * size + s * 0.4], 3.2 * size, 3 * size);
  b.limb(ramp, [x - 10 * size, y - 8 * size + s * 0.4], [x - 15 * size, y - 3 * size + s], 3 * size, 1.4);
  b.stamp();
  b.line(ramp[1], x - 2, y - 4 * size, x - 6 * size, y - 7 * size, x - 12 * size, y - 5 * size + s * 0.7);
  b.line(ramp[4], x - 5 * size, y - 10 * size, x - 9 * size, y - 10 * size + s * 0.3);
  b.stamp(null);
}

const barrel: ToneAt = (x) => (x < -10 ? 1 : x < -7 ? 2 : x < -2 ? 3 : x < 7 ? 2 : x < 10 ? 1 : 0);

// What sits on a head and can come off it.
function softCap(b: Brush, c: Livery, m: Mood): void {
  capFeather(b, m.sway, 1);
  b.ball(c.cloth, -2, -10, 12.4, 6.2, -15);
  b.limb(c.cloth, [-12, -5], [12, -9], 2.4, 2);
  b.stamp();
  b.line(c.trim[2], -11, -4, 0, -6, 12, -8); b.line(c.cloth[1], -11, -7, 0, -8, 12, -10);
  b.stamp(null);
}
const FAR_BONE: Ramp = [BONE[0], BONE[0], BONE[1], BONE[2], BONE[3]];
function horn(b: Brush, x: number, s: number, r: Ramp): void {
  b.limb(r, [x, -5], [x + 7 * s, -8], 3.4, 2.8); b.limb(r, [x + 7 * s, -8], [x + 9 * s, -17], 2.8, 0.9);
  b.stamp();
}
function ironDome(b: Brush, c: Livery): void {
  b.poly(IRON, (x, y) => (y < -9 && x < 2 ? 4 : x < -5 ? 3 : x < 6 ? 2 : 1), -12.5, -3, -11.5, -8, -6, -13, 2, -14.5, 9, -12, 13, -7, 13.5, -3);
  b.stamp();
  b.poly(IRON, 3, 5, -3, 7.4, -3, 7, 4, 5.5, 4); b.stamp();
  b.poly(c.trim, (x) => (x < 0 ? 3 : x < 8 ? 2 : 1), -13, -5.4, 13.5, -5.4, 13.5, -2.8, -13, -2.8);
  for (const x of [-10, -5, 1, 10]) b.dot(c.trim[4], x, -4);
  b.line(IRON[4], 1, -13, 1, -6);
  b.stamp(null);
}
function crown(b: Brush, c: Livery): void {
  b.poly(GOLD, (x, y) => (y > -5 ? (x < -2 ? 3 : 1) : x < -5 ? 4 : x < 7 ? 3 : 2),
    -13, -3, -14, -14, -9, -9, -5.5, -17, -1.5, -10, 3, -19, 7, -10, 11, -16, 12, -9, 15, -13, 13.5, -3);
  b.stamp();
  b.line(GOLD[1], -12, -6, 13, -6); b.line(GOLD[4], -12, -4, -4, -4);
  for (const [x, y] of [[-6, -5], [10, -5]]) { b.dot(c.cloth[2], x, y); b.dot(c.cloth[3], x, y - 1); }
  faceGrid(b, ['.r.', 'rRr', '.d.'], { r: c.cloth[2], R: c.cloth[4], d: c.cloth[0] }, 3, -8);
  b.stamp(null);
}

// Detached helmets only. The portraits supply the head when worn.
const HELMETS = {
  // Torra: a full helm with a crossed eye slit and a big house plume.
  bascinet(b, c, m) {
    plume(b, c.cloth, -3, -11, m.sway * 1.4, 1.35);
    b.ball(STEEL, 0, 0, 12.6, 13);
    b.poly(STEEL, 2, -7, 7, 9, 8, 7, 13, -5, 12.5);
    b.stamp();
    // The hinged visor, proud of the dome.
    b.poly(STEEL, (x, y) => (y < -2.5 ? 3 : x > 10 ? 1 : 2), 0, -5, 11, -5, 14, 1, 11, 9, 4, 12, 0, 8);
    b.stamp();
    b.poly(IRON, 0, 1, -2, 13, -2, 13, 1, 1, 1);
    b.poly(IRON, 0, 6, 1, 8, 1, 8, 9, 6, 9);
    for (const [x, y] of [[3, 4], [3, 6], [11, 4], [11, 6]]) b.dot(IRON[0], x, y);
    b.line(GOLD[1], 0, -3, 12, -3);
    b.line(GOLD[3], 0, -4, 11, -4);
    b.line(GOLD[2], 5, -5, 5, 9); b.line(GOLD[3], 8, -5, 8, 9);
    b.line(STEEL[4], 1, -5, 5, -5);
    b.line(GOLD[2], -1, -5, -1, 8); b.line(GOLD[3], -10, -7, -4, -11.5, 3, -12);
    b.dot(GOLD[4], -1, -4);
    b.stamp(null);
  },

  // Iri: silver helm, tall white wings, eyes lit from inside.
  winged(b, c, m) {
    const wing = (x: number, k: number, far: boolean): void => {
      const r = far ? ([SILVER[0], SILVER[1], SILVER[1], SILVER[2], SILVER[3]] as Ramp) : SILVER;
      b.limb(r, [x, -3], [x - 4 * k, -21 - m.sway * 0.4], 3.2, 1.4);
      b.limb(r, [x - 1, -2], [x - 8 * k, -17], 3, 1.3);
      b.limb(r, [x - 1, 0], [x - 10 * k, -11 + m.sway * 0.4], 2.8, 1.2);
      b.stamp();
      if (!far) { b.line(SILVER[1], x - 3, -6, x - 6 * k, -15); b.line(SILVER[1], x - 4, -4, x - 8 * k, -11); b.stamp(null); }
    };
    wing(9, 0.35, true);
    b.ball(SILVER, 0, 0, 12.2, 12.8);
    b.poly(SILVER, 2, -6, 7, 9, 8, 6, 13, -4, 12);
    b.stamp();
    // Face opening, with the glow the sheet gives the Paladin.
    b.poly(IRON, 0, 0, -3, 6, -2, 13, -3, 12, 4, 9, 10, 4, 10, 1, 5);
    b.stamp(SILVER[0]);
    b.poly(SILVER, (x) => (x < 6 ? 4 : 2), 4.5, -6, 8, -6, 7.6, 5, 5.4, 5);
    b.stamp();
    b.poly(c.trim, 3, -1, -11, 5, -13, 11, -9, 10, -6, 5, -8.5, 0, -7);
    b.dot(c.cloth[2], 5, -10); b.dot(c.cloth[3], 5, -11); b.dot(c.cloth[1], 6, -10);
    b.stamp(null);
    wing(-7, 1, false);
    b.ball(c.trim, -6, -1, 2.8); b.stamp();
  },

  // Hesper: the flat-topped great helm and its gold cross.
  greatHelm(b, c, m) {
    b.poly(STEEL, barrel, -12, -9, -9, -12.5, 9, -12.5, 12.5, -9, 13, 5, 10, 12, -8, 12, -12.5, 6);
    b.stamp();
    b.poly(STEEL, 3, -10.5, -9.5, -8, -12, 8, -12, 11, -9.5, 4, -7.8, -4, -7.8);
    b.line(STEEL[4], -7, -11.5, 5, -11.5);
    b.stamp(null);
    // Cross: the crossbar carries the eye slit.
    b.poly(GOLD, (x, y) => (y < -2 || x < 5 ? 3 : 2), 4, -8, 8, -8, 8, 11, 4, 11);
    b.poly(GOLD, (_x, y) => (y < -2 ? 3 : 2), -5, -3.5, 13, -3.5, 13, 2.5, -5, 2.5);
    b.poly(IRON, 0, -3, -1.6, 4, -1.6, 4, 0.6, -3, 0.6); b.poly(IRON, 0, 8, -1.6, 13, -1.6, 13, 0.6, 8, 0.6);
    for (const [x, y] of [[-4, 5], [-1, 5], [2, 5], [-4, 8], [-1, 8], [2, 8], [10, 5], [10, 8]]) b.dot(IRON[0], x, y);
    b.line(GOLD[1], 8, 3, 8, 11);
    b.stamp(null);
    // A twist of house cloth round the crown, tails loose behind.
    b.limb(c.cloth, [-12, -8], [-17, -3 + m.sway], 1.8, 1.4); b.limb(c.cloth, [-12, -7], [-16, 2 + m.sway], 1.6, 1.2);
    b.stamp();
    b.limb(c.cloth, [-11.5, -8.6], [4, -7], 1.7); b.limb(c.cloth, [4, -7], [12, -8.6], 1.7);
    b.stamp();
    for (const x of [-9, -5, -1, 3, 7]) b.line(c.trim[2], x, -9, x + 2, -7);
    b.stamp(null);
  },

} satisfies Record<'bascinet' | 'winged' | 'greatHelm', DrawHead>;

export function drawHead(b: Brush, head: Head, _colours: Livery, mood: Mood): void {
  portraitHead(b, head, mood);
}

/** The hat on its own, with nobody in it. A hood and a shaved head have nothing to lose. */
const LOOSE: Partial<Record<Head, DrawHead>> = {
  bascinet: HELMETS.bascinet, greatHelm: HELMETS.greatHelm, cap: softCap, crowned: crown,
  winged: HELMETS.winged,
  horned(b, c) { horn(b, 9, 0.75, FAR_BONE); ironDome(b, c); horn(b, -9, -1, BONE); },
};
export const losesHat = (head: Head): boolean => head in LOOSE;
/** Draw that hat, where the head would be. */
export function drawHat(b: Brush, head: Head, colours: Livery, mood: Mood): void { LOOSE[head]?.(b, colours, mood); }
