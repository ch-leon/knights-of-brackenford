// src/knights/contracts/tuning.ts — every number about contracts. First drafts, for the bots and Leon to correct.
import type { KnightId } from '../../art/knights/roster';
import type { LoyaltyWord } from '../loyalty/types';

export const LENGTHS = [1, 2, 3] as const;
/** Seasons. */
export type Length = (typeof LENGTHS)[number];

export const CONTRACTS = {
  /** Talks about a new one open in this week of a contract's last season. Nobody ever leaves with less warning than the weeks from here to the end. */
  talks: 8,
  /** The most who can walk out as one season ends. The rest stay for one more, and grumble. */
  mostWalk: 2,
  /** What a wage is worth to them is multiplied by this, by how loyal they are. Somebody Leaving won't sign at all. */
  loyalty: { devoted: 0.9, loyal: 1, content: 1, restless: 1.25 } satisfies Readonly<Record<Exclude<LoyaltyWord, 'leaving'>, number>>,
  /** The share added when every one of the seven rival houses would have them. Fewer houses, less. Only somebody Content or worse brings it up. */
  wanted: 0.15,
  /** The share added for leaving the release price out. */
  noRelease: 0.1,
  /** Signing again costs this many weeks of the new wage, by seasons. */
  signing: { 1: 1, 2: 2.5, 3: 4 } satisfies Readonly<Record<Length, number>>,
  /** A stranger's fee is multiplied by this, by seasons. Two is the fee as it is quoted. */
  hiring: { 1: 0.85, 2: 1, 3: 1.2 } satisfies Readonly<Record<Length, number>>,
  /** What a stranger signs for if nobody says, and what a quest's promised knight comes for. */
  usual: 2 as Length,
  /** A release price is this many weeks of the wage it was signed at. */
  release: 20,
  /** The chance that somebody meets a release price in a season, for each house that would have that knight, and the most it can be. Halved for a knight who is Loyal, and nothing for one who is Devoted. */
  meets: { each: 0.08, most: 0.5 },
  /** Anybody worth this many times their wage, as a season ends, holds it against you. It is what a long contract costs with somebody who is still learning. */
  underpaid: 1.4,
  /** From this age they only sign for a season at a time. */
  oneAtATime: 45,
  /** Weeks a knight who has walked out can spend looking for a house. */
  looking: 3,
  /** The chance they find one in each of those weeks. In the last it is certain, if anybody has a bed. */
  finds: 0.5,
  /** How many turn up from the village when there is nobody left at all, and how good they are. */
  volunteers: 2,
} as const;

/** How long your first four are signed for, and the named knights who might be among them. */
export const NAMED_SEASONS: Readonly<Record<KnightId, Length>> = { torra: 2, cael: 1, pip: 3, iri: 2, hesper: 2, bram: 2, osric: 2, aldous: 2 };
