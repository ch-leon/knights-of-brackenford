// src/knights/tourney/types.ts — the shapes the competitions work in. Plain data only, so a save can hold it.
import type { HouseId } from '../../art/knights/palette';
import type { StatId } from '../../art/knights/roster';
import type { Call, WonBy } from '../../match/joust';
import type { Move } from '../contest';
import type { Order } from '../people';
import type { CompetitionId } from './content';

/** How a competition is run. The jousting ones are a few lines each in shapes.ts; `contest` is src/knights/contest/. */
export const SHAPES = ['knockout', 'duel', 'house', 'table', 'bridge', 'contest'] as const;
export type Shape = (typeof SHAPES)[number];
export type JoustShape = Exclude<Shape, 'contest'>;

/** All a competition needs to know about a rider, yours or anyone's. */
export interface Entrant {
  id: string;
  name: string;
  house: HouseId;
  order: Order;
  stats: Readonly<Record<StatId, number>>;
  /** Ids into people/traits.ts. The joust reads the ones in people/joustTraits.ts. */
  traits?: readonly string[];
}

export interface Prize {
  /** Paid to anyone who finishes here or better, unless a better prize got there first. */
  place: number;
  /** What it was for: "Won it", "Held off three". */
  for: string;
  crowns: number;
  renown: number;
}

/** What a joust takes out of a rider's kit. */
export interface Wear {
  /** Cracks in the shield. */
  cracks: number;
  /** Times the horse has been spurred since it was last rested. */
  spurs: number;
}
/** The jobs there is time for between two jousts: one of them. See tent.ts. */
export type TentJob = 'mend' | 'rest' | 'calm' | 'spy';

/** One competition on the season's calendar. Its field and its dice are fixed the day it is announced. */
export interface Offer { id: string; competition: CompetitionId; season: number; week: number; seed: number }

export interface Bout {
  /** "Semi-final", "Third challenger". */
  label: string;
  left: string;
  right: string;
  winner: string;
  by: WonBy;
  score: Readonly<{ left: number; right: number }>;
  /** Who came off their horse, if anyone did. */
  fallen: string | null;
  /** What each rider has spent so far today of anything that only works so often, by rider: "the first fall of the day". */
  used?: Readonly<Record<string, readonly string[]>>;
  /** The state each rider left in, by rider. Anyone not here left as good as new. */
  worn?: Readonly<Record<string, Wear>>;
}

/** A competition being ridden. Saving this, before each pass plays, is all it takes to pick it up again. */
export interface Competition {
  offer: Offer;
  /** Everyone riding, in the order of the draw. */
  entrants: readonly Entrant[];
  /** Which of them are yours. */
  mine: readonly string[];
  /** Finished jousts, in order. Always empty in an odd contest. */
  bouts: readonly Bout[];
  /** Your calls so far in the joust being ridden now. */
  calls: readonly Call[];
  /** The job you chose for your knight before the joust being ridden now. Without one, their squire chooses. */
  tent?: Readonly<{ knight: string; job: TentJob }>;
  /** Your knight's moves so far in an odd contest, one a round. */
  moves: readonly Move[];
}

export interface Standing { id: string; place: number }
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
  /** Your knights only, best first. */
  finishes: readonly { knightId: string; place: number; for: string }[];
}
