// src/knights/quests/tuning.ts — every number in the quests, and what moving it does.
//
// The four kinds and what they pay are drafts (bible section 8). To change a whole kind, change its
// row in `kinds`. A quest's own row in QUEST_NUMBERS only says how it differs from its kind.
import type { StatId } from '../../art/knights/roster';
import type { QuestId } from './content';
import type { Pay, QuestKind } from './types';

export interface KindNumbers {
  /** How often this kind turns up, against the others. */
  often: number;
  /** Weeks the knights are away. */
  weeks: number;
  /** Fewest and most knights who can go. */
  party: readonly [fewest: number, most: number];
  /** Weeks the offer stays on the board, counting the one it arrives in. */
  open: number;
  /** Weeks in the infirmary after a failure. */
  hurt: number;
  pay: Pay;
}
export interface QuestNumbers extends Partial<Omit<KindNumbers, 'often' | 'pay'>> {
  /** The suitability that gives an even chance. Higher is harder. */
  target: number;
  /** Which stats matter and how much. Shares of 1. */
  stats: Partial<Record<StatId, number>>;
  /** Multiplies the kind's coins and renown. Harder and longer quests pay more. */
  rich?: number;
  /** Replaces parts of the kind's pay. */
  pay?: Partial<Pay>;
}

const nothing: Pay = { coins: 0, renown: 0, gear: 0, land: 0, patron: 0, knight: 0 };

export const QUEST_TUNING = {
  board: {
    /** Offers on the board in the first week, each a different kind. */
    opening: 3,
    /** Nothing new turns up while this many are waiting. */
    most: 4,
    /** Chances of no, one and two new offers in a week. An empty board always gets one. */
    arrivals: [0.25, 0.55, 0.2],
    /** Weeks before the same quest can come back, after it lapsed or failed, and after it was done. Too long, and a busy house runs out of quests. */
    restMissed: 6,
    restDone: 18,
    /** Weeks after one part of a story ends before the next can turn up. Shorter than the longest hurt, and nobody has healed in time to go. */
    storyGap: 4,
    /** Weeks after a story ends before it can start again. */
    storyRest: 30,
  },
  odds: {
    /** Chance gained for each point of suitability over the target. */
    slope: 0.02,
    /** A knight beyond the fewest needed adds this share of their own suitability. */
    helper: 0.15,
    /** Nothing is ever certain, or hopeless. */
    min: 0.05,
    max: 0.95,
  },
  /** How far over the target a knight must be to earn each word. Anything lower is "poor". */
  fit: { ideal: 10, good: 3, fair: -6 },
  kinds: {
    search: { often: 3, weeks: 2, party: [1, 2], open: 3, hurt: 2, pay: { ...nothing, coins: 50, renown: 2, gear: 1 } },
    war: { often: 2, weeks: 5, party: [2, 4], open: 2, hurt: 4, pay: { ...nothing, coins: 180, renown: 10, land: 1 } },
    court: { often: 2, weeks: 3, party: [1, 1], open: 3, hurt: 1, pay: { ...nothing, coins: 35, renown: 3, patron: 1 } },
    monster: { often: 3, weeks: 2, party: [1, 3], open: 3, hurt: 3, pay: { ...nothing, coins: 75, renown: 12 } },
  } satisfies Record<QuestKind, KindNumbers>,
  /**
   * A letter halfway through a quest of `from` weeks or more (road.ts): what each answer adds to the chance, and
   * what it multiplies crowns and renown by. Pushing on should suit a party that was likely to win, and playing it
   * safe one that wasn't. Court quests move less, because most of what they pay is the patron.
   */
  letters: {
    from: 3,
    search: { push: { chance: -0.15, pays: 1.5 }, safe: { chance: 0.2, pays: 0.5 } },
    war: { push: { chance: -0.15, pays: 1.5 }, safe: { chance: 0.2, pays: 0.4 } },
    court: { push: { chance: -0.08, pays: 1.5 }, safe: { chance: 0.1, pays: 0.5 } },
    monster: { push: { chance: -0.2, pays: 1.5 }, safe: { chance: 0.2, pays: 0.7 } },
  },
  /**
   * The stand-in tourney (tourney.ts), so that being away costs something you can see. Every fit knight at
   * home rides, and earns by how far their jousting stats average over `from`.
   */
  tourney: { every: 4, from: 20, coins: 1.2, renown: 0.1, stats: ['strength', 'speed', 'defense', 'melee'] },
} as const;

