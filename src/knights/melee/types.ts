// src/knights/melee/types.ts — the words the melee is written in. Plain data: no DOM, no art, no dice.
import type { StatId } from '../../art/knights/roster';
import type { Side } from '../../match/joust';
import type { Order } from '../people';

export type { Side };

export const TEAM = 4;

/** Where you stand a knight before it starts. */
export const POSTS = ['front', 'flank', 'banner'] as const;
export type Post = (typeof POSTS)[number];

/** Where somebody can be. The two banners are called by whose they are. */
export type Place = 'front' | 'flank' | Side;

/** What you can shout. Two in a melee, and a third while a Commander is on their feet. */
export const SHOUTS = ['charge', 'shields', 'grab', 'up'] as const;
export type Shout = (typeof SHOUTS)[number];

/** All a melee needs to know about a knight. Anyone who can enter a competition fits. */
export interface Fighter { id: string; name: string; house: string; order: Order; stats: Readonly<Record<StatId, number>> }

export type Placing = readonly Post[];

export interface Man {
  who: Fighter;
  side: Side;
  post: Post;
  at: Place;
  /** How much fight is left in them. At nothing they are on the floor. */
  wind: number;
  full: number;
  /** What sort of day they are having, -1 to 1. Known before you place them. */
  form: number;
  /** They have already got back up on their own once. */
  secondWind: boolean;
  /** A Berserker who has floored somebody and is not coming back when asked nicely. */
  wild: boolean;
  /** How many people they have picked up. Only Clerics do. */
  tended: number;
  /** Rivals floored. */
  floored: number;
}

export interface Blow { by: string; on: string; kind: 'blow' | 'arrow'; landed: boolean; hurt: number; floored: boolean }
export interface Rise { id: string; why: 'second wind' | 'cleric' | 'shout'; by: string | null }

/** Everything that happened in one beat, in the order it should be shown. */
export interface Beat {
  number: number;
  shouts: Readonly<Record<Side, Shout | null>>;
  /** Up on a shout or a Cleric's hand, before anyone moves. */
  rises: readonly Rise[];
  moves: readonly { id: string; from: Place; to: Place }[];
  blows: readonly Blow[];
  /** Floored this beat, and up again on their own before it ended. */
  winds: readonly Rise[];
  /** Berserkers who went too far this beat. */
  wild: readonly string[];
  /** How far each side has got the other side's banner out of the ground, 0 to 1. */
  pull: Readonly<Record<Side, number>>;
  headline: string;
}

export type MeleeWonBy = 'banner' | 'last standing' | 'judges';
export interface MeleeVerdict { winner: Side; by: MeleeWonBy; text: string }

export interface Melee {
  readonly seed: number;
  /** Your four, then theirs. */
  readonly men: readonly Man[];
  readonly beats: readonly Beat[];
  readonly pull: Readonly<Record<Side, number>>;
  /** Shouts still being obeyed, and for how many more beats. */
  readonly heeding: Readonly<Record<Side, { shout: Shout; beats: number } | null>>;
  /** Null until it is decided. */
  readonly verdict: MeleeVerdict | null;
}
