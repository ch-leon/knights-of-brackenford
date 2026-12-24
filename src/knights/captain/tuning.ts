// src/knights/captain/tuning.ts — every number about the captain and who looks up to whom. First drafts, for the bots and Leon to correct.
import type { KnightId } from '../../art/knights/roster';

export const CAPTAIN = {
  /** One point is felt for this many that move the captain (by everybody) or a hero (by whoever looks up to them). */
  oneIn: { captain: 10, hero: 3 },
  /** Weeks two have to live here together before one starts to look up to the other. Being taught is quicker. */
  together: 3,
  /** Points better, overall, the best of their class has to be before anybody of that class looks up to them. */
  better: 5,
  /** Weeks before somebody whose hero left will look up to anybody else. */
  mourns: 6,
} as const;

/** Lessons from before the game began, for the knights who come with a story. */
export const NAMED_HEROES: Readonly<Partial<Record<KnightId, KnightId>>> = { pip: 'torra', bram: 'torra' };
