// src/art/knights/horse.ts — the horses. The prototype never had any ("riders tilt on foot for
// now"), so these are new: short legs, deep chest and a big head, to sit under chibi riders.
//
// A horse is drawn side-on facing right. (0, 0) is the ground under the girth. The barrel, neck
// and legs share one frame that pitches in the gallop and rears about the hind hooves.
import { joint, type Brush, type Vec } from './brush';
import { CLIPS, wrapFrame, type State } from './clips';
import { clothOver } from './arms';
import { drawSnort } from './effects';
import { drawEmblem, trimmed } from './gear';
import { GOLD, LEATHER, STEEL, type Livery, type Ramp } from './palette';
import { dim, type Seat } from './body';
import type { Coat, Emblem, Made, SaddleKind } from './roster';

/** What the horse is doing in each knight state. */
export const GAITS: Readonly<Record<State, 'stand' | 'trot' | 'rear' | 'brace' | 'gallop'>> = {
  idle: 'stand', walk: 'trot', cheer: 'rear', slash: 'brace', lanceCharge: 'gallop',
};

export const COATS: Readonly<Record<Coat, { hide: Ramp; mane: Ramp; sock?: true }>> = {
  bay: { hide: [0x3a1c1c, 0x6b3524, 0x99522f, 0xc27a48, 0xe6ae7a], mane: [0x17121c, 0x282030, 0x3d3142, 0x5a4a5a, 0x857282] },
  dun: { hide: [0x5a4030, 0x957048, 0xcaa267, 0xe6c78e, 0xf9e8c2], mane: [0x2b1e20, 0x4a3430, 0x6b4c3c, 0x90694e, 0xb8916e] },
  grey: { hide: [0x474e68, 0x7d86a0, 0xb0b8cb, 0xd9dfe9, 0xf8faff], mane: [0x50566e, 0x8a90a8, 0xc3c8d8, 0xe8ebf3, 0xffffff] },
  black: { hide: [0x15131f, 0x262335, 0x3b374d, 0x5a566f, 0x8b87a2], mane: [0x0f0d17, 0x1a1826, 0x2a2738, 0x434057, 0x6d6985], sock: true },
  chestnut: { hide: [0x4a1f1a, 0x833a22, 0xb85a2e, 0xdd8649, 0xf7bb80], mane: [0x6a3220, 0x9e5426, 0xd08640, 0xecb36a, 0xffdca0], sock: true },
  white: { hide: [0x7a7488, 0xb4afbe, 0xe4e0e4, 0xf7f5f5, 0xffffff], mane: [0x8c8698, 0xbfb9c6, 0xe9e4e2, 0xfaf7f2, 0xffffff] },
  roan: { hide: [0x43323c, 0x755762, 0xa48089, 0xc9a9ae, 0xead3d4], mane: [0x231a26, 0x3b2c3b, 0x574455, 0x7a6476, 0xa48e9e] },
  palomino: { hide: [0x6a4320, 0xa8742f, 0xdba548, 0xf3cb78, 0xfff0bd], mane: [0x9a8a78, 0xcdbfa8, 0xf0e6d0, 0xfdf8ea, 0xffffff], sock: true },
};
export const HOOF: Ramp = [0x1c1820, 0x352d36, 0x51454c, 0x75666a, 0xa09090];

export interface Leg { x: number; y: number }
export interface Stance {
  /** Barrel: bob, and pitch in degrees (negative lifts the head). */
  y: number; pitch: number;
  nearHind: Leg; farHind: Leg; nearFore: Leg; farFore: Leg;
  /** Neck nod, tail lift and cloth drift. */
  nod: number; tail: number; sway: number;
  ear: boolean;
}

