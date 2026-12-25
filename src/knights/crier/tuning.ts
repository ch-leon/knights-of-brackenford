// src/knights/crier/tuning.ts — how the editor chooses. A bigger number is a better story.
import type { StoryKind } from './types';

export const NEWSWORTHY: Readonly<Record<StoryKind, number>> = {
  // Nothing else that happened there goes in beside it.
  horse: 100,
  // A win also gets `prize` below, so the Grand Tourney beats everything and a goose does not.
  win: 60, houseWin: 60,
  // Falling off is funnier than nearly winning.
  fall: 58, questLost: 56, unpaid: 55, questWon: 54, ownSide: 50, runnerUp: 48, held: 46, feast: 44, unhorsing: 42, houseLoss: 40,
  retiring: 47, retired: 45, left: 38, joined: 36, loss: 30, raise: 20, fit: 18,
  // Only when nothing else happened at all.
  quiet: 0,
};

export const CRIER = {
  /** Added to a win: one for this many crowns, one for this much renown, and never more than `most`. */
  prize: { crowns: 50, renown: 4, most: 25 },
  /** Added when there is a line written for that very competition or kind of quest. */
  special: 6,
  /** Taken off a story of the same kind as last week's lead. */
  again: 12,
  /** Stories under the lead, at most. */
  others: 2,
  ads: 3,
  /** Needs more than `ads` times this many ads. No line or ad comes back within this many editions while there is another to use. */
  memory: 8,
  /** Challengers beaten on a bridge before losing it counts as a good try. */
  heldFrom: 2,
} as const;
