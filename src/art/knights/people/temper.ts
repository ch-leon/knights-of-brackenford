// src/art/knights/people/temper.ts — what a history with your house does to a rival's head: a bandage
// and a dent, a smirk, a cold sweat, or steam. The eyes, brows and mouth are drawn with everyone
// else's in head.ts and portrait.ts; this is everything that is added around them.
//
// A closed helm hides the face, so there the eyes show in the slit and the rest goes on the outside.
import { mix } from '../../pixel';
import type { Brush } from '../brush';
import type { Mood } from '../heads';
import { CREAM, GOLD, IRON, type Livery, type Ramp } from '../palette';
import type { Easel } from './easel';
import { CLOSED, SKIN_TONES, type Face, type Headgear, type Temper } from './face';

const X = 36;
export const BRUISE = 0x6b3a7a, SWEAT = 0x8fd6f5;
const STEAM: Ramp = [0x9aa3b5, 0xc3cad8, 0xe4e8f0, 0xf6f8fc, 0xffffff];
const DROP: Ramp = [0x2f6f9c, 0x4fa3d0, SWEAT, 0xc4ecfc, 0xffffff];
const DARK = 0x23161f;

/** Where the bandage goes: on the brow, or round the outside of a hat they would not take off. Metal gets a dent instead. */
const BANDAGE: Partial<Record<Headgear, 'brow' | 'over'>> = {
  none: 'brow', circlet: 'brow', chaplet: 'brow', wrap: 'brow', hood: 'brow', coif: 'brow', cap: 'over', antlers: 'over', greathelm: 'over', bascinet: 'over',
};
/** The middle of the dent, in a sprite and in a portrait. */
const DENTS: Partial<Record<Headgear, readonly [small: readonly [number, number], large: readonly [number, number]]>> = {
  kettle: [[-3, -10], [-6, 9]], nasal: [[-4, -10], [-7.5, 12]], sallet: [[-7, -8], [-13, 11]], crested: [[-6, -7], [-11, 14]], horned: [[-4, -9], [-8, 12]], winglet: [[2, -9], [-9, 12]],
  pot: [[-4, -11], [-6, 11]], greathelm: [[-7, 7], [-12, 43]], bascinet: [[-6, 7], [-12, 43]],
};

/** Their skin: anyone furious has gone red with it. */
export function complexion(face: Face): Ramp {
  const skin = SKIN_TONES[face.skin];
  return face.temper === 'furious' ? [mix(skin[0], 0x7a1020, 0.3), mix(skin[1], 0xb8202a, 0.34), mix(skin[2], 0xd8382e, 0.32), mix(skin[3], 0xee6048, 0.3), mix(skin[4], 0xffa890, 0.3)] : skin;
}

// ── At sprite size ─────────────────────────────────────────────────────────

/** Bandage on the brow: after the hair, before any hat. */
export function smallBandage(b: Brush, face: Face, where: 'brow' | 'over', behind = false): void {
  const { headgear } = face, brow = BANDAGE[headgear] === 'brow';
  // From behind, a hood would cover it completely, so there it is tied round the outside.
  const at = behind && (headgear === 'hood' || headgear === 'coif' || headgear === 'wrap') ? 'over' : BANDAGE[headgear];
  if (face.temper !== 'bruised' || at !== where) return;
  if (behind) { knot(b, brow ? 0 : -4); return; }
  const y = where === 'brow' ? 0 : face.headgear === 'greathelm' ? -2 : -4;
  b.limb(CREAM, [-11.5, y - 1], [0, y - 5], 1.9); b.limb(CREAM, [0, y - 5], [11.5, y - 7], 1.9); b.stamp();
  b.line(CREAM[1], -7, y - 4, -5, y - 1); b.line(CREAM[1], 2, y - 7, 4, y - 4);
  if (where === 'brow') { b.dot(0xc23a3a, -2, y - 5); b.dot(0xc23a3a, -1, y - 5); }
  b.stamp(null);
}

