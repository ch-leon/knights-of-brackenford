// src/knights/house/tuning.ts — every number in the house rules, and what moving it does.
//
// Wages themselves come from src/knights/people/tuning.ts (PAY), and prizes from src/knights/tourney/tuning.ts.
// A full house of twelve hired at random costs about 260 crowns a week, so about 1,000 a month, which is what
// winning the Grand Tourney pays. tests/knights/houseBots.ts plays whole seasons to check that it adds up.
import type { GearId, KnightId, StatId } from '../../art/knights/roster';
import { HOUSE_SIZE, type Tier } from '../people';

export const HOUSE = {
  /** The most knights a house can hold. */
  most: HOUSE_SIZE,
  /** You can't send your last knight away. */
  fewest: 1,
  /** Who is there when you open the door: a heavy, an archer, a beginner and somebody sensible. */
  starters: ['torra', 'cael', 'pip', 'aldous'] as readonly KnightId[],
  /** Four weeks of the starters' wages (86 a week) and a little over, so the first tourney comes before the money runs out. */
  crowns: 400,
  renown: 0,
} as const;

export const SEASON = { weeks: 12 } as const;

export const TRAINING = {
  /** Experience for a week at home with nothing else on. A joust pays about 10, and 10 more for winning it. */
  week: 20,
  /** Experience for one point in one stat. Which stat is a dice roll that leans towards what the class needs. */
  perPoint: 10,
} as const;

/** What a hurt knight's week is worth. A fit one learns two points at home, or rides for a prize, so all of these are less. */
export const DUTIES = {
  /** About a third of what Torra costs that week, so nobody in the infirmary pays for themselves. */
  tavern: { crowns: 8 },
  /** Experience for the pupil, on top of their own training: one more point that week. The pupil must be this many overall below the coach. */
  coach: { xp: 10, better: 10 },
  /** Coming first at the Pig Fair is worth 3. */
  memoirs: { renown: 1 },
} as const;

export const WAGES = {
  /** Wages never take the last of the purse: this much always stays, which is one knight's entry to the dearest competition. Without it, a broke house can't ride its way out. */
  leave: 60,
  /** At a season's end a knight's wage goes up by this share of the gap to what a stranger as good would ask. Bringing your own knights on is cheaper than hiring. */
  raise: 0.55,
  /** Unpaid wages are owed, but never more than this many weeks of them. The rest is forgiven. */
  mostOwedWeeks: 2,
  /** Renown lost in each week that wages go unpaid. It never drops below nothing. */
  renownLost: 2,
} as const;

/** What a quest's prizes are worth once they are home. Drafts: Leon hasn't priced land or patrons. */
export const SPOILS = {
  /** Crowns a week from each field. A war wins one or two, so a house that fights a lot pays a knight or two out of it. */
  rent: 6,
  /** Crowns a patron sends at each season's end. Winning the same one over again adds this much to their gift. */
  gift: 50,
  /** Points a find adds to one stat of the knight who led, and to its ceiling, so it helps even one who has nothing left to learn. */
  gear: 3,
  /** Which stat, by the sort of thing it is. */
  gearStat: {
    sword: 'melee', shield: 'defense', lance: 'strength', crossbow: 'archery', helm: 'defense', gauntlet: 'strength',
    chalice: 'piety', potion: 'strength', key: 'speed', horn: 'speed', horseshoe: 'speed',
  } satisfies Record<GearId, StatId> as Readonly<Record<GearId, StatId>>,
  /** A promised knight is as good as an ordinary one off the hiring board, and no older than this. */
  knight: { tier: 'solid' as Tier, oldest: 34 },
} as const;

/** How far each stat of a named knight can still grow. The hired ones roll their own. Only Pip is a beginner. */
export const NAMED_ROOM: Readonly<Record<KnightId, number>> = {
  torra: 14, cael: 10, pip: 34, iri: 14, hesper: 12, bram: 10, osric: 6, aldous: 8,
};

/** What gets talked about at supper. The words are in supperWords.ts. */
export const SUPPER = {
  /** A line stays away for this many weeks, while there is another to use. */
  memory: 16,
  /** A line written for this very competition, quest or knight comes up this many times as often as one that would do for anybody. */
  own: 3,
  /** How often each thing is what they talk about, against whatever else happened. `stat`, `quiet` and `empty` only come up when nothing else did. */
  weight: {
    fell: 10, won: 8, contest: 8, questWon: 8, questLost: 8, unpaid: 6, joined: 6, left: 6, lost: 5, mixed: 5, backPay: 4, fit: 3, raise: 2, stat: 3, quiet: 2, empty: 1,
  },
} as const;

/** How old each named knight is when they join. Only a Mother Hen asks. */
export const NAMED_AGE: Readonly<Record<KnightId, number>> = {
  torra: 30, cael: 26, pip: 17, iri: 24, hesper: 35, bram: 28, osric: 47, aldous: 45,
};

/** Ids into people/traits.ts. Everyone has one that works at home, five have one for the joust, and none changes a wage. */
export const NAMED_TRAITS: Readonly<Record<KnightId, readonly string[]>> = {
  torra: ['iron-seat', 'geese'],
  cael: ['good-nose', 'slow-burner'],
  pip: ['takes-notes', 'giant-killer'],
  iri: ['crowd-darling', 'silver-tongue'],
  hesper: ['perfectionist', 'no-fuss'],
  bram: ['dragon-manners', 'hothead'],
  osric: ['healing-hands', 'cool-head'],
  aldous: ['mother-hen', 'old-campaigner'],
};
