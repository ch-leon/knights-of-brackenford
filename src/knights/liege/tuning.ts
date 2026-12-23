// src/knights/liege/tuning.ts — every number behind the liege, and what moving it does. First drafts, checked
// by the bots in tests/knights/liegeBots.ts: neither always obeying nor never obeying should be the clever answer.
import type { StatId } from '../../art/knights/roster';
import type { Band, DecreeId } from './content';

/** Every rule a decree can bend. PLAIN is how things are without one. */
export interface Rules {
  /** Crowns, once, on the day you say yes. */
  once: number;
  /** Crowns a week for every knight in the house, home or not. Never takes the last of the purse. */
  perKnight: number;
  /** More crowns for each knight you enter in a competition. */
  fee: number;
  /** The most knights in one competition. 0 is the competition's own limit. */
  most: number;
  /** Knights who lose the week to something silly. Only those with nothing else on. */
  duty: number;
  /** More experience each week for every knight at home. */
  lesson: number;
  /** What competitions pay, against the usual. */
  crowns: number;
  renown: number;
  xp: number;
  /** Weeks added to every hurt from a competition. */
  hurt: number;
  /** The share of the wages paid in crowns. */
  wages: number;
  /** Renown lost every week. */
  grumble: number;
  /** Added to a stat while riding in a competition. Only ever less, so nobody rides better than the card says. */
  stats: Readonly<Partial<Record<StatId, number>>>;
}
export const PLAIN: Rules = { once: 0, perKnight: 0, fee: 0, most: 0, duty: 0, lesson: 0, crowns: 1, renown: 1, xp: 1, hurt: 0, wages: 1, grumble: 0, stats: {} };

/** What each decree changes, for the season, in a house that obeys it. Some have a bright side, which he didn't plan. */
export const DECREE_RULES: Readonly<Record<DecreeId, Partial<Rules>>> = {
  hats: { perKnight: 2 },
  geese: { fee: 10 },
  portrait: { once: 120 },
  umbrella: { duty: 1 },
  wool: { hurt: -1, renown: 0.5 },
  turnips: { wages: 0.75, grumble: 2 },
  lefthanded: { stats: { melee: -8 }, xp: 1.5 },
  modesty: { crowns: 0.8 },
  solo: { most: 1 },
  dancing: { perKnight: 3, lesson: 6 },
  bandages: { hurt: 1 },
  horses: { stats: { speed: -6 }, renown: 1.25 },
};

export const FAVOUR = {
  /** Out of 100. It can reach 0, and all that happens then is that he visits more and sends nothing. He never takes the house. */
  start: 50, most: 100,
  /** Each season it drifts this share of the way back to the start. He forgets the good and the bad. */
  fade: 0.25,
  /** For obeying all season, and a little more if he comes to see it. */
  kept: 8, seen: 4,
  /** For being caught ignoring it. This is the price of turning him down. */
  caught: -16,
  /** His quests: done, tried, and left on the board until they lapse. */
  questDone: 5, questTried: 1, questDeclined: -2,
  /** Where each band starts. */
  bands: { doghouse: 0, tolerated: 25, liked: 60, adored: 80 } satisfies Record<Band, number>,
  /** The chance that he visits you this season. Shown when he makes the decree. A house he worries about gets looked at more. */
  visits: { doghouse: 0.8, tolerated: 0.65, liked: 0.5, adored: 0.4 } satisfies Record<Band, number>,
  /** The week he first makes himself known to a new house. Its first weeks are for finding out what a knight is, and the rest of what turns up before him is in src/knights/game/opening.ts. Every later decree is in week 1. */
  firstWeek: 9,
  /** The weeks he might come in, if the decree is out by then. Never the first, which is for answering, or the last, which is the Grand Tourney. */
  visitWeeks: [2, 11] as const,
  /** Crowns he sends at the end of each season. */
  gift: { doghouse: 0, tolerated: 0, liked: 100, adored: 220 } satisfies Record<Band, number>,
} as const;