/** The same bandage from behind, where it is tied. */
function knot(b: Brush, y: number): void {
  b.limb(CREAM, [-12, y - 5], [0, y - 2], 1.9); b.limb(CREAM, [0, y - 2], [12, y - 4], 1.9); b.stamp();
  b.limb(CREAM, [3, y - 1], [0, y + 6], 1.6, 1.2); b.limb(CREAM, [4, y - 1], [9, y + 5], 1.6, 1.2); b.stamp(); b.ball(CREAM, 3.5, y - 2, 2.6); b.stamp();
}

const SLITS: Readonly<Record<Temper, readonly string[]>> = {
  bruised: ['.........ww', 'kk.......wk'], smug: ['...........', 'wk.......wk'], nervous: ['ww.......ww', 'wk.......wk'], furious: ['r.........r', 'rr.......rr'],
};

/** Everything outside the face: over the hat, last of all. A rival rides away from us in the joust, so it has to work from behind. */
export function smallTrimmings(b: Brush, face: Face, c: Livery, m: Mood, behind = false): void {
  const { temper, headgear } = face;
  if (!temper) return;
  const closed = CLOSED.has(headgear);
  if (closed && !m.blink && !behind) b.grid(SLITS[temper], { w: 0xffffff, k: 0x55506a, r: 0xff5a3c }, 6.5, -0.4);
  b.stamp(null);
  switch (temper) {
    case 'bruised': {
      const dent = DENTS[headgear]?.[0];
      if (dent) { const [x, y] = dent; b.grid(['.kkk..', 'kkddw.', '.dkkdw', '..www.'], { k: IRON[0], d: IRON[1], w: 0xe8ecf6 }, x, y); b.stamp(null); }
      smallBandage(b, face, 'over', behind);
      return;
    }
    case 'smug':
      if (behind) {
        // One on the back too, for anyone they have just beaten.
        b.limb(c.trim, [2, 8], [0, 14], 1.5); b.limb(c.trim, [4, 8], [6, 14], 1.5); b.stamp(); b.ball(GOLD, 3, 6, 4); b.stamp(); b.ball(c.cloth, 3, 6, 1.8); b.stamp(null);
        return;
      }
      // A smirk is lost across a field, and inside a helm, so they have pinned on a rosette as well.
      b.limb(c.trim, [-9, 7], [-11, 12], 1.4); b.limb(c.trim, [-8, 7], [-6, 12], 1.4); b.stamp(); b.ball(GOLD, -8.5, 6, 3.6); b.stamp(); b.ball(c.cloth, -8.5, 6, 1.6); b.stamp(null);
      return;
    case 'nervous': {
      const fall = Math.abs(m.sway) * 0.5;
      for (const [x, y] of [[-14, -7], [15, -5], [-16, 2]] as const) { b.ball(DROP, x, y + fall, 1.7, 2.1); b.dot(SWEAT, x, y + fall - 3); b.stamp(DROP[0]); }
      return;
    }
    case 'furious': {
      const puff = m.sway * 0.4;
      for (const s of [-1, 1]) for (const [x, y, r] of [[14.5, 0, 1.8], [17.5, -4, 2.6], [21 + puff, -9 - puff, 3.4]] as const) { b.ball(STEAM, x * s, y, r); b.stamp(STEAM[0]); }
    }
  }
}

// ── On a portrait ──────────────────────────────────────────────────────────

export function largeBandage(e: Easel, face: Face, where: 'brow' | 'over'): void {
  if (face.temper !== 'bruised' || BANDAGE[face.headgear] !== where) return;
  const y = where === 'brow' ? 0 : CLOSED.has(face.headgear) ? -4 : -6;
  const strip = (px: number, py: number): number => 2.9 - (px - X) * 0.035 + Math.sin((py + (px - X) * 0.3) * 2.1) * 0.35;
  e.shape(CREAM, strip, [X - 18, 23 + y, X - 8, 19.4 + y, X + 4, 16.6 + y, X + 17, 15.4 + y, X + 17.8, 20.6 + y, X + 5, 22 + y, X - 7, 25 + y, X - 17.6, 28.6 + y]); e.stamp();
  e.stroke(CREAM[1], 0.8, X - 12, 21.4 + y, X - 9.6, 25.4 + y); e.stroke(CREAM[1], 0.8, X + 7, 16.8 + y, X + 9.4, 21 + y); e.stamp(null);
  if (where === 'brow') { e.dot(0xb8323a, X - 5, 21.6 + y, 2.2, 1.5); e.glaze(0.7); }
}

