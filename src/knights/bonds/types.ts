// src/knights/bonds/types.ts — how one knight feels about another. Plain data, kept on the knight, so it is saved with them.
export const FEELINGS = ['friends', 'rivals', 'notSpeaking'] as const;
export type Feeling = (typeof FEELINGS)[number];

/** What started it. */
export type Cause = 'questWon' | 'questLost' | 'beaten' | 'bothLost' | 'pie' | 'madeUp' | 'feast' | 'bun' | 'pudding' | 'oath';

/**
 * A knight has one of these at most, and whoever it is with has the matching one. So a house of twelve
 * never has more than six ties, and there is no grid of numbers to learn.
 */
export interface Bond {
  /** The other knight's id. */
  with: string;
  feeling: Feeling;
  over: Cause;
  /** The turn it began. */
  since: number;
  /** The first turn it is over. Friends don't have one: they last until something spoils it. */
  until?: number;
}

/** All the bonds need to know about a knight. */
export interface Bonded { id: string; name: string; bond?: Bond }
