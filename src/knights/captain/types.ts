// src/knights/captain/types.ts — who leads and who is looked up to. Plain data, kept on the knight, so it is saved with them and leaves with them.
import type { Bonded } from '../bonds';
import type { Order, Stats } from '../people';

/** Why somebody looks up to somebody. */
export const WHY_UP = ['taught', 'friend', 'best'] as const;
export type WhyUp = (typeof WHY_UP)[number];

/** The one knight they look up to. */
export interface Hero {
  id: string;
  over: WhyUp;
  /** The turn it began. */
  since: number;
  /** What has moved their hero and hasn't been enough to reach them yet, so that small things add up. */
  owed: number;
  /** The turn their hero left. For a while they won't hear of anybody else. */
  gone?: number;
}
/** On the one knight who leads the house. `owed` is the same as a hero's, for everybody else. */
export interface Captaincy { since: number; owed: number }

/** All this needs to know about a knight. */
export interface Follower extends Bonded { order: Order; stats: Stats; joined: number; hero?: Hero; captain?: Captaincy }

/** How far something travels: to everybody from the captain, or to whoever looks up to somebody. */
export type Reach = 'captain' | 'hero';
