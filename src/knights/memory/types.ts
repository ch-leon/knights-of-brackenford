// src/knights/memory/types.ts — what one memory holds. Plain data only, so a save can hold it.
import type { HouseId } from '../../art/knights/palette';

/** What happened. Each has one row in tuning.ts, one line in words.ts, and one place in the game that writes it. */
export const FACT_KINDS = ['won', 'lost', 'leftOut', 'unpaid', 'letGo', 'sold', 'served', 'spent', 'wish', 'promised', 'kept', 'broke', 'couldnt', 'saw', 'granted', 'refused', 'unanswered', 'felt', 'heroLeft', 'stoodDown', 'followed', 'ranOut', 'noContract', 'underpaid', 'horseDied', 'horseRisked', 'rivalHorse', 'horseGiven', 'horseSold', 'worseGear', 'friendGone', 'foeGone', 'hungry', 'wintered', 'harvestSupper', 'wellKept', 'badlyKept', 'oldFoe'] as const;
export type FactKind = (typeof FACT_KINDS)[number];

/**
 * One side of it: people, and the house they belonged to on the day. With nobody named, it is the house
 * itself, which for yours means you. A person's id is theirs for life and says nothing about their house,
 * so somebody who moves keeps what happened to them under the old one.
 */
export interface Party { house: HouseId; people: readonly string[] }

/** A fact, never a feeling: "left out of the Grand" goes in, and "is angry about it" is worked out by whoever reads it. */
export interface Fact {
  /** Weeks since the start of the game (`turnOf`). */
  turn: number;
  what: FactKind;
  by: Party;
  to: Party;
  /** Anybody else in it: who went instead, or who did the buying. */
  other?: Party;
  /** The id of whatever it was about: a competition, or what they wished for. */
  about?: string;
  /** How much it mattered on the day, from -3 to 3 and never 0. */
  weight: number;
  /** What it did to the loyalty of whoever it was done to, for a kind where that is only known on the day. */
  points?: number;
  /** Everybody who knows, if it is a secret. Whoever did it always knows; whoever it was done to only does if they are here. Left out, the whole land knows. */
  knows?: readonly Party[];
}

export interface Memory {
  /** Oldest first. */
  facts: readonly Fact[];
  /** What to call everyone in them, by id, because some of them have left and nothing else remembers. */
  names: Readonly<Record<string, string>>;
}

/** Somebody to ask about: one person, or a house, which is whoever runs it and not everyone in it. */
export type Who = { person: string } | { house: HouseId };
