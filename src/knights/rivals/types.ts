// src/knights/rivals/types.ts — what is remembered about each rival. Plain data only, so a save can hold it.
import type { HouseId } from '../../art/knights/palette';

/** 0 is strangers, and 3 is the sort of thing people write songs about. */
export type FeudLevel = 0 | 1 | 2 | 3;

/** Every joust between one rival and any of your knights. */
export interface RivalRecord {
  /** All career: how often you have met, and how many of those your knights won. */
  met: number;
  won: number;
  /** The same, this season. */
  metNow: number;
  wonNow: number;
  /** Bad blood. It decides the feud level, and cools between seasons. */
  heat: number;
  /** They have beaten you, and you haven't settled it. */
  owed: boolean;
  /** Feuds you have settled with them. */
  settled: number;
  /** They have hung up their lance, and this is the house they did it in. */
  retired?: HouseId;
  /** Jousts against them while they rode for somebody else, by house. They are part of `met` and `won`. */
  before?: Readonly<Partial<Record<HouseId, { met: number; won: number }>>>;
  /** When you last met, whether your knight won it, and whether the rival ended it in the mud. */
  last: { season: number; week: number; won?: boolean; fell?: boolean };
}

/** The house's memory. Save it with the house. */
export interface RivalLedger {
  season: number;
  /** By rival id. Nobody is in here until you have met them. */
  rivals: Readonly<Record<string, RivalRecord>>;
  /** This season's competitions already written down, so none counts twice. */
  noted: readonly string[];
}

/** Something worth telling the player after a competition. */
export interface RivalNews {
  /** The last two are about the Masked Stranger, whose `rivalId` is `stranger`. */
  kind: 'grew' | 'settled' | 'clue' | 'unmasked';
  rivalId: string;
  /** The feud's new level or, if it was settled, the level it had reached. */
  feud: FeudLevel;
  line: string;
  /** Extra renown for settling it, on top of the prize. */
  renown: number;
}
