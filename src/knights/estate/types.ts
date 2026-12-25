// src/knights/estate/types.ts — the dues and the grain store. Plain data, saved as `estate`.
import type { FamilyId } from '../families';

export const DUES_IDS = ['light', 'fair', 'heavy'] as const;
export type DuesId = (typeof DUES_IDS)[number];
export const WEATHER_IDS = ['wet', 'usual', 'golden'] as const;
export type WeatherId = (typeof WEATHER_IDS)[number];

/** Where a harvest came from, in sacks. */
export interface Harvest { plots: number; hands: number; town: number; weather: WeatherId; /** Everything together, once the weather has had its say. */ sacks: number }

export interface EstateState {
  dues: DuesId;
  /** The season they were last changed in, or 0. Once a season is all anybody will stand. */
  changed: number;
  /** Weeks of heavy dues still felt, below nothing, or of light ones, above it. */
  felt: number;
  /** Sacks in the barn. */
  store: number;
  /** The last harvest, and the season it came in. */
  harvest: (Harvest & { season: number }) | null;
  /** The last season the store ran out, and the last one that had a harvest supper. */
  short: number;
  supper: number;
  /** Families who have told you they will go, and the turn they did. */
  warned: Readonly<Partial<Record<FamilyId, number>>>;
}
