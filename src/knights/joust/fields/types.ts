// src/knights/joust/fields/types.ts — what a competition's field has to bring.
import type { Emblem } from '../../../art/knights/roster';
import type { Side } from '../../../match/joust';
import type { Prop } from '../../../art/knights/iso';
import type { Built, Houses, Piece } from './kit';

export interface Dressing {
  houses: Houses;
  emblems: Readonly<Record<Side, Emblem>>;
}
/** What the field reacts to. `fell` is the side of whoever is lying on the ground. */
export interface Mood { beat: 0 | 1; fell: Side | null }

/** What a fallen rider throws up: colours, and whether they are lying in water. */
export interface Landing {
  splash: readonly string[] | null;
  /** How far from the barrier they end up, in the film's units. */
  across: Readonly<Record<Side, number>>;
  /** How far below the lane they come to rest, in pixels, and whether it is wet. */
  drop: number;
  wet: boolean;
}

/** The same place seen side-on: a plainer picture, since the game itself is ridden in isometric. */
export interface SideLook {
  /** Two bands of ground, and the flecks in it. */
  turf: readonly [number, number];
  fleck: readonly number[];
  /** Nothing grows on a river. */
  flowers: boolean;
  /** Ridden after dark. */
  night?: boolean;
  /** The lanes: the middle, the lit edge, the dark edge and the grit. */
  lane: readonly [number, number, number];
  grit: readonly number[];
  /** What a rider lands in, from its rim inward. Nothing in particular if null. */
  hazard: readonly [number, number, number] | null;
  /** Covered stands, or people behind a fence of these colours. */
  crowd: 'stands' | readonly [dark: number, mid: number, light: number];
  /** Along the front of the crowd. x is from the middle, `up` off the ground. */
  props(beat: 0 | 1): readonly { prop: Prop; x: number; up?: number }[];
}

/** A painted field for one pair of houses. Pieces are asked for once per mood and kept. */
export interface Field {
  /** Tiled for ever behind everything. */
  surround(): HTMLCanvasElement;
  ground(): HTMLCanvasElement;
  tilt(d: Dressing): { art: Built; v: number };
  /** Flat on the ground, or too low to hide a rider: under everyone. */
  floor(d: Dressing, m: Mood): Piece[];
  /** Beyond the far lane. */
  far(d: Dressing, m: Mood): Piece[];
  /** Between us and the near lane. Kept low, or well off to the side. */
  near(d: Dressing, m: Mood): Piece[];
  landing: Landing;
  side: SideLook;
}
