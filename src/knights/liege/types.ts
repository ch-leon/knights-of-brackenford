// src/knights/liege/types.ts — the liege as plain data, so a save can hold him. He would like that.
import type { HasHouse } from '../house';
import type { DecreeId } from './content';

export type Answer = 'obey' | 'ignore';

export interface Standing {
  id: DecreeId;
  season: number;
  /** The week it is read out. Until then he has said nothing, and nor should any screen. */
  from: number;
  /** The chance of a visit, fixed and shown on the day it was read out. */
  visitChance: number;
  /** Null until you answer. If the first week ends without one, that is a no. */
  answer: Answer | null;
  /** The week he came, once he has. When he is coming is never in here: that would be telling. */
  visited: number | null;
}

export interface LiegeState {
  /** 0 to 100. */
  favour: number;
  /** This season's decree. */
  decree: Standing;
  /** Decrees that are over, oldest first. */
  past: readonly (Standing & { favour: number })[];
}

export interface HasLiege extends HasHouse { liege: LiegeState }
