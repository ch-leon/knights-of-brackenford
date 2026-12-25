// src/knights/estate/estate.ts — the sums behind the Land page. Pure: what a harvest comes to, what a winter eats, and what grain costs.
import type { MoodWord } from '../families';
import { DUES, HARVEST, WINTER, WORK } from './tuning';
import type { DuesId, Harvest, WeatherId } from './types';

/** A family, as far as a harvest is concerned. */
export interface Hands { mood: MoodWord; /** Grown pairs of hands. */ grown: number; /** Whether they farm good soil of their own. */ soil: boolean; /** Sacks on top, for whoever is better at it. */ extra?: number; /** What the bees do for them. */ bees?: number }

export const weatherOf = (roll: number): WeatherId => (roll < HARVEST.odds.wet ? 'wet' : roll >= 1 - HARVEST.odds.golden ? 'golden' : 'usual');
export function harvestOf(families: readonly Hands[], townFields: number, weather: WeatherId = 'usual'): Harvest {
  const by = (of: (f: Hands) => number): number => Math.round(families.reduce((n, f) => n + of(f) * WORK[f.mood].harvest * (f.bees ?? 1), 0));
  const plots = by((f) => (f.soil ? HARVEST.plot + (f.extra ?? 0) : 0)), hands = by((f) => f.grown * HARVEST.hand), town = townFields * HARVEST.town;
  return { plots, hands, town, weather, sacks: Math.round((plots + hands + town) * HARVEST.weather[weather]) };
}

export const isWinter = (week: number): boolean => WINTER.weeks.includes(week);
/** Weeks of winter still to be eaten through this season, this one included. */
export const winterLeft = (week: number): number => WINTER.weeks.filter((w) => w >= week).length;
export const eatenBy = (mouths: number, weeks: number): number => mouths * weeks * WINTER.mouth;
export const grainPrice = (week: number): number => { const { early, late, snow } = WINTER.price; return week < HARVEST.week ? early : week <= WINTER.weeks[0]! ? late : snow; };

/** The weeks of dues still felt, a week later. Fair ones let everybody forget. */
export function feltAfter(felt: number, dues: DuesId): number {
  const { heavy, light } = DUES.remembers;
  if (dues === 'heavy') return Math.max(-heavy, Math.min(0, felt) - 1);
  if (dues === 'light') return Math.min(light, felt + 1);
  return felt - Math.sign(felt);
}
