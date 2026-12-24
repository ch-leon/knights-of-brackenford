// src/knights/promises/tuning.ts — every number about promises. First drafts, for the bots and Leon to correct. What one does to
// loyalty is with everything else that does, in src/knights/loyalty/tuning.ts.
import type { AmbitionId } from '../loyalty/types';
import type { PromiseId } from './types';

export const PROMISES = {
  /** The most you can have open at once, in the whole house. Each knight has one at most. */
  most: 4,
  /** A promise about the season needs at least this many weeks after this one. Any fewer, and it is about the next. */
  notice: 4,
  /** What a promised raise adds to a wage, and in how many of the season's last weeks you can give it. */
  raise: 0.1, raiseWeeks: 4,
  /** Weeks that somebody who saw you break one takes no comfort from a new one. */
  doubt: 12,
  /** The share of the wage they ask for that a promise can stand in for, when it is about what they want most, and what is left of that with somebody who doubts you. */
  worth: 0.1, worthMost: 0.15, doubted: 0.5,
  /** Weeks before the same knight comes to court to ask for another. */
  again: 12,
} as const;

export interface Kind {
  /** Nobody is offered one that this version has no way to keep. Turn it on with the piece that adds the way. */
  ready: boolean;
  /** Whether it runs to the end of this season or the next. "I won't sell you" runs as long as their contract does, if they have one. */
  runs: 'season' | 'next' | 'contract';
  /** The ambition it is about. It counts double with anybody who has that one. */
  for?: AmbitionId;
}
export const KINDS: Readonly<Record<PromiseId, Kind>> = {
  grand: { ready: true, runs: 'season', for: 'glory' },
  raise: { ready: true, runs: 'season', for: 'money' },
  place: { ready: true, runs: 'season' },
  stay: { ready: true, runs: 'contract' },
  // These two wait for the captain (#146) and for pages (#148).
  captain: { ready: false, runs: 'next', for: 'captaincy' },
  pupil: { ready: false, runs: 'next', for: 'pupil' },
};