export const QUEST_NUMBERS: Readonly<Record<QuestId, QuestNumbers>> = {
  // Searches and finds: quick, one knight, a piece of gear at the end.
  griffin: { target: 48, stats: { speed: 0.6, archery: 0.4 } },
  heir: { target: 50, stats: { speed: 0.6, piety: 0.4 }, weeks: 3, rich: 1.6 },
  toe: { target: 52, stats: { piety: 0.7, speed: 0.3 } },
  well: { target: 50, stats: { piety: 0.5, defense: 0.5 }, weeks: 1, rich: 0.5 },
  cheese: { target: 46, stats: { speed: 0.7, archery: 0.3 }, open: 2, rich: 0.8 },
  lute: { target: 47, stats: { speed: 0.5, piety: 0.5 } },
  // Wars: several knights, for weeks, and the only way to win land.
  geese: { target: 48, stats: { defense: 0.6, melee: 0.4 }, weeks: 4, rich: 0.8 },
  siege: { target: 50, stats: { strength: 0.6, defense: 0.4 } },
  trolls: { target: 50, stats: { strength: 0.6, melee: 0.4 }, rich: 1.1 },
  duke: { target: 54, stats: { defense: 0.5, melee: 0.5 }, weeks: 6, party: [3, 4], rich: 1.6, pay: { land: 2 } },
  barrow: { target: 46, stats: { strength: 0.5, piety: 0.5 }, weeks: 4 },
  pies: { target: 49, stats: { melee: 0.5, strength: 0.5 }, weeks: 3, rich: 0.6, hurt: 3 },
  // Weddings and court: one knight, gentle, and it pays in people.
  escort: { target: 53, stats: { defense: 0.5, piety: 0.5 } },
  champion: { target: 56, stats: { melee: 0.7, defense: 0.3 }, weeks: 2, hurt: 2 },
  matchmaker: { target: 55, stats: { piety: 0.5, speed: 0.5 }, weeks: 4, pay: { patron: 0, knight: 1 } },
  dragonWedding: { target: 56, stats: { piety: 0.6, defense: 0.4 }, hurt: 2, rich: 1.5 },
  duchess: { target: 57, stats: { speed: 0.6, piety: 0.4 }, weeks: 4, pay: { patron: 0, knight: 1 } },
  ghost: { target: 54, stats: { piety: 0.7, speed: 0.3 }, weeks: 2 },
  // Monsters: the quickest way to a name for yourself, and to the infirmary.
  shoes: { target: 48, stats: { archery: 0.5, strength: 0.5 } },
  cellar: { target: 50, stats: { defense: 0.6, strength: 0.4 }, weeks: 1, rich: 0.7 },
  hedge: { target: 52, stats: { melee: 0.6, speed: 0.4 } },
  serpent: { target: 50, stats: { archery: 0.6, defense: 0.4 }, weeks: 3, rich: 1.4 },
  giant: { target: 47, stats: { strength: 0.5, archery: 0.5 }, rich: 0.9 },
  basilisk: { target: 52, stats: { archery: 0.6, speed: 0.4 }, rich: 1.2 },
  // Later parts of stories (stories.ts). A last part pays a little more, for seeing it through.
  crumbPond: { target: 50, stats: { strength: 0.5, defense: 0.5 }, weeks: 4 },
  crumbBeds: { target: 49, stats: { strength: 0.6, defense: 0.4 }, weeks: 4 },
  crumbPeace: { target: 54, stats: { piety: 0.6, defense: 0.4 }, weeks: 2, rich: 1.5 },
  dukeSocks: { target: 51, stats: { speed: 0.5, defense: 0.5 }, rich: 1.2 },
  dukeGuest: { target: 52, stats: { melee: 0.6, defense: 0.4 }, weeks: 4 },
  dukeHobby: { target: 55, stats: { piety: 0.6, speed: 0.4 }, rich: 1.8 },
  griffinEgg: { target: 49, stats: { speed: 0.5, archery: 0.5 }, rich: 1.2 },
  griffinHats: { target: 48, stats: { speed: 0.5, archery: 0.5 }, rich: 1.2 },
  griffinGone: { target: 50, stats: { speed: 0.6, piety: 0.4 }, weeks: 3, rich: 1.8 },
  ghostDuets: { target: 54, stats: { piety: 0.6, defense: 0.4 }, rich: 1.4 },
  ghostPoems: { target: 54, stats: { piety: 0.6, speed: 0.4 }, weeks: 2, rich: 1.2 },
  dragonBaby: { target: 55, stats: { defense: 0.5, piety: 0.5 }, weeks: 2, hurt: 2, rich: 1.6 },
  dragonDinner: { target: 55, stats: { piety: 0.6, defense: 0.4 }, weeks: 2, hurt: 2, rich: 1.4 },
};
