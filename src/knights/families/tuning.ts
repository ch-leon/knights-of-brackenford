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
  /** What a family wants, and what they fall out over (affairs.ts). */
  affairs: {
    /** Weeks somebody has been here before they ask for anything. Those who want something have a home first. */
    here: 4,
    /** Weeks between one family's business and the next. A chapter that follows from what you said doesn't wait. */
    gap: 2,
    /** Weeks until something comes back, and up to how many more. */
    later: 10, spread: 10,
    /** What an answer costs, in shares of a week's wages, and the least it can be. */
    pay: 0.1, least: 6,
    /** How keen each is to be seen, next to a stranger at the gate, who is 1: something that has come back, a quarrel, a wish, and asking for a friend. */
    pull: { later: 1.4, quarrel: 0.8, wish: 0.6, home: 0.7 },
  },
  /** A family you sent away, once they have been gone this many weeks and a friend still lives here: what it costs to fetch them, in the shares above, or in renown if somebody goes at night. */
  comeHome: { after: 14, pay: 3, renown: -2, remembers: 2 },
  /** Weeks until you hear how somebody you turned away is getting on. */
  hear: 4,
} as const;
