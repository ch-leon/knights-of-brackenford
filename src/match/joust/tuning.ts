// src/match/joust/tuning.ts — every number in the joust, and what moving it does.
//
// Stats are read as their distance from 50. "Aim" is the chance a lance lands at all. "Heft" is how
// hard a landed lance bites: it tips the weights below from glances towards cracks and falls.
import type { Call, Outcome } from './types';

export interface CallKnobs {
  /** Added to the rider's own chance to land. */
  aim: number;
  /** Added to the heft of their own lance. */
  force: number;
  /** Taken off the heft of the lance coming at them. */
  guard: number;
  /** Multiplies the outcome weights of their own lance. */
  strike: Partial<Record<Outcome, number>>;
  /** Multiplies the outcome weights of the lance coming at them. */
  against: Partial<Record<Outcome, number>>;
}

export const JOUST_TUNING = {
  passes: 3,
  /** After this many level sudden-death passes the judges give it to the rider with more nerve. */
  suddenDeathCap: 5,
  points: { miss: 0, glance: 1, shatter: 2, crack: 3, unhorse: 5 } satisfies Record<Outcome, number>,
  aim: { base: 0.76, melee: 0.004, rivalSpeed: 0.002, nerve: 0.004, edge: 0.075, min: 0.3, max: 0.96 },
  heft: { strength: 0.012, speed: 0.006, defense: 0.012, edge: 0.22, cracked: 0.25 },
  /** Outcome weights of a landed lance at zero heft, and how steeply heft moves each. */
  landed: { glance: 0.42, shatter: 0.4, crack: 0.13, unhorse: 0.045 },
  lift: { glance: -1.1, shatter: 0.1, crack: 0.8, unhorse: 1.5 },
  calls: {
    high: { aim: -0.05, force: 0.2, guard: 0, strike: { crack: 0.5, unhorse: 2.6 }, against: {} },
    brace: { aim: -0.02, force: -0.1, guard: 0.3, strike: {}, against: { unhorse: 0.45 } },
    spur: { aim: 0, force: 0.35, guard: -0.2, strike: { crack: 1.3 }, against: {} },
  } satisfies Record<Call, CallKnobs>,
  /** A spurred horse tires: each earlier spur takes this much off the next one's force. */
  tired: 0.14,
  /**
   * How the rival leans when nobody is making their call for them. `high`, `brace` and `spur` are how
   * hard each point of melee, defense and pace above their own average pulls them to that call:
   * raise these and rivals get more set in their ways.
   */
  habit: { floor: 0.25, high: 0.05, brace: 0.05, spur: 0.05, counter: 1.35, tired: 0.6, cracked: 0.6, chasing: 1.5, leading: 1.4 },
  /**
   * What the rival gives away before a pass. `honest` is how often the tell is true at 50 nerve:
   * raise it and reading tells wins more. Each point of nerve above 50 takes `nerve` off and each
   * below adds it, within `min` and `max`. A rider at or above `open` is called easy to read, at or
   * below `poker` hard to read; those two change only the words.
   */
  tell: { honest: 0.76, nerve: 0.005, min: 0.55, max: 0.92, open: 0.85, poker: 0.66 },
} as const;
