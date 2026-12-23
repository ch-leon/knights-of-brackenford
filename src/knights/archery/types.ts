// src/knights/archery/types.ts — the words the Popinjay is written in. Plain data only, so a save can hold it.
import type { HouseId } from '../../art/knights/palette';

/** The one decision before each arrow: how far back to stand. Further off, a hit does more and is less likely. */
export const STANDS = ['near', 'middle', 'far'] as const;
export type Stand = (typeof STANDS)[number];

/** The three stats archery reads: aim, wind, and a steady hand when the parrot is nearly down. */
export interface ArcherStats { archery: number; strength: number; piety: number }
export interface Archer { id: string; name: string; house: HouseId; stats: Readonly<ArcherStats> }

export type ReasonKind = 'aim' | 'wind' | 'nerve' | 'luck';
/** One thing that shaped the shot, and whether it helped the archer. */
export interface Reason { kind: ReasonKind; helped: boolean; text: string }

export interface Shot {
  archer: string;
  stand: Stand;
  /** 0 is still, 3 is hats off. */
  wind: number;
  /** One good hit could have brought the parrot down, so Piety counted. */
  pressure: boolean;
  /** The chance it had of hitting. */
  chance: number;
  hit: boolean;
  /** Feathers knocked off. */
  feathers: number;
  headline: string;
  /** Why, two at most. */
  reasons: readonly Reason[];
}

export interface Turn {
  archer: Archer;
  /** Which of their arrows this is, from 1. */
  number: number;
  left: number;
  /** 0 to 3, shown before they choose. */
  wind: number;
  /** How good this company is on average, so an archer knows what they would be leaving the next one. */
  field: number;
  /** One good hit could end it, so Piety counts. */
  pressure: boolean;
  /** Their honest chance of a hit from each stand. */
  chances: Readonly<Record<Stand, number>>;
}

export interface Placing { id: string; place: number }
export interface Verdict {
  winner: string;
  /** `dusk` when it got too dark to go on and the feathers were counted. */
  by: 'parrot' | 'dusk';
  /** Everyone, best first. No two share a place. */
  places: readonly Placing[];
  text: string;
}

export interface Popinjay {
  readonly seed: number;
  /** In the order they take their turns, which is drawn. */
  readonly archers: readonly Archer[];
  /** Every arrow so far, in order. The rest is worked out from these. */
  readonly shots: readonly Shot[];
  /** Null until it is decided. */
  readonly verdict: Verdict | null;
}
