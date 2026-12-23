// src/knights/tourney/types.ts — the shapes the competitions work in. Plain data only, so a save can hold it.
import type { HouseId } from '../../art/knights/palette';
import type { StatId } from '../../art/knights/roster';
import type { Order, Way, Ways } from '../people';
import type { CompetitionId } from './content';

/** How a competition is run: who meets whom. All but `contest` are bouts of two, a few lines each in shapes.ts. A `contest` is one bout with everybody in it. */
export const SHAPES = ['knockout', 'duel', 'house', 'table', 'bridge', 'contest'] as const;
export type Shape = (typeof SHAPES)[number];
export type PairShape = Exclude<Shape, 'contest'>;

/** All a competition needs to know about a rider, yours or anyone's. */
export interface Entrant {
  id: string;
  name: string;
  house: HouseId;
  order: Order;
  stats: Readonly<Record<StatId, number>>;
  /** Ids into people/traits.ts. The joust reads the ones in people/joustTraits.ts. */
  traits?: readonly string[];
  /** The id of their signature move in people/moves.ts, if they have earned one. */
  move?: string;
}

export interface Prize {
  /** Paid to anyone who finishes here or better, unless a better prize got there first. */
  place: number;
  /** What it was for: "Won it", "Held off three". */
  for: string;
  crowns: number;
  renown: number;
}

/** One competition on the season's calendar. Its field and its dice are fixed the day it is announced. */
export interface Offer { id: string; competition: CompetitionId; season: number; week: number; seed: number }

export interface Bout {
  /** "Semi-final", "Third challenger". */
  label: string;
  left: string;
  right: string;
  winner: string;
  /** How it was won, in the sport's own words. */
  by: string;
  score: Readonly<{ left: number; right: number }>;
  /** Who came off worst, if anyone did. In a joust, off their horse. */
  fallen: string | null;
  /** How the winner did it, which is what earns a signature move. */
  way?: Way;
  /** What each rider has spent so far today of anything that only works so often, by rider: "the first fall of the day". */
  used?: Readonly<Record<string, readonly string[]>>;
}

/** A competition being ridden. Saving this, before each pass plays, is all it takes to pick it up again. */
export interface Competition {
  offer: Offer;
  /** Everyone riding, in the order of the draw. */
  entrants: readonly Entrant[];
  /** Which of them are yours. */
  mine: readonly string[];
  /** Finished bouts, in order. Always empty in a `contest`, which is played again from its calls. */
  bouts: readonly Bout[];
  /** Your calls so far in the bout being played now. Which ones there are is up to the sport; in a joust, one can carry the move spent on it: `high+long-goodbye`. */
  calls: readonly string[];
}

export interface Standing { id: string; place: number }
/** Jousts only: other sports leave it at nought. */
export interface JoustRecord { ridden: number; won: number; unhorsings: number }

/** What a finished competition hands the house, to be applied once. The entry fee was paid on the way in. */
export interface CompetitionResult {
  /** The offer's id: the same competition always has the same one. */
  id: string;
  competition: CompetitionId;
  week: number;
  crowns: number;
  renown: number;
  xp: Readonly<Record<string, number>>;
  hurts: readonly { knightId: string; weeks: number }[];
  record: Readonly<Record<string, JoustRecord>>;
  /** How each of your knights and the named rivals won their jousts here. Add it up for each with `addWays`. */
  ways: Readonly<Record<string, Ways>>;
  /** Your knights only, best first. */
  finishes: readonly { knightId: string; place: number; for: string }[];
}