/** Fractions of a gallop at which each hoof lands, in order. The soundtrack uses these too. */
export const GALLOP_PLANTS = { nearHind: 0, farHind: 0.1, nearFore: 0.42, farFore: 0.54 } as const;
/** A hoof's path. `duty` is the share of the cycle it is on the ground. */
function hoof(phase: number, half: number, lift: number, duty: number): Leg {
  const p = ((phase % 1) + 1) % 1;
  if (p < duty) return { x: half - (2 * half * p) / duty, y: 0 };
  const t = (p - duty) / (1 - duty);
  return { x: -half + 2 * half * (t * t * (3 - 2 * t)), y: -lift * Math.sin(Math.PI * t) };
}

const REAR = [2, -10, -22, -28, -28, -20, -8, 0];

// Pawing the turf: the chest comes up, the near foreleg reaches out high, then stamps and rakes back.
const PAW: readonly Leg[] = [{ x: 2, y: -7 }, { x: 8, y: -15 }, { x: 13, y: -20 }, { x: 14, y: -19 }, { x: 12, y: -4 }, { x: 6, y: 0 }, { x: -2, y: 0 }, { x: -5, y: -2 }];
const TUCK: readonly Leg[] = [{ x: 2, y: 0 }, { x: 3, y: -3 }, { x: 5, y: -8 }, { x: 5, y: -8 }, { x: 3, y: -2 }, { x: 2, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 0 }];
const CHEST_UP = [-4, -12, -19, -21, -9, 3, 4, 1], TOSS = [2, 0, -3, -5, 0, 12, 12, 7];

/** `pawing` is a waiting horse that won't stand still. */
export function stanceAt(state: State, frame: number, pawing = false, step = 0): Stance {
  const f = wrapFrame(state, frame), wave = Math.sin((f / 8) * 2 * Math.PI);
  if (pawing && GAITS[state] === 'stand') return { ...stanceAt(state, f), pitch: CHEST_UP[f]!, nearFore: PAW[f]!, farFore: TUCK[f]!, nod: TOSS[f]!, tail: wave * 5 - 3, sway: wave * 1.6, ear: false };
  switch (GAITS[state]) {
    case 'stand':
      return { y: 0, pitch: 0, nearHind: { x: 1, y: 0 }, farHind: { x: -2, y: 0 }, nearFore: { x: -1, y: 0 }, farFore: { x: 2, y: f === 4 || f === 5 ? -2 : 0 }, nod: [0, 0, 1, 2, 3, 3, 2, 1][f], tail: wave * 2.4, sway: wave * 0.5, ear: f === 2 };
    case 'brace':
      return { y: [0, 0, 1, 0, 1, 1, 0, 0][f], pitch: [0, -2, -4, 2, 3, 2, 1, 0][f], nearHind: { x: -2, y: 0 }, farHind: { x: 1, y: 0 }, nearFore: { x: 2, y: 0 }, farFore: { x: 4, y: 0 }, nod: [0, -2, -4, 3, 4, 2, 1, 0][f], tail: [0, 1, 2, -1, -2, -1, 0, 0][f], sway: [0, 0.4, 0.8, -1, -1.4, -0.5, 0.4, 0][f], ear: f === 3 };
    case 'trot': {
      // Diagonal pairs move together.
      const p = (f + step / CLIPS.walk.travel.mounted) / 8, half = CLIPS.walk.travel.mounted * 2, plant = (o: number): Leg => hoof(p + o, half, 5, 0.5);
      return { y: [0, 1, 0, -1][f % 4], pitch: 0, nearHind: plant(0), farFore: plant(0), farHind: plant(0.5), nearFore: plant(0.5), nod: [0, 2, 1, -1][f % 4], tail: wave * 1.4 - 1, sway: -0.5 + wave * 0.6, ear: false };
    }
    case 'gallop': {
      const k = f < 2 ? f + 6 : f - 2, travel = CLIPS.lanceCharge.travel.mounted;
      // The body holds its drawing. The legs use the distance since then as well.
      const plant = (o: number): Leg => hoof((k + step / travel) / 8 - o, 1.5 * travel, 9, 0.375);
      const s = Math.sin(k / 8 * 2 * Math.PI);
      return { y: [1, 1, 0, -1, -3, -4, -3, -1][k], pitch: -4 * Math.cos(k / 8 * 2 * Math.PI + 0.6), nearHind: plant(GALLOP_PLANTS.nearHind), farHind: plant(GALLOP_PLANTS.farHind), nearFore: plant(GALLOP_PLANTS.nearFore), farFore: plant(GALLOP_PLANTS.farFore), nod: s * 5, tail: -5 + s * 1.5, sway: -1.8 + s * 0.8, ear: false };
    }
    case 'rear': {
      const pitch = REAR[f], up = Math.max(0, -pitch) / 28, paw = f % 2 ? 3 : -2;
      return { y: 0, pitch, nearHind: { x: 1, y: 0 }, farHind: { x: -3, y: 0 }, nearFore: { x: 3 + 6 * up + paw * up, y: -11 * up }, farFore: { x: 5 + 7 * up - paw * up, y: -14 * up }, nod: 9 * up, tail: 2 + 3 * up, sway: [0, 1, 1.4, 0.6, -0.4, -1.2, -0.8, 0][f], ear: false };
    }
  }
}