/** Eyes in a slit: all there is to go on. */
function slit(e: Easel, temper: Temper): void {
  for (const s of [1, -1]) {
    const x = X + s * 9.6, y = 28.1;
    if (temper === 'bruised' && s < 0) { e.stroke(CREAM[1], 0.8, x - 3, y + 0.4, x + 3, y + 0.4); e.stamp(null); continue; }
    if (temper === 'furious') { e.shape([0xff7040, 0xff7040, 0xff7040, 0xff7040, 0xff7040], 2, [x - s * 4, y + 1.3, x - s * 3.4, y - 0.1, x + s * 4, y - 1.5, x + s * 3, y + 1.3], false); e.stamp(null); e.dot(0xfff0b0, x, y + 0.3, 0.9); e.stamp(null); continue; }
    const tall = temper === 'nervous' ? 1.8 : temper === 'smug' ? 0.9 : 1.5, at = temper === 'smug' ? 0.6 : 0;
    e.dot(0xfaf6ee, x, y + at, 3.2, tall); e.stamp(null); e.dot(DARK, x + (temper === 'smug' ? 1.2 : 0), y + at, temper === 'nervous' ? 0.7 : 1.1, Math.min(1.1, tall)); e.stamp(null);
  }
}

export function largeTrimmings(e: Easel, face: Face, c: Livery): void {
  const { temper, headgear } = face;
  if (!temper) return;
  if (CLOSED.has(headgear)) slit(e, temper);
  switch (temper) {
    case 'bruised': {
      const dent = DENTS[headgear]?.[1];
      if (dent) {
        const x = X + dent[0], y = dent[1];
        // A hollow: dark where the light can't get in, bright along the far lip, creased across the middle.
        e.dot(0xffffff, x + 1, y + 1.1, 5.4, 4); e.glaze(0.6); e.dot(IRON[0], x, y, 5, 3.6); e.glaze(0.55); e.dot(IRON[0], x - 0.8, y - 0.8, 3.4, 2.2); e.glaze(0.5);
        e.stroke(IRON[0], 0.7, x - 4.6, y + 1.4, x - 0.6, y - 0.2, x + 1, y + 1, x + 4.4, y - 1.4); e.glaze(0.85);
      }
      largeBandage(e, face, 'over');
      return;
    }
    case 'smug': {
      const x = X - 19, y = 57;
      for (const k of [-1, 1]) e.shape(c.trim, 2.4, [x - 1.6, y, x + 1.6, y, x + 2 + k * 2.6, y + 13, x + k * 2.6, y + 11, x - 2 + k * 2.6, y + 13], false);
      e.stamp();
      for (let a = 0; a < 9; a++) e.ball(GOLD, x + Math.cos(a * 0.698) * 4, y + Math.sin(a * 0.698) * 4, 2);
      e.stamp(); e.ball(c.cloth, x, y, 3.4); e.stamp(GOLD[0], 0.5); e.stroke(c.trim[3], 1, x - 0.8, y - 1, x + 0.2, y - 1.8, x + 0.2, y + 1.8); e.stamp(null);
      return;
    }
    case 'nervous':
      for (const [x, y, r] of [[-24, 20, 2], [24.6, 25, 1.8], [-26, 32, 1.5]] as const) { e.ball(DROP, X + x, y, r, r * 1.15); e.limb(DROP, [X + x, y - r * 0.4], [X + x - Math.sign(x) * 1.2, y - r * 2.3], r * 0.72, 0.3); e.stamp(DROP[0], 0.7); }
      return;
    case 'furious':
      for (const s of [1, -1]) for (const [x, y, r] of [[20.5, 29, 2.4], [24.5, 24, 3.6], [29, 17, 5], [31.5, 9, 3.4]] as const) { e.ball(STEAM, X + s * x, y, r, r * 0.9); e.stamp(STEAM[0], 0.7); }
  }
}
