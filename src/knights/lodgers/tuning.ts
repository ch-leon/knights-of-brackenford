// src/knights/lodgers/tuning.ts — every number about the lodgers. All of them are first guesses.
import type { Quirk } from '../village';
import type { LodgerId } from './content';

export const LODGERS = {
  /** How many can live here at once. They have their own corners, and never take a knight's bed. */
  places: 2,
  /** At the end of this turn the first one turns up, if a quest hasn't brought one sooner. src/knights/game/opening.ts has what else is new when. */
  first: 9,
  /** The chance each week, after that, while there is a place free, and while there isn't. */
  chance: 0.35, chanceFull: 0.08,
  /** Weeks they wait at the gate for an answer. */
  waits: 2,
  /** Weeks before one comes back after being sent on, or given up waiting; and after you found it a home. */
  sentOn: 10, settled: 30,
} as const;

/** What each one changes about a building, as long as it lives here. The rest of what they do is below. */
export const QUIRKS: Readonly<Record<LodgerId, readonly Omit<Quirk, 'name'>[]>> = {
  dragon: [{ id: 'smithy', effect: { coins: 3 } }],
  griffin: [{ id: 'market', effect: { coins: -2 } }],
  key: [],
  lady: [{ id: 'chapel', effect: { lessons: { piety: 1 } } }, { id: 'barracks', effect: { rest: -25 } }],
};

export const DRAGON = { /** The chance each week that a hiccup shuts a building for the next one. Never two weeks running. */ singes: 0.2 } as const;
export const GRIFFIN = { /** How often it brings something home, and what that fetches. */ finds: 0.6, crowns: [6, 14] as const } as const;
export const KEY = { /** Experience its opinions are worth to one knight a week. */ advice: 10, /** How often it also locks another in the pantry, where they miss the week's training. */ locks: 0.3 } as const;