// Where things attach on the barrel, before it pitches.
export const HIND: Vec = [-14, -19], FORE: Vec = [13, -18], SADDLE: Vec = [-2, -36];
const PIVOT: Vec = [-13, -13];
/** How far the whole barrel stands above the numbers used to draw it: the length of leg on show. */
const STAND = 4;

export const turn = (p: Vec, pitch: number, y: number): Vec => {
  const a = (pitch * Math.PI) / 180, dx = p[0] - PIVOT[0], dy = p[1] - PIVOT[1];
  return [PIVOT[0] + dx * Math.cos(a) - dy * Math.sin(a), PIVOT[1] + dx * Math.sin(a) + dy * Math.cos(a) + y - STAND];
};

/** Where the rider sits in this frame. They stay nearly upright when the horse rears. */
export function seatAt(state: State, frame: number, pawing = false): Seat {
  const s = stanceAt(state, frame, pawing), hip = turn(SADDLE, s.pitch, s.y), foot = turn([5, -22], s.pitch, s.y);
  return { hip, foot, lean: s.pitch * 0.35 };
}

export interface Barding { colours: Livery; emblem: Emblem; saddle?: SaddleKind; made?: Made }

/**
 * Draw a horse. `barding` dresses it for the lists in the house's colours: caparison, neck cloth,
 * steel chanfron and crest. Without it, only saddle and bridle.
 */
