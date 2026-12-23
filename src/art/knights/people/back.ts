// src/art/knights/people/back.ts — a hired knight's head from behind, facing up and to the left, for
// the rider going away in the isometric joust. Built from the same parts as head.ts, so whoever has
// a plait or a saucepan from the front has it from the back.
//
// Origin is the middle of the skull. What streams behind them is on the right here, not the left.
import { dim } from '../body';
import type { Brush, Vec } from '../brush';
import type { Mood } from '../heads';
import { drawHeadBack } from '../iso/heads';
import { CREAM, FUR, GOLD, IRON, livery, SILVER, type Livery, type Ramp } from '../palette';
import type { Metal } from '../roster';
import { BONE, CLOSED, HAIR_TONES, HAIR_UNDER, hatPaint, METAL_TONES, SHAVEN, type Beard, type Face, type Headgear } from './face';
import { complexion, smallBandage, smallTrimmings } from './temper';

interface Paint { b: Brush; face: Face; skin: Ramp; hair: Ramp; metal: Ramp; c: Livery; m: Mood }

/** The edge of a cheek on our side, and whatever beard shows past it. */
function jaw({ b, face, skin, hair, m }: Paint): void {
  b.ball(skin, -8.5, 3.5, 4, 6); b.stamp(skin[0]);
  const swing = m.sway * 0.3, tip = ({ goatee: 0, full: 11, long: 17, forked: 16 } as Partial<Record<Beard, number>>)[face.beard];
  if (!tip) return;
  b.limb(hair, [-10, 5], [-9.5 + swing, tip], 3.8, tip > 12 ? 1.5 : 3.2); b.stamp();
  if (face.beard === 'forked') { b.limb(GOLD, [-11, 13.5], [-8, 13.5], 1); b.stamp(null); }
}

function ear({ b, skin }: Paint): void { b.ball(skin, -7, 3.5, 2.4, 3.3); b.stamp(skin[0]); b.dot(skin[1], -7, 4); b.stamp(null); }

const strands = ({ b, hair }: Paint, ...at: readonly Vec[]): void => { for (const [x, y] of at) { b.line(hair[1], x, y, x + 0.5, y + 5); b.line(hair[3], x - 1.5, y - 3, x - 1.5, y + 1); } b.stamp(null); };

