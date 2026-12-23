// src/knights/archery/tuning.ts — every number in the Popinjay, and what moving it does.
//
// Stats are read as their distance from 50.
import type { Stand } from './types';

export interface StandKnobs {
  /** The chance to hit with 50 in everything, in still air. */
  hit: number;
  /** Feathers a hit knocks off. */
  feathers: number;
  /** How much of the wind reaches the arrow. A longer flight catches more. */
  windage: number;
}

export const ARCHERY_TUNING = {
  archers: 6,
  /** Feathers holding the parrot to its pole. More makes a longer contest. */
  feathers: 16,
  /** After this many turns each it is too dark to go on, and the most feathers wins. */
  turns: 8,
  stands: {
    near: { hit: 0.8, feathers: 1, windage: 0.1 },
    middle: { hit: 0.55, feathers: 2, windage: 0.24 },
    far: { hit: 0.32, feathers: 3, windage: 0.42 },
  } satisfies Record<Stand, StandKnobs>,
  /** Skill moves the odds of a hit, not the chance itself, so nobody ever reaches 0 or 1. For each point: */
  archery: 0.05,
  /** Only when one good hit could end it. */
  piety: 0.02,
  /** Each point of Strength takes this share off the wind. */
  strength: 0.025,
  /** What each stat counts for in an archer's one-number rating. Adds up to 1. */
  rating: { archery: 0.6, strength: 0.1, piety: 0.3 },
  /** How often each wind blows, from still to hats off. */
  wind: [3, 4, 3, 2],
  /** How sharply archers left to themselves follow the better odds. 0 is a guess; higher plays better. */
  sense: 9,
} as const;