export function drawHorse(b: Brush, coat: Coat, state: State, frame: number, barding?: Barding, pawing = false, step = 0): void {
  const s = stanceAt(state, frame, pawing, step), { hide, mane, sock } = COATS[coat], back = dim(hide);

  const leg = (root: Vec, home: number, foot: Leg, hind: boolean, far: boolean): void => {
    const r = far ? back : hide, top = turn(root, s.pitch, s.y);
    // A foreleg off the ground in a rear goes up with the chest; the others stay on the ground.
    const base: Vec = GAITS[state] === 'rear' && !hind ? turn([home + foot.x, -2 + foot.y], s.pitch, s.y) : [home + foot.x, foot.y - 4];
    const mid = joint(top, base, 11, 11, hind ? 1 : -1);
    b.limb(r, top, mid, hind ? 5.4 : 4.6, 3.1); b.limb(sock ? (far ? dim(COATS.white.hide) : COATS.white.hide) : r, mid, base, 2.9, 2.5);
    b.limb(r, top, [(top[0] + 2 * mid[0]) / 3, (top[1] + 2 * mid[1]) / 3], hind ? 5.4 : 4.6, 3.4);
    b.stamp();
    const lifted = foot.y < -1.5 ? (hind ? 28 : 18) : 0;
    b.at(base[0], base[1], lifted, () => b.poly(HOOF, (x) => (x < 0 ? 3 : 1), -2.6, 0.5, 2.6, 0.5, 3.8, 4, -2.8, 4));
    b.stamp();
  };
  const body = (draw: () => void): void => {
    const o = turn([0, 0], s.pitch, s.y);
    b.at(o[0], o[1], s.pitch, draw);
  };

  leg([HIND[0] + 3, HIND[1]], -11, s.farHind, true, true);
  leg([FORE[0] + 2, FORE[1]], 15, s.farFore, false, true);
  body(() => {
    // Tail, streaming in the gallop.
    b.limb(mane, [-23, -31], [-29, -29 + s.tail], 2.6, 3.6); b.limb(mane, [-29, -29 + s.tail], [-32 + s.sway, -17 + s.tail * 1.8], 3.8, 1.6);
    b.stamp(); b.line(mane[1], -26, -29 + s.tail * 0.5, -30, -24 + s.tail, -31 + s.sway, -19 + s.tail * 1.6); b.stamp(null);
  });
  leg(HIND, -15, s.nearHind, true, false);
  leg(FORE, 12, s.nearFore, false, false);
  body(() => {
    b.ball(hide, -13.5, -26, 11.4, 10.2); b.limb(hide, [-10, -26], [12, -25.5], 9.2, 9); b.ball(hide, 13, -26, 9.8, 10);
    b.stamp();
  });

  const cloth = barding?.colours.cloth, trim = barding?.colours.trim, w = s.sway;
  if (barding && cloth && trim) {
    body(() => {
      // Caparison: hindquarters, then chest, hems scalloped and drifting.
      const fold = (x: number): 0 | 1 | 2 | 3 | 4 => ([3, 2, 2, 1] as const)[((Math.floor(x / 4) % 4) + 4) % 4];
      b.poly(clothOver(barding.colours, -14, -23, 12, 13), (x, y) => (y < -33 ? 3 : fold(x - w)),
        -2, -36, -14, -36.5, -20, -34, -25, -28, -26 + w * 0.5, -18, -26.5 + w * 1.5, -11, -21 + w * 1.5, -9, -16 + w * 1.5, -11, -11 + w * 1.4, -9, -6 + w * 1.2, -11, -3, -14);
      b.poly(clothOver(barding.colours, 13, -23, 11, 13), (x, y) => (y < -33 ? 3 : fold(x - w)),
        2, -36, 14, -36, 21, -32, 24, -25, 23 + w * 0.4, -16, 23 + w * 1.4, -11, 18 + w * 1.4, -9, 13 + w * 1.4, -11, 8 + w * 1.3, -9, 4 + w, -11, 2, -14);
      b.stamp();
      b.line(trim[3], -26 + w * 1.5, -12, -21 + w * 1.5, -10, -16 + w * 1.5, -12, -11 + w * 1.4, -10, -6 + w * 1.2, -12);
      b.line(trim[1], -26 + w * 1.4, -14, -21 + w * 1.4, -12, -16 + w * 1.4, -14, -11 + w * 1.3, -12, -6 + w * 1.1, -14);
      b.line(trim[3], 23 + w * 1.4, -12, 18 + w * 1.4, -10, 13 + w * 1.4, -12, 8 + w * 1.3, -10, 4 + w, -12);
      b.line(trim[1], 23 + w * 1.3, -14, 18 + w * 1.3, -12, 13 + w * 1.3, -14, 8 + w * 1.2, -12, 4 + w * 0.9, -14);
      b.stamp(null);
      drawEmblem(b, barding.emblem, barding.colours, -16, -23); drawEmblem(b, barding.emblem, barding.colours, 15, -23);
      b.stamp(null);
    });
  }
  body(() => {
    // Girth and saddle.
    b.poly(LEATHER, (x) => (x < 0 ? 2 : 1), -2, -34, 2.5, -34, 2, -16.5, -1.5, -16.5); b.stamp();
    b.limb(LEATHER, [-9, -37], [6, -36.4], 2.6, 2.4); b.limb(LEATHER, [-10, -37], [-11, -41], 2, 1.6); b.limb(LEATHER, [7, -37], [8, -40.5], 1.8, 1.4);
    b.stamp();
    if (barding?.saddle === 'high') { b.poly(LEATHER, (x) => (x < -11 ? 3 : 2), -8, -36, -9, -53, -14, -54, -14, -38); b.stamp(); b.line(GOLD[3], -9, -53, -14, -54, -14, -39); b.stamp(null); }
    b.line(GOLD[2], -8, -35, 5, -34); b.stamp(null);
    if (barding?.made?.saddle) trimmed(b, barding.colours, barding.made.saddle, [-9, -37], [-11, -39, -8, -35, 6, -34, 8, -38], [-3, -31, 3, -31]);
  });

  // Neck and head carry their own nod on top of the body's pitch.
  body(() => b.at(16, -30, s.nod - s.pitch * 0.35, () => {
    const neck = cloth ?? hide;
    b.limb(neck, [-1, 0], [8, -15], 8.6, 6.2); b.stamp();
    if (trim && cloth) {
      b.line(cloth[1], 0, 4, 5, -4, 9, -10); b.line(trim[2], 7, 4, 12, -5, 14, -11); b.stamp(null);
    }
    // Mane down the back of the neck.
    for (const [x, y] of [[-7, -5], [-4.5, -10], [-1.5, -15], [2, -19]]) b.limb(mane, [x + 2, y + 1], [x - 2.5 + w * 0.8, y + 4], 2.8, 1.5);
    b.stamp();
    // A trained horse has its mane tied up, and a very well trained one has bells on.
    if (barding?.made?.horse) trimmed(b, barding.colours, barding.made.horse, [7, -6], ...[[-7, -3], [-5, -8], [-2, -13], [2, -17]].map(([x, y]) => [x! - 1, y!, x! + 2, y! - 1]), ...(barding.made.horse === 2 ? [[1, 3, 6, -5, 10, -11]] : []));
    b.at(9, -17, 32, () => {
      if (s.ear) b.limb(hide, [-4, -4], [-8, -8], 2, 0.8); else b.limb(hide, [-3, -5], [-7, -11], 2.2, 0.8);
      b.limb(back, [0, -5], [-2, -11], 2, 0.8); b.stamp();
      b.limb(hide, [0, 0], [13, 0.5], 6.6, 4.4); b.ball(hide, 14, 1, 4.6, 4.2); b.stamp();
      b.dot(hide[0], 16, 0); b.dot(hide[0], 17, 0); b.line(hide[0], 13, 4, 17, 3.4); b.stamp(null);
      if (barding && cloth && trim) {
        // Chanfron: a plate down the face, with a house crest.
        b.poly(STEEL, (_x, y) => (y < -4 ? 4 : y < -1.5 ? 3 : 2), -4, -5.6, 2, -7, 14, -3.8, 16, -1.4, 7, -1.2, 3, 0.6, -3, -0.6); b.stamp();
        b.dot(trim[3], 9, -4); b.dot(trim[3], 4, -5); b.stamp(null);
      }
      // Bridle, then the eye over everything.
      const strap = trim ?? GOLD;
      b.line(strap[1], 8, -4, 9, 4.4); b.line(strap[1], 8, 2, -2, 5); b.stamp(null);
      b.grid(['kkk', 'kwk', 'kkk'], { k: 0x20161f, w: 0xffffff }, 3.5, -0.5); b.stamp(null);
    });
    if (pawing) b.at(9, -17, 32, () => b.at(19, 2, 0, () => drawSnort(b, [0.95, -0.3], frame)));
    if (barding && cloth) {
      const [x, y] = [9, -23];
      b.limb(cloth, [x, y], [x - 1, y - 6], 1.8, 2.6); b.limb(cloth, [x - 1, y - 6], [x - 7 + w, y - 8 - w * 0.3], 2.8, 2.2); b.limb(cloth, [x - 7 + w, y - 8 - w * 0.3], [x - 11 + w * 1.6, y - 4], 2.2, 1);
      b.stamp(); b.ball(GOLD, x + 0.5, y + 1, 2); b.stamp();
    } else {
      b.limb(mane, [8, -23], [14, -19], 2.4, 1.6); b.stamp();
    }
  }));
}
