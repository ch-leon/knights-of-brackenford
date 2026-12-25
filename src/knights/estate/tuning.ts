// src/knights/estate/tuning.ts — every number about dues, the harvest, the winter and the work in town. First guesses, for the bots to correct.
import type { BuildingId } from '../../art/knights/village/catalogue';
import type { MoodWord } from '../families';
import type { DuesId, WeatherId } from './types';

export const DUES = {
  /** Crowns a week from each family with a plot. Fair is a little less than a won field used to pay by itself, because families work in town as well. */
  rate: { light: 3, fair: 5, heavy: 8 } satisfies Readonly<Record<DuesId, number>>,
  /** The most weeks of heavy and of light dues anybody still feels. Under fair ones a week of either is forgotten every week. */
  remembers: { heavy: 24, light: 12 },
} as const;

/**
 * How hard a family works, by how they feel: what they bring in at harvest, how many places in town they run, and what a week of
 * theirs there pays, in visits. That is less than knights make there between lessons, because now the knights get the lessons.
 */
export const WORK: Readonly<Record<MoodWord, { harvest: number; places: number; visits: number }>> = {
  furious: { harvest: 0, places: 0, visits: 0 }, grumbling: { harvest: 0.5, places: 0, visits: 0 },
  content: { harvest: 1, places: 0, visits: 0 }, settled: { harvest: 1.1, places: 1, visits: 2 }, devoted: { harvest: 1.25, places: 2, visits: 3 },
};

export const TOWN = {
  /** What families run in town. Knights stop working there, and train. */
  runs: ['field', 'mill', 'market'] as readonly BuildingId[],
  /** What reaches you of what they make there. They keep the rest, for the work. */
  share: 2 / 3,
} as const;

export const HARVEST = {
  /** The week it comes in. The weeks after it are winter. */
  week: 9,
  /** Sacks from a plot of good soil with a family on it, from each grown pair of hands anywhere on your land, and from each field in town. */
  plot: 11, hand: 2, town: 5,
  weather: { wet: 0.8, usual: 1, golden: 1.2 } satisfies Readonly<Record<WeatherId, number>>,
  /** How often it is wet, and how often golden. */
  odds: { wet: 0.25, golden: 0.25 },
} as const;

export const WINTER = {
  weeks: [10, 11, 12] as readonly number[],
  /** Sacks for each mouth, each week. Knights eat as much as anybody. They only talk as if it were more. */
  mouth: 1,
  /** What is left of the spare grain by the next harvest, once the mice have been. */
  keeps: 0.5,
  /** Crowns a sack: before the harvest, up to the first week of snow, and after that. */
  price: { early: 3, late: 4, snow: 6 },
} as const;

export const LEAVING = {
  /** Weeks between a family telling you and a family going, at the least. */
  notice: 3,
  /** Crowns to put things right with one family, on the day they tell you. */
  amends: 40,
} as const;
