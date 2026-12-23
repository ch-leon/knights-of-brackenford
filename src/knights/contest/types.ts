// src/knights/contest/types.ts — the shapes the odd contests work in. Plain data: no DOM, no art.
import type { StatId } from '../../art/knights/roster';
import type { ContestId } from './content';

/** The three things you can do each round, from careful to daft. What they are called is up to the contest. */
export const MOVES = ['safe', 'solid', 'bold'] as const;
export type Move = (typeof MOVES)[number];

export interface Contender { id: string; name: string; stats: Readonly<Record<StatId, number>> }

/** How one rider stands: their score, how close to trouble they are, and whether they are out of it. */
export interface Standing { score: number; strain: number; out: boolean; last: Move | null }

/** A move as it looks before you make it. What it says is exactly what is rolled. */
export interface Prospect {
  move: Move;
  stat: StatId;
  /** The chance it goes wrong. */
  risk: number;
  /** Least and most it can score if it goes right. */
  gain: readonly [least: number, most: number];
  /** What it does to the strain. */
  strain: number;
}

export interface Turn { id: string; move: Move; risk: number; mishap: boolean; gained: number; line: string }
/** One round: what was special about it, and what everybody did. */
export interface Round { omen: number; turns: readonly Turn[] }

export interface Contest {
  readonly id: ContestId;
  readonly seed: number;
  readonly riders: readonly Contender[];
  readonly standings: Readonly<Record<string, Standing>>;
  readonly rounds: readonly Round[];
}
