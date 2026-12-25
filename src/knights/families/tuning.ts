// src/knights/families/tuning.ts — every number about who comes and when. First guesses, for the bots to correct.
export const FAMILIES_TUNING = {
  /** The most families who come and ask in one season, whatever you tell them. */
  aSeason: 2,
  /** Whether one comes this week, if there is still room in the season. The first ever doesn't wait to be lucky: they are there as soon as the court has a place. */
  comes: 0.4,
  /** The first week of a season anybody new comes. Before that it is whoever wants land. */
  from: 2,
  /** Whether a winter has somebody in trouble in it, while there is still somebody to be, and the weeks they come in. */
  hardWinter: 0.45,
  snow: [10, 11] as readonly number[],
  /** How much likelier a family is if you have land that would suit them, the building they like, or their friends; and less if you have somebody they can't stand. */
  suits: 3, draw: 2, friend: 2, foe: 0.5,
  /** Renown for taking somebody in from the snow, and for not. */
  mercy: 2, shame: -3,
  /** How much it matters to a family that somebody they like, or can't stand, was turned away at your gate. Once they have lived here it is WEIGHTS in src/knights/memory/. */
  atGate: 1,
  /** How much it matters to them that you gave them land, and that you asked them to wait. */
  land: 3, wait: -1,
  /** Weeks until you hear how somebody you turned away is getting on. */
  hear: 4,
} as const;
