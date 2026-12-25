// src/knights/land/types.ts — who holds which land. It is kept on the house, as `house.land`.
import type { HouseId } from '../../art/knights/palette';
import type { PlotId } from '../../art/knights/village/plots';

export type { PlotGround, PlotId } from '../../art/knights/village/plots';
/** Whoever has a plot: nobody yet, your house, or a rival house. */
export type Holder = 'wild' | 'you' | HouseId;
/** Why a plot last changed hands. A new way of winning or losing land adds its own here, and its words in words.ts. */
export type LandWhy = 'start' | 'quest' | 'older';
export interface Holding { owner: Holder; /** The turn it became theirs, and how. A wild plot has neither. */ since?: number; why?: LandWhy }
export interface LandState {
  /** The twelve round your village. */
  plots: Readonly<Record<PlotId, Holding>>;
  /** How many plots each rival house has round its own. */
  away: Readonly<Partial<Record<HouseId, number>>>;
}
/** One plot changing hands. Leave `plot` out and the land picks: see `transfer`. */
export interface LandMove { from: Holder; to: Holder; why: LandWhy; plot?: PlotId }