/** Skull and hair. Under a hat only what hangs below the brim is drawn: the rest would poke through. */
function scalp(p: Paint, bare: boolean): void {
  const { b, face, skin, hair, m } = p, s = m.sway;
  if (SHAVEN.has(face.hair)) {
    if (face.hair === 'tonsure') {
      b.ball(hair, 1, 2.5, 12, 10.4); b.stamp();
      if (bare) { b.ball(skin, 0, -5, 9.8, 7.6, 0, 0.18); b.stamp(hair[0]); b.line(skin[4], -4, -9, 1, -10); b.stamp(null); }
      strands(p, [-4, 4], [1, 5], [6, 4]); ear(p);
      return;
    }
    b.ball(skin, 0, 0, 12, 12.2, 0, 0.12); b.stamp();
    b.line(skin[4], -5, -8, 0, -9.5); b.line(skin[1], -2, 8, 3, 9, 7, 7.5); b.stamp(null); ear(p);
    if (face.hair === 'topknot' && bare) {
      b.limb(hair, [0, -10], [5, -16 - s * 0.3], 3.6, 3.8); b.limb(hair, [5, -16 - s * 0.3], [12, -8 - s], 3.4, 2.4); b.limb(hair, [12, -8 - s], [13, 2 - s], 2.4, 0.9); b.stamp();
      b.limb(GOLD, [0.5, -14], [4, -11], 1.3); b.stamp(); b.line(hair[3], 5, -17, 10, -12 - s); b.stamp(null);
    }
    return;
  }
  const ball = (): void => { b.ball(hair, 0.8, 0, 12.2, 11.6); b.stamp(); };
  switch (face.hair) {
    case 'shaggy':
      if (bare) {
        b.poly(hair, (x, y) => (y < -8 && x < 0 ? 4 : x < -4 ? 3 : x < 6 ? 2 : 1), -12, 4, -15.5, 0, -12.5, -3, -14.5, -9, -9, -10, -8, -15.5, -2, -12.5, 2, -16.5, 5, -12.5, 11, -13.5, 11, -8, 16, -6, 13, -1, 16, 4, 12, 6, 12.5, 12, 7.5, 9.5, 4, 14, 0, 10, -4, 13.5, -6, 9, -11, 10.5); b.stamp();
      } else { ball(); b.poly(hair, 2, -11, 2, 12, 2, 14, 11, 8, 9.5, 4, 14, 0, 10, -4, 13.5, -6, 9, -11, 10.5); b.stamp(); }
      strands(p, [-5, 1], [0, 5], [5, 2], [9, 1]); return;
    case 'bob':
      ball(); b.poly(hair, (x) => (x < -4 ? 3 : x < 7 ? 2 : 1), -12, 0, 13.4, 0, 14.6, 10, 11 - s * 0.2, 12.5, -9 - s * 0.2, 12.5, -13, 10); b.stamp();
      b.line(hair[1], -8, 10.5, 0, 11, 11, 10.5); b.stamp(null); strands(p, [-6, 1], [-1, 4], [4, 1], [9, 3]); return;
    case 'long': {
      const w = -s * 0.8;
      ball(); b.poly(hair, (x) => (x < -4 ? 3 : x < 6 ? 2 : 1), -12, 0, 13.4, 0, 14 + w * 0.4, 12, 9 + w, 21, 5 + w, 19, 1 + w, 22, -4 + w, 19, -8 + w, 20, -12, 11); b.stamp();
      strands(p, [-6, 2], [-1, 6], [4, 3], [9, 6]); strands(p, [-5 + w * 0.7, 12], [2 + w * 0.7, 13], [7 + w * 0.7, 12]); return;
    }
    case 'braids':
      ball(); b.line(hair[1], 1, -11, 2, -3, 1, 8); b.line(hair[3], -7, -7, -3, -10); b.stamp(null); ear(p);
      for (const [x, k] of [[8, 0.4], [-4, 0.3]] as const) {
        for (const [y, r] of [[9, 3.5], [13.5, 3.1], [18, 2.5]] as const) { b.ball(hair, x - s * k * (y / 12), y, r); b.stamp(); }
        b.limb(GOLD, [x - 1.2 - s * k * 1.7, 21], [x + 1.2 - s * k * 1.7, 21], 1.1); b.stamp();
      }
      return;
    case 'bun':
      ball(); b.line(hair[3], -8, -4, -3, -8); b.line(hair[1], -6, 7, 0, 2, 3, -4); b.line(hair[1], 9, 5, 7, -3); b.stamp(null); ear(p);
      if (bare) { b.ball(hair, 5, -10.5, 6, 5.4); b.stamp(); b.line(hair[1], 1, -10, 5, -13, 9, -10, 6, -8); b.line(CREAM[3], -2, -14, 12, -7); b.stamp(null); }
      return;
    case 'curls':
      ball();
      for (const [x, y, r] of [[-3, -11, 4.6], [4, -11.5, 4.4], [10, -7, 4.4], [-9, -7, 4.4], [-11, 0, 4], [13, 0, 4], [0, -4, 4.6], [6, -2, 4.4], [-5, 2, 4.4], [-9, 7, 3.8], [12, 7, 3.8], [1, 5, 4.6], [7, 8, 4.2], [-3, 10, 4]] as const) {
        if (bare || y > -3) { b.ball(hair, x, y, r); b.stamp(hair[0]); }
      }
      return;
    default: // A crop: short at the neck, with the ear clear.
      b.ball(skin, 1, 3.5, 10.6, 9.4); b.stamp(); b.ball(hair, 0.8, -1.5, 12, 10.6); b.stamp(hair[0]);
      if (bare) { b.poly(hair, 3, -6, -10, -9, -14, -3, -12.5, 0, -14.5, 3, -11); b.stamp(hair[0]); }
      strands(p, [-3, -1], [2, 1], [7, -1]); ear(p);
  }
}

