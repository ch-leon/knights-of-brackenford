// src/knights/families/moods.ts — how a family feels about living here: the five words, every number behind them, and what is
// said about each. A mood is never saved. It is added up when somebody looks (src/knights/game/moods.ts), so the reasons always
// come to exactly what the word says. First guesses, for the bots to correct.
import type { FactKind } from '../memory/types';

/** From worst to best, `MOOD.step` points each. */
export const MOOD_WORDS = ['furious', 'grumbling', 'content', 'settled', 'devoted'] as const;
export type MoodWord = (typeof MOOD_WORDS)[number];

export const MOOD = {
  /** What one word is worth, and so what "drops a step" means. */
  step: 20,
  /** Where everybody starts, before there is a reason for anything. */
  start: 45,
  /** A door of their own, and each full season behind it. */
  home: 8, year: 3, years: 3,
  /** Each season in the barn after the first. */
  barn: -4,
  /** Their friends live here, or somebody they can't stand does. */
  friend: 6, foe: -6,
  /** Each week of heavy dues, and of light ones. How many weeks count is `DUES.remembers` in src/knights/estate/tuning.ts. */
  heavy: -2.25, light: 1.25,
  /** Reasons shown before you ask for the rest. */
  reasons: 3,
} as const;

/**
 * What each fact in the long memory does to the mood of a family it was done to, for each point of the fact's weight. It fades as
 * the memory does: half as much a season later. A kind with no row does nothing, so a new one needs a row here and nothing else.
 */
export const MOOD_MOVES: Readonly<Partial<Record<FactKind, number>>> = {
  granted: 5, refused: -5, unanswered: -6,
  friendGone: -7, foeGone: 7,
  hungry: -7, wintered: 4, harvestSupper: 3,
};

export const MOOD_NAMES: Readonly<Record<MoodWord, string>> = { furious: 'Furious', grumbling: 'Grumbling', content: 'Content', settled: 'Settled', devoted: 'Devoted' };
export const MOOD_TEXT = {
  start: (n: number): string => `Families start at ${n}, hoping for the best.`,
  home: 'They have a door of their own.',
  years: (n: number): string => `${n === 1 ? 'A whole season' : `${n} seasons`} in the same house.`,
  barn: (n: number): string => `${n === 1 ? 'A season' : `${n} seasons`} too long in the barn.`,
  friend: (name: string): string => `They like living near ${name}.`,
  foe: (name: string): string => `They can\u2019t stand ${name}, who live here too.`,
  foeOne: (name: string): string => `They can\u2019t stand ${name}, who lives here too.`,
  heavy: (weeks: number, over: boolean): string => `${weeks === 1 ? 'A week' : `${weeks} weeks`} of heavy dues${over ? ', which they haven\u2019t forgotten' : ''}.`,
  light: (weeks: number, over: boolean): string => `${weeks === 1 ? 'A week' : `${weeks} weeks`} of light dues${over ? ', which they still talk about' : ''}.`,
} as const;
