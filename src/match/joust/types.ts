// src/match/joust/types.ts — the words the joust is written in. Plain data: no DOM, no art, no dice.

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

export interface Jouster { id: string; name: string; house: string; stats: Readonly<JoustStats> }

/** What a rider carries from one pass into the next. */
export interface Condition {
  /** Times their shield has been cracked. */
  cracks: number;
  /** Times they have spurred: the horse has less to give each time. */
  spurs: number;
}

/** The chance of each outcome for one lance. Adds up to 1. */
export type Odds = Readonly<Record<Outcome, number>>;

export interface Strike {
  side: Side;
  call: Call;
  odds: Odds;
  /** The die, 0 to 1. Low is bad: it is read up through the odds from a miss to an unhorsing. */
  roll: number;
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
