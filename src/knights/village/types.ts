// src/knights/village/types.ts — the working village as plain data. Nothing here draws or saves.
import type { StatId } from '../../art/knights/roster';
import type { BuildingId } from '../../art/knights/village/catalogue';

export interface Cell { x: number; y: number }

/** The ground. One character a tile: '.' can be built on, '=' and '#' are the town's roads, and anything else is country, which the town's rules leave alone. */
export interface Land { w: number; h: number; rows: readonly string[] }

export interface Placed { uid: number; id: BuildingId; gx: number; gy: number }

export type Stats = Record<StatId, number>;

/**
 * What one visit hands over. Rest is energy, out of 100. Buildings give lessons, and enough lessons in one
 * stat make a point of it, so `stats` only appears on a visit that finished one.
 */
export interface Gains { lessons?: Partial<Stats>; stats?: Partial<Stats>; coins?: number; rest?: number }

/** What a neighbour changes about a building. */
export interface Effect extends Gains {
  /** More knights at once. */
  places?: number;
  /** Share of the visit's time saved: 0.2 is a fifth. */
  quicker?: number;
  /** Multiplies how often knights pick it. */
  appeal?: number;
}

/** Something that changes one kind of building without being a neighbour: whoever has moved in there. */
export interface Quirk { id: BuildingId; name: string; effect: Effect }
/** A building nobody can use for now, and why. */
export interface Shut { uid: number; why: string }

/** A building somebody from the land runs this week, so no knight has to. `visits` is what a week of theirs pays, in visits. */
export interface Run { uid: number; by: string; visits: number }

export type Doing =
  | { kind: 'idle'; left: number }
  /** `to` is a building's uid, or null for a wander. `route` is the tiles still to cross. */
  | { kind: 'walk'; to: number | null; route: Cell[] }
  | { kind: 'use'; at: number; left: number; total: number };

/** Someone who lives by the village's rules. `id` is the caller's own, so a real roster can use it. */
export interface Resident {
  id: string;
  /** Tile coordinates; a whole number is the middle of that tile. */
  x: number; y: number;
  stats: Stats;
  /** As far as each stat can go. Without it they all stop at VILLAGE.statCap. */
  ceilings?: Stats;
  /** Lessons towards the next point in each stat. */
  practice: Partial<Stats>;
  /** Lessons taken since dawn. */
  lessons: number;
  /** How much of each lesson sinks in: 1 if not given, and 0 for someone who won't train at all. */
  pace?: number;
  energy: number;
  doing: Doing;
  /** The building they used last, so they don't walk straight back in. */
  last: number | null;
}

export interface Village {
  /** Steps since the start. */
  tick: number;
  /** The random number state, carried so the same village always goes the same way. */
  rng: number;
  coins: number;
  land: Land;
  /** Replaced, never edited in place: the worked-out map is remembered against this array. */
  buildings: readonly Placed[];
  nextUid: number;
  quirks?: readonly Quirk[];
  shut?: readonly Shut[];
  runs?: readonly Run[];
  /** What a building costs, of its usual price, while somebody is cutting the timber for you. */
  cut?: number;
  residents: Resident[];
  /** Since dawn. */
  today: { coins: number; stats: number };
}

export type VillageEvent =
  | { kind: 'arrive'; resident: string; building: number }
  /** They got there and every place was taken. */
  | { kind: 'full'; resident: string; building: number }
  | { kind: 'leave'; resident: string; building: number; gains: Gains }
  | { kind: 'dawn'; day: number; coins: number; yesterday: { coins: number; stats: number } };
