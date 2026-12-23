// src/knights/popinjay/film.ts — one arrow as a short film: walk to the stand, draw, loose, and what it hit.
// Sums only. In the world, (0, 0) is the foot of the pole and up is negative.
import type { Shot, Stand } from '../archery';

export const STAND_X: Readonly<Record<Stand, number>> = { near: -64, middle: -124, far: -190 };
/** Degrees above level that points at the parrot from each stand. */
export const AIM: Readonly<Record<Stand, number>> = { near: 52, middle: 38, far: 30 };
/** The middle of the parrot, and the ground behind the pole where a miss comes down. */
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
/** How far back the string is, 0 to 1. */
export const pullAt = (f: Film, t: number): number => (t < f.arrive || t >= f.loose ? 0 : Math.min(1, (t - f.arrive) / 380));

export interface Arrow { x: number; y: number; angle: number }
/** Where the arrow is, or null when it isn't in the air. A miss sails past and out of the picture. */
export function arrowAt(f: Film, t: number): Arrow | null {
  const end = f.strike + (f.shot.hit ? 0 : 700);
  if (t < f.loose || t >= end || f.strike === f.loose) return null;
  const from = { x: STAND_X[f.shot.stand] + 14, y: -46 }, by = f.shot.hit ? 0 : [-26, 24, -34, 30][f.at % 4]!;
  // A long shot drops at the end, so it is thrown a little higher.
  const lob = { near: 4, middle: 14, far: 30 }[f.shot.stand], place = (u: number): { x: number; y: number } =>
    ({ x: from.x + (PARROT.x - from.x) * u, y: from.y + (PARROT.y + by - from.y) * u - lob * 4 * u * (1 - u) });
  const u = (t - f.loose) / (f.strike - f.loose), here = place(u), soon = place(u + 0.02);
  return { ...here, angle: Math.atan2(soon.y - here.y, soon.x - here.x) };
}
/** How far the parrot has swung on its peg, in degrees. */
export function swingAt(f: Film, t: number): number {
  const since = t - f.strike;
  return f.shot.hit && since >= 0 ? Math.sin(since / 55) * (8 + 7 * f.shot.feathers) * Math.exp(-since / 330) : 0;
}
