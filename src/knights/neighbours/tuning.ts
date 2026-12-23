// src/knights/neighbours/tuning.ts — every number in the letters, and what moving it does.
import type { Occasion } from './types';

export const LETTERS_TUNING = {
  /** The chance of a letter in a week when you met no rival house, and in a week when you did. */
  chance: { quiet: 0.45, met: 0.7 },
  /** The most letters waiting for an answer at once. No neighbour ever has two. */
  most: 3,
  /** Weeks you have to answer, counting the one it arrives in. After that, silence is your answer. */
  open: 3,
  /** What silence costs. */
  silence: -1,
  /** How much likelier a feuding or friendly letter is than an ordinary one, when a neighbour has one to send. */
  moodWeight: 3,
  /** Weeks before the same letter can come again. Quiet ones are long, so their jokes have time to be forgotten. */
  rest: { quiet: 36, gloat: 12, sulk: 12, feud: 18, friend: 18 } as Readonly<Record<Occasion, number>>,
  /** An offer for your best knight is this many weeks of their wages. A stranger as good costs at least 8 to hire. */
  offerWeeks: 10,
  /** Nobody makes an offer to a house with fewer knights than this. */
  offerKnights: 3,
} as const;

/** How a house feels about yours, worst first: the lowest number that counts as each. A good answer is worth 1 or 2. */
export const FEELINGS = [
  { id: 'feud', from: -6 }, { id: 'frosty', from: -3 }, { id: 'civil', from: -1 }, { id: 'friendly', from: 2 }, { id: 'friend', from: 4 },
] as const;
export const FEELING_LIMITS = [-6, 6] as const;
