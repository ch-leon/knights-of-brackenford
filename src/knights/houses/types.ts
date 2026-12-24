// src/knights/houses/types.ts — the seven rival houses as plain data, so a save can hold all of it.
import type { HouseId } from '../../art/knights/palette';
import type { RivalHouse } from '../tourney/field';

/** What a house is trying to do this season. */
export const PLAN_IDS = ['build', 'glory', 'sell', 'again'] as const;
export type PlanId = (typeof PLAN_IDS)[number];

/** A house's own books. */
export interface Books {
  purse: number;
  plan: PlanId;
  /** Crowns won in competitions this season, and last. */
  won: number;
  lastWon: number;
  /** Where its squad stood among the seven as the season began. 1 is the best. */
  began: number;
}

/** What happened. `strongest` is a house whose squad has become the best of the seven, and `broke` is one that had to sell. */
export const MOVE_KINDS = ['sold', 'signed', 'fromYours', 'volunteer', 'renewed', 'free', 'left', 'broke', 'strongest', 'plan'] as const;
export type MoveKind = (typeof MOVE_KINDS)[number];

/** One thing a house did, for the Crier and the Rivals page. */
export interface Move {
  turn: number;
  what: MoveKind;
  /** Whose doing it was: whoever they ride for now, or the last house of somebody who has left. */
  house: HouseId;
  /** Where they came from, or who was the strongest before. */
  from?: HouseId;
  /** The rider it was about. */
  who?: { id: string; title: string };
  crowns?: number;
  plan?: PlanId;
  /** They had been waiting on your own hiring board. */
  board?: true;
}

/** Save it with the house. Always the same seven, in the same order. */
export interface HousesState {
  /** The season their riders were last brought up to. */
  season: number;
  houses: readonly RivalHouse[];
  books: Readonly<Partial<Record<HouseId, Books>>>;
  /** The last season of each rider's contract, by rider id. */
  until: Readonly<Record<string, number>>;
  /** Oldest first. */
  moves: readonly Move[];
}
