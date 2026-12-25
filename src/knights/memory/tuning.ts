// src/knights/memory/tuning.ts — every number about what is remembered, and for how long. First guesses.
import type { CompetitionId } from '../tourney/content';
import type { FactKind } from './types';

export const MEMORY = {
  /** Ordinary memories kept at once. The faintest go first. */
  most: 400,
  /** What is left of an ordinary memory after each season. */
  fade: 0.5,
  /** How many are given as the answer to "why?". */
  reasons: 3,
} as const;

/** Scars never fade and are never dropped, so keep them to things that happen a few times in a career. */
export const SCARS: Readonly<Record<FactKind, boolean>> = { won: false, lost: false, leftOut: false, unpaid: false, letGo: false, sold: true, served: false, spent: false, wish: true, promised: false, kept: false, broke: true, couldnt: false, saw: false, granted: false, refused: false, unanswered: false, felt: false, heroLeft: false, stoodDown: true, followed: false, ranOut: true, noContract: false, underpaid: false, horseDied: true, horseRisked: true, rivalHorse: true, horseGiven: false, horseSold: true, worseGear: false, friendGone: false, foeGone: false, hungry: false, wintered: false, harvestSupper: false, wellKept: false, badlyKept: false, oldFoe: false };

/** How much the main events matter to whoever won, lost or was left out. Nothing else on the calendar is remembered here. */
export const MAIN_EVENTS: Readonly<Partial<Record<CompetitionId, Readonly<Record<'won' | 'lost' | 'leftOut', number>>>>> = {
  quarterday: { won: 2, lost: -1, leftOut: -1 },
  grand: { won: 3, lost: -1, leftOut: -2 },
};
/** The rest always matter the same. */
export const WEIGHTS = { unpaid: -2, letGo: -2, sold: -3, served: 1, spent: -2, wish: 3, promised: 1, kept: 2, broke: -3, couldnt: -1, saw: -1, granted: 1, refused: -1, unanswered: -1, heroLeft: -2, stoodDown: -3, followed: -2, ranOut: -2, noContract: -2, underpaid: -1, horseDied: -2, horseRisked: -3, rivalHorse: -3, horseGiven: -1, horseSold: -3, worseGear: -1, friendGone: -3, foeGone: 3, hungry: -3, wintered: 1, harvestSupper: 2, wellKept: 1, badlyKept: -2, oldFoe: -1 } as const;
