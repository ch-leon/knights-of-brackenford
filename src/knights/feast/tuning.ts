// src/knights/feast/tuning.ts — every number at the table, and what moving it does. All first guesses.
// tests/knights/feastBots.ts prints what a careless and a careful table come to.
import type { Feeling } from '../bonds';
import type { SpreadId } from './content';

export const FEAST = {
  chairs: 8,
  /** Fewer than this is just supper. */
  fewest: 4,
  /** What each thing beside you is worth to your evening. Likes and dislikes are one each way. */
  ties: { friends: 1, rivals: -1, notSpeaking: -2 } satisfies Record<Feeling, number>,
  /** What a good or bad evening does, by how good or bad it was, one or two. More than two counts as two. */
  lord: [1, 2],
  /** The liege's favour, out of 100. Obeying a decree all season is worth 8. */
  liege: [4, 8],
  /** Crowns a happy lodger leaves under the plate, and what a cross one breaks. */
  lodger: [10, 20],
  /** Experience for a happy knight. 10 is a point in a stat. A cross one learns nothing. */
  knight: [5, 10],
  /** How much of a happy guest's renown a cross one takes away again. */
  grumble: 0.5,
} as const;

export interface Spread {
  cost: number;
  /** For a full table that all go home happy. Each happy guest brings an eighth of it. */
  renown: number;
  /** Neighbours in a feud with you will come for this. */
  feuding: boolean;
  /** So will your liege. */
  liege: boolean;
  /** Points back for anybody having a bad evening. */
  sweetens: number;
}
export const SPREADS: Readonly<Record<SpreadId, Spread>> = {
  soup: { cost: 60, renown: 6, feuding: false, liege: false, sweetens: 0 },
  roast: { cost: 220, renown: 16, feuding: true, liege: false, sweetens: 0 },
  works: { cost: 600, renown: 36, feuding: true, liege: true, sweetens: 0 },
  pudding: { cost: 1300, renown: 60, feuding: true, liege: true, sweetens: 1 },
};
