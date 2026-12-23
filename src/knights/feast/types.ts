// src/knights/feast/types.ts — a feast as plain data, so a save can hold one half laid.
import type { Feeling } from '../bonds';
import type { MannerId, SpreadId } from './content';

/** Somebody who could sit down. Knights, neighbours, lodgers and your liege all look the same to the table. */
export interface Guest {
  /** "knight:torra", "lord:soup", "lodger:dragon" or "liege". */
  id: string;
  /** In the middle of a sentence: "Torra", "the dragon". */
  name: string;
  manner: MannerId;
  likes: MannerId;
  dislikes: MannerId;
  /** Two knights who are Not Speaking make it up with one of these sat between them. */
  peace?: true;
  /** Only for your own. */
  knightId?: string;
}
export type Seats = readonly (Guest | null)[];

/** Why somebody is having a good or a bad evening. */
export interface Reason { other: Guest; why: 'likes' | 'dislikes' | Feeling; points: number }
export interface Sitting { guest: Guest; /** Above nothing is a good evening, below is a bad one. */ points: number; reasons: readonly Reason[] }

export interface Beat { /** Whose face goes beside it. */ guest: string | null; text: string; tone: 'good' | 'bad' | null; /** What it came to: "+1 with Lord Fabian Lull". */ came?: string }
export interface Report { season: number; week: number; spread: SpreadId; beats: readonly Beat[]; seated: number; happy: number; cross: number; renown: number }
export interface FeastState {
  /** The table as it is being laid. */
  spread: SpreadId | null;
  /** Guest ids, one for each chair. */
  seats: readonly (string | null)[];
  /** The last one held. */
  last: Report | null;
}
