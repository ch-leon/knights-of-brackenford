// src/knights/keep/types.ts — the rooms as plain data, so a save can hold them.
import type { HasHouse } from '../house';
import type { CompetitionId } from '../tourney';
import type { RoomId } from './content';

export interface Keep {
  /** What is behind each door, first door first. Never more than KEEP.spaces. */
  rooms: readonly RoomId[];
  /** Rooms ever put in, pulled down ones too. The builders remember, and charge for it. */
  built: number;
  /** The season the cheese last paid the wages, or 0. */
  cheese: number;
  /** Every kind of competition with a cup on the trophy room's shelf. */
  cups: readonly CompetitionId[];
}
export interface HasKeep extends HasHouse { keep: Keep }

/** How the house did in one competition: its best place. */
export interface Rode { competition: CompetitionId; place: number }