/** A bowl over the crown, down to the nape. */
function dome({ b, metal }: Paint, top = -14.5): void {
  b.poly(metal, (x, y) => (y < top + 5 && x < 2 ? 4 : x < -5 ? 3 : x < 5 ? 2 : 1), -13, -1, -12.8, -7, -8, top + 2, -1, top, 7, top + 1.5, 12.4, -8, 13, -1); b.stamp();
}
function band({ b }: Paint, r: Ramp, y = -2, h = 2.6): void {
  b.poly(r, (x) => (x < -2 ? 3 : x < 7 ? 2 : 1), -13.6, y - h / 2, 13.4, y - h / 2, 13.4, y + h / 2, -13.6, y + h / 2); b.stamp();
}
/** A plate over the back of the neck. */
function neckGuard({ b, metal }: Paint, foot: number): void {
  b.poly(metal, (x) => (x < -5 ? 3 : x < 5 ? 2 : 1), -12.5, -2, 12.5, -2, 14, foot - 1, 2, foot + 1.5, -11, foot - 1); b.stamp();
  b.line(metal[1], -10, foot - 3, 2, foot - 1, 12, foot - 3); b.stamp(null);
}

const HATS: Partial<Record<Headgear, (p: Paint) => void>> = {
  hood({ b, c, m }) {
    b.ball(c.cloth, 1, -1, 13.2, 13.6); b.limb(c.cloth, [6, -4], [15, 5 - m.sway], 6.4, 1.8); b.stamp();
    b.line(c.cloth[1], 2, -12, 7, -4, 9, 6); b.line(c.cloth[3], -7, -9, -9, 0, -7, 8); b.line(c.trim[2], -11, -6, -12, 0, -10, 8); b.stamp(null);
  },
  cap({ b, c, m }) {
    b.limb(CREAM, [6, -9], [14, -18 - m.sway], 1.2, 2.4); b.stamp(); b.line(CREAM[1], 6, -9, 14, -18 - m.sway); b.stamp(null);
    b.ball(c.cloth, 1, -7.5, 12, 7, 8); b.limb(c.cloth, [-12.5, -5], [12, -3], 2.4, 2.2); b.stamp();
    b.line(c.trim[2], -12, -4, 0, -2.5, 12, -2); b.line(c.cloth[1], -9, -8, 2, -7, 11, -6); b.stamp(null);
  },
  coif({ b, metal, c }) {
    b.ball(metal, 0, 0, 12.8, 13); b.poly(metal, (x) => (x < -4 ? 3 : x < 6 ? 2 : 1), -12, 3, 12.6, 3, 15, 13, 2, 16, -13, 13);
    for (let y = -11; y < 15; y += 2) for (let x = -12; x < 13; x += 2) if (y > 3 || x * x + y * y < 135) b.dot(metal[1], x + (y % 4 ? 1 : 0), y);
    b.stamp();
    b.line(c.trim[2], -11, -6, -4, -8, 5, -7.5, 12, -5); b.stamp(null); b.limb(c.trim, [6, -7], [9, -1], 1.3, 0.9); b.stamp();
  },
  kettle({ b, metal, c }) {
    b.ball(metal, 0, -7.5, 9.8, 7.6); b.stamp(); b.line(metal[1], -1, -14.5, -1, -6); b.stamp(null);
    b.ball(metal, 0, -3.6, 16.6, 3.8, -3, 0.1); b.stamp(); b.line(c.trim[2], -9, -6.6, 0, -5.4, 9, -6.4); b.stamp(null);
  },
  nasal(p) {
    const { b, metal, c } = p;
    b.poly(metal, (x, y) => (y < -10 && x < 0 ? 4 : x < -5 ? 3 : x < 4 ? 2 : 1), -13, -1, -12, -8, -7, -14.5, -1, -19, 5, -15, 11, -9, 13, -1); b.stamp();
    b.line(metal[1], -1, -18, 1, -3); b.stamp(null); band(p, c.trim); for (const x of [-9, -3, 3, 9]) b.dot(c.trim[4], x, -2); b.stamp(null);
  },
  sallet({ b, metal, c }) {
    // The visor pushed up shows over the far side; the long tail comes down over the neck.
    b.poly(metal, 2, -15.5, -8, -14, -15, -5, -16.5, 2, -14, -4, -7); b.stamp();
    b.poly(metal, (x, y) => (y < -9 && x < 2 ? 4 : x < -5 ? 3 : x < 5 ? 2 : 1), -13, 0, -12.6, -8, -7, -13.5, 1, -14.5, 9, -11.5, 13, -4, 17, 7, 9, 9, -4, 6); b.stamp();
    b.line(metal[1], 1, -14, 5, -5, 8, 6); b.line(c.trim[2], -11, 0.5, -4, 4, 8, 6.8, 15, 5.4); b.stamp(null); b.ball(GOLD, -10.5, -5, 2.2); b.stamp();
  },
  crested(p) {
    const { b, c, m } = p, s = -m.sway;
    neckGuard(p, 9); dome(p); band(p, GOLD, -2, 2.2);
    b.poly(c.cloth, (x, y) => ((Math.floor(y / 2) & 1) ? 1 : x < 3 ? 3 : 2), -7, -13, -7, -19.5, 0, -23, 8, -21 + s * 0.3, 14, -14 + s * 0.6, 15, -3 + s, 10, 2 + s, 7, -7, 1, -13); b.stamp();
  },
  horned(p) {
    const { b, c, metal } = p, far = dim(BONE);
    b.limb(far, [9, -5], [16, -8], 3.4, 2.8); b.limb(far, [16, -8], [18, -17], 2.8, 0.9); b.stamp();
    dome(p); b.line(metal[1], 0, -14, 1, -4); b.stamp(null); band(p, c.trim); for (const x of [-10, -4, 2, 8]) b.dot(metal[4], x, -2); b.stamp(null);
    b.limb(BONE, [-9, -5], [-15, -8], 3.4, 2.8); b.limb(BONE, [-15, -8], [-16.5, -16.5], 2.8, 0.9); b.stamp();
  },
  antlers({ b, c }) {
    const beam = (k: number, r: Ramp): void => { for (const [from, to, w] of [[[7, -9], [12, -16], 2], [[12, -16], [9, -24], 1.6], [[12, -16], [18, -19], 1.5]] as const) b.limb(r, [from[0] * k, from[1]], [to[0] * k, to[1]], w, w * 0.7); b.stamp(); };
    beam(1, dim(FUR));
    b.ball(FUR, 0, -7, 12.8, 7); b.limb(FUR, [-12.5, -3], [12.5, -2], 3, 2.8); b.stamp();
    for (const x of [-10, -5, 0, 5, 10]) b.line(FUR[1], x, -4, x + 1, -1); b.line(c.trim[2], -10, -7, 0, -5.5, 10, -6); b.stamp(null);
    beam(-0.9, FUR);
  },
  winglet(p) {
    const { b, m, c } = p, wing = (x: number, k: number, r: Ramp): void => {
      b.limb(r, [x, -4], [x + 5 * k, -18 + m.sway * 0.4], 3, 1.3); b.limb(r, [x, -3], [x + 9.5 * k, -13], 2.8, 1.2); b.limb(r, [x, -2], [x + 10.5 * k, -7], 2.4, 1); b.stamp();
    };
    wing(8, 0.9, dim(SILVER)); neckGuard(p, 8); dome(p); band(p, GOLD, -2, 2.4); b.dot(c.cloth[2], 1, -2); b.dot(c.cloth[3], 0, -2); b.stamp(null);
    wing(-7, -0.7, SILVER); b.ball(GOLD, -7.5, -2.5, 2.2); b.stamp();
  },
  circlet({ b }) {
    b.limb(GOLD, [-12, -5], [0, -3], 1.4); b.limb(GOLD, [0, -3], [12.6, -4.4], 1.4); b.stamp();
    b.line(GOLD[4], -9, -5, -3, -4); b.stamp(null); b.ball(GOLD, 2, -3, 1.9); b.stamp();
  },
  chaplet({ b, c }) {
    const leaf: Ramp = [0x1f4a2c, 0x2f6e3a, 0x4a9a48, 0x7cc562, 0xb8e890];
    b.limb(leaf, [-12, -5.5], [0, -4], 2); b.limb(leaf, [0, -4], [12.5, -5], 2); b.stamp();
    for (const [x, y, r] of [[-10, -6, c.cloth], [-3.5, -5, CREAM], [3.5, -4.6, c.cloth], [10, -6, CREAM]] as const) { b.ball(r, x, y, 2.4); b.stamp(r[0]); b.dot(GOLD[3], x, y); b.stamp(null); }
  },
  wrap({ b, c, m }) {
    b.limb(c.cloth, [-12, -5], [0, -3.4], 2.2); b.limb(c.cloth, [0, -3.4], [12.6, -4.6], 2.2); b.stamp(); b.line(c.trim[2], -12, -5, 0, -3, 12, -4); b.stamp(null);
    // Tied at the back, where the knot is ours to see.
    b.limb(c.cloth, [3, -3], [1, 8 - m.sway * 0.4], 2, 1.6); b.limb(c.cloth, [4, -3], [10, 7 - m.sway], 2, 1.5); b.stamp(); b.ball(c.cloth, 3.5, -3.4, 2.9); b.stamp();
  },
  pot({ b }) {
    b.poly(IRON, (x) => (x < -8 ? 3 : x < -3 ? 4 : x < 4 ? 3 : x < 9 ? 2 : 1), -13, -3, -12, -15, -9, -17, 8, -17, 11, -15, 12.6, -3); b.stamp();
    b.poly(IRON, 3, -14, -4.2, 13.6, -4.2, 13.6, -1.4, -14, -1.4); b.stamp(); b.line(IRON[4], -9, -14, -9.5, -6); b.stamp(null);
    // The handle sticks out at us.
    b.limb(IRON, [6, -10], [17, -5], 1.8, 2.3); b.stamp(); b.dot(IRON[0], 16, -5); b.stamp(null);
  },
};

/** Draw the back of a hired knight's head, its middle at (0, 0) of the current frame. */
export function drawFaceBack(b: Brush, face: Face, metal: Metal, c: Livery, m: Mood): void {
  if (CLOSED.has(face.headgear)) { drawHeadBack(b, face.headgear === 'greathelm' ? 'greatHelm' : 'bascinet', face.hatHouse ? livery(face.hatHouse) : c, m); smallTrimmings(b, face, c, m, true); return; }
  const p: Paint = { b, face, skin: complexion(face), hair: HAIR_TONES[face.hairColour], metal: METAL_TONES[metal], c, m }, shows = HAIR_UNDER[face.headgear];
  jaw(p);
  if (shows !== 'none') scalp(p, shows === 'all');
  // An eye patch has to be tied on somehow.
  if (face.mark === 'patch' && shows !== 'none') { b.line(0x2a1c2c, -11, 0, 0, -1, 12, -5); b.line(0x2a1c2c, -11, 1, 0, 0, 12, -4); b.stamp(null); }
  smallBandage(b, face, 'brow', true);
  HATS[face.headgear]?.({ ...p, ...hatPaint(face, p) });
  smallTrimmings(b, face, c, m, true);
  b.stamp(null);
}
