// src/knights/popinjay/film.ts — one arrow as a short film: walk to the stand, draw, loose, and what it hit.
// Sums only. In the world, (0, 0) is the foot of the pole and up is negative.
import { DRAWN, PULL, type ArcherSpec } from '../../art/knights/archer';
import { CLIPS } from '../../art/knights/clips';
import type { Vec } from '../../art/knights/brush';
import { pinOf } from '../../art/knights/parrot';
import type { Shot, Stand } from '../archery';

export const STAND_X: Readonly<Record<Stand, number>> = { near: -64, middle: -124, far: -190 };
/** Degrees above level that points at the parrot from each stand. */
export const AIM: Readonly<Record<Stand, number>> = { near: 52, middle: 38, far: 30 };
/** The middle of the parrot. */
export const PARROT = { x: 0, y: -118 } as const;
/** Where an archer waits while they think. */
export const THINK_X = STAND_X.middle;

const WALK = 0.17;
export interface Film {
  shot: Shot;
  /** Which arrow of the contest, from 0. It makes misses go different ways. */
  at: number;
  /** When they reach the stand, start to pull, let go, when the arrow gets there, and when it is all over. */
  arrive: number;
  loose: number;
  strike: number;
  length: number;
}

/** `calm` skips the walking and the flight. */
export function filmOf(shot: Shot, at: number, calm: boolean): Film {
  const arrive = calm ? 0 : Math.max(140, Math.abs(STAND_X[shot.stand] - THINK_X) / WALK), loose = arrive + (calm ? 550 : 620);
  const strike = loose + (calm ? 0 : { near: 260, middle: 360, far: 480 }[shot.stand]);
  return { shot, at, arrive, loose, strike, length: strike + (shot.reasons.length ? 1700 : 1400) };
}

export const archerX = (f: Film, t: number): number => THINK_X + (STAND_X[f.shot.stand] - THINK_X) * (f.arrive ? Math.min(1, t / f.arrive) : 1);
export const PEG_Y = PARROT.y + 12;
const SNAP = 48;

/** Give the boots time to plant before drawing. Keep a still hold at full draw. */
export const pullAt = (f: Film, t: number): number =>
  t >= f.loose ? 0 : Math.max(0, Math.min(1, (t - f.arrive - 160) / 300));

/** Three steps of string travel. The shaft and string must advance together even on a slow frame. */
const snapAt = (since: number): number => Math.round(DRAWN * Math.min(1, since / SNAP));

export function bowAt(f: Film | null, t: number): Omit<ArcherSpec, 'house'> {
  const ready = { action: 'raise', aim: 12, draw: 0, nocked: true } as const;
  if (!f) return ready;
  const aim = AIM[f.shot.stand], since = t - f.loose, up = t - f.arrive;
  const rest = { action: 'rest', aim: -12, draw: 0, nocked: false } as const;
  if (f.loose === f.strike) return since < 0 ? { action: 'draw', aim, draw: DRAWN, nocked: true } : rest;
  if (up < 0) {
    const distance = Math.abs(archerX(f, t) - THINK_X);
    return distance ? { ...ready, stride: Math.floor(distance / CLIPS.walk.travel.foot) % CLIPS.walk.hold.length } : ready;
  }
  if (up < 80) return { ...ready, action: 'plant' };
  if (up < 160) return { ...ready, aim: Math.round((12 + aim) / 2) };
  if (since < 0) return { action: 'draw', aim, draw: Math.round(pullAt(f, t) * DRAWN), nocked: true };
  if (since < 90) return { action: 'loose', aim, draw: DRAWN - snapAt(since), nocked: false };
  if (t < f.strike + 160) return { action: 'follow', aim, draw: 0, nocked: false };
  if (t < f.strike + 340) return { action: 'lower', aim: Math.round(aim / 2), draw: 0, nocked: false };
  return rest;
}

export interface Arrow { x: number; y: number; angle: number }
/** The arrow takes over from the full-draw sprite exactly at loose. Angles are clockwise in radians. */
export function arrowAt(f: Film, t: number, tip: Vec): Arrow | null {
  const end = f.strike + (f.shot.hit ? 0 : 700);
  if (t < f.loose || t >= end || f.strike === f.loose) return null;
  const { stand, hit } = f.shot, angle = -AIM[stand] * Math.PI / 180, since = t - f.loose;
  const reach = PULL * snapAt(since) / DRAWN;
  const x = STAND_X[stand] + tip[0] + reach * Math.cos(angle), y = tip[1] + reach * Math.sin(angle);
  if (since <= SNAP) return { x, y, angle };

  // Give even a fully feathered tail clearance on a miss. Ease out of the angle of the bow
  // as the shaft leaves the string, then follow the tangent to the arc.
  const high = stand !== 'near' && f.at % 2 === 0;
  const by = hit ? 0 : high ? -50 : 42 + (f.at % 4) * 4;
  const dx = PARROT.x - x, dy = PARROT.y + by - y;
  const u = (since - SNAP) / (f.strike - f.loose - SNAP);
  const lob = { near: 3, middle: 9, far: 18 }[stand], tangent = Math.atan2(dy - 4 * lob * (1 - 2 * u), dx);
  return { x: x + dx * u, y: y + dy * u - lob * 4 * u * (1 - u), angle: angle + (tangent - angle) * Math.min(1, u * 5) };
}

/** How far the parrot has swung on its peg, in degrees. */
export function swingAt(f: Film, t: number): number {
  const since = t - f.strike;
  return f.shot.hit && f.strike > f.loose && since >= 0 ? Math.sin(since / 55) * (8 + 7 * f.shot.feathers) * Math.exp(-since / 330) : 0;
}

/** Only the pins taken off this shot, starting at the first one past the remaining tail.
 * Use elapsed film time, so a skip, pause or change of speed leaves no old feathers in the sky. */
export function feathersAt(f: Film, t: number, left: number) {
  const age = (t - f.strike) / 1000;
  if (!f.shot.hit || f.strike === f.loose || age < 0 || age >= 1.3) return [];
  const burst = 1 - Math.exp(-age * 7), drift = age * f.shot.wind * 12;
  return Array.from({ length: f.shot.feathers }, (_, i) => {
    // The bare bird falls to the right. Send its last tail feather the other way.
    const id = left + i, [[x, y], angle] = pinOf(id), side = (i + (left ? 0 : 1)) % 2 ? -1 : 1;
    return {
      id, x: x + side * ((26 + i * 8) * burst + 5 * Math.sin(10 * age)) + drift,
      y: PEG_Y + y - (12 + i * 7) * burst + 76 * age * age,
      rotation: angle * Math.PI / 180 + side * (3 * burst + Math.sin(9 * age)),
      alpha: Math.min(1, (1.3 - age) * 4),
    };
  });
}
