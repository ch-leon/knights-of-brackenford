// src/match/joust/kitTuning.ts — every number behind what a rider brings, and what moving it does.
//
// Aim and heft are the joust's own (tuning.ts). The five slots' numbers came out of a search over all 243
// sets, ridden against each other by equal knights, until no set and no single thing was best.
import type { Outcome } from './types';

/** What one thing does. Everything is on top of what the riders and their calls already do. */
export interface GearKnobs {
  /** Added to their chance to land. `nerve` only counts in the last pass and sudden death. */
  aim?: number;
  nerve?: number;
  /** Added to the heft of their own lance. `spur` only when they spur. */
  force?: number;
  spur?: number;
  /** Taken off the heft of the lance coming at them. */
  guard?: number;
  /** Taken off the rival's chance to land. */
  dodge?: number;
  /** The share of the rival's broken lances that turn into scrapes. */
  slip?: number;
  /** Multiplies the rival's chance of knocking them off. */
  seat?: number;
  /** Multiplies their own chance of knocking the rival off when they aim high: a big shield is in the way. */
  high?: number;
  /** Multiplies how much each earlier spur has taken out of the horse. */
  tire?: number;
  /** How often this lance gets there first when both hit well, so that the other one only scrapes. */
  first?: number;
  /** Multiplies the outcome weights of their own lance. */
  strike?: Partial<Record<Exclude<Outcome, 'miss' | 'glance'>, number>>;
}

export const GEAR_TUNING = {
  horse: {
    fast: { force: 0.042, dodge: 0.035, tire: 2.015, spur: 0.247 },
    steady: { aim: 0.064, tire: 0, nerve: 0.039 },
    heavy: { force: 0.165, dodge: -0.026, seat: 0.715, tire: 1.211 },
  },
  armour: {
    light: { aim: 0.019, dodge: 0.079, guard: -0.18, tire: 0.776 },
    mail: { guard: 0.033 },
    plate: { guard: 0.194, aim: -0.042, dodge: -0.013, tire: 1.423 },
  },
  shield: {
    tower: { guard: 0.206, high: 0.618, aim: -0.011 },
    curved: { slip: 0.298, guard: 0.025 },
    small: { aim: 0.056, guard: -0.042 },
  },
  lance: {
    long: { aim: 0.01, first: 0.049 },
    oak: { aim: -0.128, strike: { shatter: 0.384, crack: 1.73, unhorse: 1.781 } },
    hollow: { aim: 0.074, strike: { shatter: 2.026, crack: 1.131, unhorse: 0.563 } },
  },
  saddle: {
    low: { aim: 0.035, force: 0.184 },
    high: { dodge: -0.02 },
    straps: { guard: -0.188, dodge: -0.01 },
  },
  /** Multiplies the chance that anybody with gear on is knocked off. Saddles stop most of what this adds, so riders with gear fall about as often as riders without. */
  falls: 6.641,
  /** Fine is one step up and Master two. Each step makes whatever a thing is good at this much stronger. What it's bad at stays exactly as bad. */
  step: 0.14,
  /** Added at each step, for things whose good side is small or is a rule of its own, so that no upgrade is a waste of crowns. */
  also: {
    horse: { fast: { dodge: 0.0023 }, steady: { force: 0.0156 } },
    armour: { light: { dodge: 0.004 }, mail: { guard: 0.0187 } },
    shield: { tower: { guard: 0.0062 }, curved: { guard: 0.0093 }, small: { aim: 0.003 } },
    lance: { long: { first: 0.0194, force: 0.0156 } },
    saddle: { high: { seat: -0.035 }, straps: { aim: 0.008 } },
  },
  /** A horse who knows its rider: `off` is the share of its weak side that goes. A steady one has no weak side to speak of, so it tries a little harder instead. */
  known: { off: 0.25, also: { steady: { force: 0.02 } } },
  /** A shield with this many cracks is firewood, and does nothing more. */
  broken: 2,
  /** Each time they are hurt without the armour for it, this comes off their aim and their force. It lasts the joust. */
  hurt: { aim: 0.05, force: 0.12 },
} as const;
