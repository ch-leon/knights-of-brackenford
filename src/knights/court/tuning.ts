// src/knights/court/tuning.ts — every number in the morning court. First guesses, for the bots to correct.
export const COURT = {
  /** Never more people than this in a morning, whoever is left from last week included. */
  most: 3,
  /** How many of them can be there because of how they feel. The rest is left for somebody silly. */
  feelings: 2,
  /** Mornings when nobody new comes, unless something ends that week. */
  quiet: 0.08,
  /** Whether each one with something on their mind comes this week, or waits for another. */
  comes: 0.8,
  /** Whether somebody silly comes, if there is room. */
  silly: 0.8,
  /** Weeks before the same person is back, unless something ends. */
  away: 3,
  /** The weeks of a main event, when only something that ends gets in. */
  mainEvents: [4, 12] as readonly number[],
  /** Weeks somebody with a feeling waits after the first. Somebody silly goes home as the week ends. */
  waits: 1,
  /** Weeks before anybody comes about the same thing again: something they feel, and village business. A matter can have its own. */
  again: 5, sillyAgain: 12,
  /** How long it is worth remembering who has been. Longer than any `again`. */
  remembers: 24,
} as const;

/** What the answers cost. A knight's price is in weeks of their own wage, so it grows with the house. */
export const PRICES = {
  sorry: 1.5, teaching: 45, bath: 0.75, rest: 30, plaque: 1.5, plaqueRenown: 3, tavernRenown: 2, share: 0.3, silver: 3,
  ditch: 1, amends: 3, apology: 5, lesson: 60, market: 2, farewell: 2, farewellRenown: 2, stay: 2, countyRenown: 5,
  sweetener: 1.5, shutters: 12, turnip: 10, rope: 9, backed: 2, mended: 1, portrait: 18, portraitRenown: 3, wedding: 2, cheese: 9, gooseHouse: 14,
} as const;
/** Matters about the armoury. The bots answer these too, so a change here shows in docs/knights/balance.md. */
export const HORSE_PRICES = {
  /** Weeks before a main event that two knights start wanting the same horse. */
  soon: 3,
  /** What a neighbour offers, for each crown you have put into a horse. One that cost less than `least` is reckoned at that. */
  offer: 1.7, least: 100,
  /** The share of that they'd pay to have it for a week. */
  lend: 0.12,
  /** What it costs to have the smith work all night. */
  candles: 12,
} as const;
/** When somebody has had enough, or wants to thank you. */
export const TEMPER = {
  /** Times you have said no, or nothing, since they last had it out with you, and how much it all still has to weigh. */
  enough: 2, enoughWeighs: 2,
  /** Times you have said yes since they last thanked you. */
  thanks: 2,
  /** Weeks that being left out, unpaid or a winner stays worth coming about. */
  fresh: 5,
  /** Weeks between two people asking for a week off. It is the easiest thing to want. */
  legsAgain: 9,
} as const;
