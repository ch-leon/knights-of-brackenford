// src/knights/tourney/types.ts — the shapes the competitions work in. Plain data only, so a save can hold it.
import type { StyleId } from '../rivals/styles';
import type { Kit, Piece, Slot } from '../../match/joust';
import type { HouseId } from '../../art/knights/palette';
import type { StatId } from '../../art/knights/roster';
import type { Order, Way, Ways } from '../people';
import type { CompetitionId } from './content';
import type { Legs } from './legs';
import type { TwistId } from './twists';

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
  /** How they lean when they choose their own calls. Only the riders of the seven rival houses have one. */
  style?: StyleId;
  /** How tired they turned up, if they were tired enough to matter. It is already off their stats: see legs.ts. */
  legs?: Legs;
  /** What they ride with. Only the joust reads it, and only when both riders have some. See src/knights/armoury/. */
  kit?: Kit;
  /** The one other thing they packed, to swap in between two jousts. */
  spare?: Spare;
}
/** One thing out of a kit, on its own. */
export interface Spare { slot: Slot; piece: Piece }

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
/** What one joust did to what a rider brought. A tent can put a shield right for the day; this is what the house pays for. */
export interface Toll {
  /** Lances broken on somebody. */
  lances: number;
  /** The shield was in two pieces by the end. */
  split?: true;
  /** The saddle stopped a fall. */
  held?: true;
  /** The armour took a bad hit, or the ground. */
  dented?: true;
}
/** The jobs there is time for between two jousts: one of them. `swap` is for a rider who packed a spare. See tent.ts. */
export type TentJob = 'mend' | 'rest' | 'calm' | 'spy' | 'swap';

/** One competition on the season's calendar. Its field and its dice are fixed the day it is announced. */
export interface Offer {
  id: string;
  competition: CompetitionId;
  season: number;
  week: number;
  seed: number;
  /** The twist of the day, if it has one. See twists.ts. */
  twist?: TwistId;
  /** Held at your own place: what it is called there, and what it pays. Read it through offer.ts. */
  hosted?: HostedTerms;
}
export interface HostedTerms { title: string; pitch: string; level: number; prizes: readonly Prize[] }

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
  /** The state each rider left in, by rider. Anyone not here left as good as new. */
  worn?: Readonly<Record<string, Wear>>;
  /** What it did to their things, by rider. Only for jousts ridden with some. */
  toll?: Readonly<Record<string, Toll>>;
  /** Who swapped their spare in just before it. They keep it on until they swap again. */
  swapped?: string;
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
  /** The job you chose for your knight before the joust being ridden now. Without one, their squire chooses. */
  tent?: Readonly<{ knight: string; job: TentJob }>;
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
