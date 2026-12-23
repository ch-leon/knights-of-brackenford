// src/knights/melee/tuning.ts — every number in the melee, and what moving it does.
//
// Stats are read as their distance from 50. "Wind" is how much fight somebody has in them.
import type { Post } from './types';

export const MELEE_TUNING = {
  /** The judges step in after this many beats. */
  beats: 16,
  shouts: 2,
  /** Extra shouts while a Commander is on their feet. */
  commander: 1,
  wind: { base: 10, defense: 0.025, piety: 0.02 },
  /** Everybody has good days and bad ones, from -1 to 1. This is what a very good one adds to each swing. */
  form: { force: 0.4, hit: 0.09, word: 0.45 },
  /** The chance a swing lands. Out on the side it is all quick feet, so Speed stands in for Melee. */
  hit: { base: 0.5, melee: 0.004, rivalSpeed: 0.002, sideSpeed: 0.01, min: 0.2, max: 0.95 },
  /** There is room for two. Each knight past the second costs all of them this much of their aim: elbows, mostly. */
  crowd: { room: 2, banner: 0.14, front: 0.13 },
  /** What it takes off: base × e^(strength against defence), then the dice spread it either way. */
  hurt: { base: 3.5, strength: 0.007, defense: 0.006, spread: 0.6 },
  /** Anyone guarding a quiet banner shoots into the fight. The arrows are blunt. Mostly. */
  arrow: { hit: 0.32, archery: 0.014, base: 1.9, bite: 0.024, defense: 0.004, min: 0.05, max: 0.95 },
  /** The chance in each beat of getting round the side: with nobody there, and past somebody. */
  flank: { open: 0.7, past: 0.08, speed: 0.011, min: 0.03, max: 0.95 },
  /** A banner with nobody guarding it comes up by this much a beat for each knight pulling. 1 is out of the ground. */
  pull: { base: 0.17, strength: 0.002 },
  /** Getting back up alone, once each. */
  secondWind: { chance: 0.16, piety: 0.007, wind: 0.3, min: 0.02 },
  cleric: { chance: 0.28, piety: 0.005, times: 2, wind: 0.22 },
  berserker: { force: 0.12 },
  shout: {
    charge: { beats: 2, force: 0.2, hit: 0.07, open: 0.08 },
    shields: { beats: 3, guard: 0.3, hit: -0.06 },
    grab: { beats: 1 },
    /** Whoever has the most Piety always gets up. Anyone else might. */
    up: { chance: 0, piety: 0.004, wind: 0.18 },
  },
  /** On the season's calendar: how many beats a knight learns as much from as one turn of anything else, and the
   *  chance that each time they are floored means a week in the infirmary. */
  calendar: { beatsPerTurn: 3, hurt: 0.1 },
  /** How likely a captain is, in each beat, to make the shout they ought to. */
  captain: { charge: 0.25, shields: 0.5, grab: 0.25, up: 0.25 },
  /** What each post asks of a knight. Used to place rivals, and to place yours if you would rather not. */
  fit: {
    front: { strength: 0.35, melee: 0.35, defense: 0.3 },
    flank: { speed: 0.6, melee: 0.2, strength: 0.2 },
    banner: { defense: 0.35, archery: 0.45, melee: 0.2 },
  } satisfies Record<Post, object>,
} as const;
