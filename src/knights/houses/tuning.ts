// src/knights/houses/tuning.ts — every number behind how the seven rival houses are run. First drafts, corrected by the bots
// (docs/knights/houses.md). A house's style is its lord or lady's: the ids are the ones in src/knights/rivals/styles.ts.
import type { StyleId } from '../rivals/styles';
import type { Tier } from '../people';
import type { PlanId } from './types';

export const HOUSES_TUNING = {
  /** The first turn anybody but you does anything, so a new house has its first few weeks in peace. It is when the first letters come, too. */
  starts: 7,
  /** Riders in one house: never fewer than `least`, never more than `most`, and `usual` is what a house wants if nothing says otherwise. */
  riders: { least: 2, usual: 3, most: 5 },
  /** The best this many of a house's riders are what people mean by its squad. An empty place counts as `nobody`. */
  squad: { counts: 3, nobody: 25 },
  /** Crowns to start with, crowns every week whatever happens, and the share of a prize that reaches the house. With `full` in the purse, a lord spends the week's income on himself, so nobody buys the whole valley. */
  purse: { opens: [250, 500], income: 112, prizes: 0.55, full: 1000 },
  /** The weeks of a season when anybody with a contract can be bought. */
  fairs: [[1, 3], [7, 10]] as readonly (readonly [from: number, to: number])[],
  /** From this week a house can sign its own riders again before their contract is up. */
  renewsFrom: 8,
  /** Seasons in a contract, and in one for anybody this old. */
  contract: { seasons: [1, 3], old: 40, oldSeasons: 1 },
  /** What a buyer pays for the seasons left on a contract, by how many: one left is half price. */
  left: [0.5, 1, 1.25] as readonly number[],
  /** A price is their hiring fee times this: somebody in a job costs more than somebody at the gate. */
  price: 1.2,
  /** A house only takes on a wage it could carry for this many weeks, prizes or no prizes. */
  carries: 10,
  /** A house that would run dry within this many weeks sells its best while there is a fair. */
  worries: 7,
  /** Somebody has to be this much better than the worst they have, to be worth buying when there is no empty place. */
  better: 6,
  /** The chance that a house with nothing pressing does something this week. */
  busy: 0.6,
  /** How far a price wanders on the day, either way. */
  haggle: 0.1,
  /** Who turns up when a house sends for a stranger, and how many it looks at. */
  strangers: { tiers: { prospect: 10, solid: 10, star: 3 } as Readonly<Record<Tier, number>>, looksAt: 3 },
  /** Where all the riders should be on average, and how far they may drift before the strangers who turn up are better or worse than usual. */
  rail: { should: 59, drift: 5 },
  /** What a house does about its horses and gear. Prices, the smith and the breakages are the ones you have (src/knights/armoury/tuning.ts). */
  gear: {
    /** Weeks of wages a house keeps back before it buys or upgrades anything, by its plan. Lower any of it and that house arms itself faster. */
    keeps: { glory: 1.5, build: 2, again: 2, sell: 5 } satisfies Record<PlanId, number>,
    /** The same for a horse, which nobody likes to be without. */
    horseKeeps: 1,
    /** The chance each week that somebody goes shopping, and that somebody calls on the smith about making things better. */
    busy: { buys: 0.5, improves: 0.8 },
    /** With fewer weeks of wages than this, a house sells what nobody is wearing. */
    sellsAt: 1,
    /** How many times running a house has to see the same set before it brings the answer. */
    learns: { glory: 1, build: 2, again: 2, sell: 2 } satisfies Record<PlanId, number>,
    /** How many of the five things have to be the same kind for it to count as the same set. */
    alike: 3,
    /** Weeks until it stops worrying about a set it saw, how many of your riders it remembers, and how many it answers at once. */
    forgets: 12, remembers: 6, answers: 3,
    /** What makes somebody pick one thing over another when they aren't thinking about you: their own taste, each step, and having had it on last time. */
    fancy: { kind: 2, step: 2.5, used: 0.5 },
    /** How many purchases a house is known for. */
    tells: 6,
  },
  /** Moves kept, for the page and the paper. */
  keeps: 60,
} as const;

/** Who learns from what you bring, who copies it, and who can't be predicted. */
export const GEAR_HABITS: Readonly<Record<StyleId, { learns: boolean; copies?: true; whim?: true }>> = {
  soup: { learns: true }, hedge: { learns: false, copies: true }, cows: { learns: true }, noon: { learns: true }, bills: { learns: true }, moon: { learns: false, whim: true }, blunt: { learns: true },
};

export interface Manner {
  /** What they pay and what they ask, as a share of what somebody is worth. */
  pays: number;
  asks: number;
  /** How many riders they like to have. */
  wants: number;
  /** Never sells the best they have, unless the house is broke. */
  keepsBest?: true;
  /** Signs everybody again who will have them. */
  loyal?: true;
  /** Only deals in the last week of a fair, when they pay this much more. */
  late?: number;
  /** Doesn't care how old anybody is. */
  ageless?: true;
  /** Buys nobody older than this, and sells anybody who is. */
  youngest?: number;
  /** Buys whoever takes their fancy: this many points of whim. */
  whim?: number;
}
/** How each of them runs a house, which is the spec's table in numbers. */
export const MANNERS: Readonly<Record<StyleId, Manner>> = {
  soup: { pays: 1.05, asks: 1.2, wants: 3, keepsBest: true, loyal: true },
  hedge: { pays: 0.95, asks: 1.15, wants: 5 },
  cows: { pays: 1.2, asks: 1.05, wants: 3, ageless: true },
  noon: { pays: 1, asks: 0.8, wants: 3, late: 1.35 },
  bills: { pays: 1, asks: 1.15, wants: 4, youngest: 27 },
  moon: { pays: 1.15, asks: 0.95, wants: 3, whim: 30 },
  blunt: { pays: 1.1, asks: 1, wants: 3 },
};

/** What a season's plan does: to what they pay and ask, how many riders they want, and how much they look at what somebody could become. */
export const PLANS: Readonly<Record<PlanId, { pays: number; asks: number; wants: number; future: number }>> = {
  build: { pays: 1.05, asks: 1.05, wants: 1, future: 0.7 },
  glory: { pays: 1.2, asks: 1.25, wants: 0, future: 0.1 },
  sell: { pays: 0.75, asks: 0.8, wants: -1, future: 0.4 },
  again: { pays: 1, asks: 0.85, wants: 0, future: 1 },
};
/** When each plan is made: a squad this old starts again, a purse with fewer weeks of wages than this sells up, and the best few houses go for glory if they can pay for it. */
export const PLANNING = { old: 38, poor: 3, best: 3, gloryWeeks: 6 } as const;
