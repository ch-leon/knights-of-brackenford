// src/knights/neighbours/types.ts — the shapes the letters work in. The state is plain data, so a save can hold all of it.
import type { HouseId } from '../../art/knights/palette';
import type { HasHouse } from '../house';
import type { LetterId, NeighbourId } from './content';
import type { FEELINGS } from './tuning';

/** What sets a letter off: nothing much, beating you, losing to you, or how they feel about you. */
export const OCCASIONS = ['quiet', 'gloat', 'sulk', 'feud', 'friend'] as const;
export type Occasion = (typeof OCCASIONS)[number];
export type Feeling = (typeof FEELINGS)[number]['id'];

export interface Answer {
  /** What you write back. */
  say: string;
  /** What comes of it. */
  then: string;
  /** How far it moves their feeling. */
  feeling: number;
  crowns?: number;
  renown?: number;
  /** Your best knight goes to them, for the price in the letter. */
  sell?: true;
}

export interface Letter {
  from: NeighbourId;
  on: Occasion;
  /** Only once this one has been answered. */
  after?: string;
  /** They want to buy your best knight, so you need one to spare. */
  offer?: true;
  text: string;
  answers: readonly Answer[];
}

/** One rival house, and who writes its letters. */
export interface Neighbour { house: HouseId; who: NeighbourId; feeling: number }

/** The words a letter needs that are only known on the day. */
export type Details = Readonly<Partial<Record<'knight' | 'rider' | 'title' | 'price', string>>>;

/** A letter waiting on your table. */
export interface Post { letter: LetterId; house: HouseId; /** The turn it came. */ turn: number; details: Details; /** The knight they want to buy, and for how much. */ offer?: { knightId: string; crowns: number } }

/** How this week's jousts against one rival house went. Forgotten once the week is over: src/knights/rivals/ keeps the records. */
export interface Meeting { house: HouseId; youWon: boolean; knight: string; rider: string; title: string }

export interface NeighboursState {
  neighbours: readonly Neighbour[];
  /** Waiting for an answer, oldest first. */
  post: readonly Post[];
  /** This week only. */
  met: readonly Meeting[];
  /** The last time each letter came: when, and which answer it got. Null is none. */
  past: Readonly<Partial<Record<LetterId, { turn: number; answer: number | null }>>>;
}

export interface HasNeighbours extends HasHouse { neighbours: NeighboursState }
