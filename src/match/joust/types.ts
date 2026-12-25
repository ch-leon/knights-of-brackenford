// src/match/joust/types.ts — the words the joust is written in. Plain data: no DOM, no art, no dice.
import type { Effect, Fired } from './effects';
import type { Kit } from './kit';

export const SIDES = ['left', 'right'] as const;
export type Side = (typeof SIDES)[number];
export const other = (side: Side): Side => (side === 'left' ? 'right' : 'left');

/** The one decision before each charge: a lance aim, a shield set, or a spur (bible section 9). */
export const CALLS = ['high', 'brace', 'spur'] as const;
export type Call = (typeof CALLS)[number];

/** What one lance did, worst to best. */
export const OUTCOMES = ['miss', 'glance', 'shatter', 'crack', 'unhorse'] as const;
export type Outcome = (typeof OUTCOMES)[number];

/** The five stats a joust reads. Nerve is the chibi sheet's Piety: it counts when the pressure is on. */
export interface JoustStats { strength: number; speed: number; defense: number; melee: number; nerve: number }

export interface Jouster {
  id: string;
  name: string;
  house: string;
  stats: Readonly<JoustStats>;
  /** The rules they bend: traits, a horse, the day's twist, all in one list. See effects.ts. */
  effects?: readonly Effect[];
  /** What they ride with. Without one, gear has no part in it. See kit.ts. */
  kit?: Kit;
  /** The state they ride in with, if not fresh: usually `condition` from their last joust. */
  start?: Readonly<Partial<Condition>>;
}

/** What a rider carries from one pass into the next. */
export interface Condition {
  /** Times their shield has been cracked. */
  cracks: number;
  /** Times they have spurred: the horse has less to give each time. */
  spurs: number;
  /** Times they have been hurt without the armour for it, and falls their saddle has stopped. Both only with a kit. */
  hurt?: number;
  held?: number;
  /** The id of each effect with limited uses that has been spent, once a time. */
  used?: readonly string[];
}

/** The chance of each outcome for one lance. Adds up to 1. */
export type Odds = Readonly<Record<Outcome, number>>;

export interface Strike {
  side: Side;
  call: Call;
  odds: Odds;
  /** The die, 0 to 1. Low is bad: it is read up through the odds from a miss to an unhorsing. */
  roll: number;
  /** What the die says, unless an effect or a double fall changed it. */
  outcome: Outcome;
  points: number;
}

export type ReasonKind = 'call' | 'strength' | 'aim' | 'guard' | 'pace' | 'nerve' | 'shield' | 'horse' | 'luck';
/** One thing that shaped the pass, and who it helped (null when it helped neither). */
export interface Reason { kind: ReasonKind; favours: Side | null; text: string }

export interface PassResult {
  /** 1, 2, 3, then 4 and up in sudden death. */
  number: number;
  suddenDeath: boolean;
  calls: Readonly<Record<Side, Call>>;
  strikes: Readonly<Record<Side, Strike>>;
  /** The better of the two strikes: what the crowd remembers. */
  outcome: Outcome;
  /** Who had the better of it, or null if it was even. */
  edge: Side | null;
  /** Who came off their horse. Never both. */
  fallen: Side | null;
  /** The match score once this pass is counted. */
  score: Readonly<Record<Side, number>>;
  headline: string;
  /** Why it went that way, three at most. The calls always come first. */
  reasons: readonly Reason[];
  /** The effects that changed this pass, for the pop-ups. Empty when none did. */
  fired: readonly Fired[];
  /** Whoever stayed on only because of their saddle. */
  held?: readonly Side[];
  /** The id of what each rider asked for, if anyone did: a signature move. */
  asked?: Readonly<Partial<Record<Side, string>>>;
}

export type WonBy = 'unhorsing' | 'points' | 'sudden death' | 'judges';
export interface Verdict { winner: Side; by: WonBy; text: string }

export interface JoustMatch {
  readonly seed: number;
  readonly riders: Readonly<Record<Side, Jouster>>;
  readonly condition: Readonly<Record<Side, Condition>>;
  readonly passes: readonly PassResult[];
  readonly score: Readonly<Record<Side, number>>;
  /** Null until the match is decided. */
  readonly verdict: Verdict | null;
}
