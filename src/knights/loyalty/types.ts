// src/knights/loyalty/types.ts — how loyal a knight is and what they want most. Plain data, kept on the knight, so it is saved with them and leaves with them.

/** From worst to best. */
export const LOYALTY_WORDS = ['leaving', 'restless', 'content', 'loyal', 'devoted'] as const;
export type LoyaltyWord = (typeof LOYALTY_WORDS)[number];

export const AMBITION_IDS = ['glory', 'money', 'name', 'company', 'captaincy', 'pupil'] as const;
export type AmbitionId = (typeof AMBITION_IDS)[number];

export interface Loyalty {
  /** 0 to 100. */
  now: number;
  /** What it was when they joined, or when an older save was first opened. */
  from: number;
  /** The turn it has been counted since. Anything remembered from before then hasn't moved it. */
  since: number;
  /** The one thing they want most. */
  wants: AmbitionId;
  /** What they wanted before and got, oldest first, and the turn they got it. */
  had: readonly { id: AmbitionId; turn: number }[];
}
