// src/knights/crier/types.ts — what the Crier reads, and what it prints. Plain data only, so a save can hold an edition.
import type { Competition } from '../tourney';
import type { News } from '../quests';

/** One line of the house's week, as src/knights/house writes them. Only the parts the Crier reads. */
export interface WeekLine { what: string; text: string; crowns?: number; renown?: number; knightId?: string; weeks?: number; at?: string }
interface Change { from: number; to: number }

/** The parts of the house the Crier reads. A whole `HouseState` fits as it is. */
export interface CrierHouse {
  seed: number;
  name: string;
  /** Wages still unpaid. */
  owed: number;
  knights: readonly { id: string; name: string; title: string }[];
  /** The week just gone. Nothing is printed before there has been one. */
  lastWeek: { season: number; week: number; crowns: Change; renown: Change; lines: readonly WeekLine[] } | null;
}

export interface CrierWeek {
  /** The house after `endWeek()`. */
  house: CrierHouse;
  /** The competitions your knights entered that week, finished. Unfinished ones are left out of the paper. */
  competitions?: readonly Competition[];
  /** `quests.news` after `endWeek()`. */
  quests?: readonly News[];
  /** What the other houses have been up to, a line or two, already written. */
  elsewhere?: readonly string[];
  /** Earlier editions, oldest first, so the paper doesn't repeat itself. The last few are enough. */
  back?: readonly Edition[];
}

export const STORY_KINDS = [
  'win', 'houseWin', 'fall', 'runnerUp', 'ownSide', 'held', 'unhorsing', 'houseLoss', 'loss',
  'horse', 'questWon', 'questLost', 'unpaid', 'feast', 'joined', 'left', 'retired', 'retiring', 'raise', 'fit', 'quiet',
] as const;
export type StoryKind = (typeof STORY_KINDS)[number];

export interface Story {
  kind: StoryKind;
  /** Which line in content.ts it was. */
  line: string;
  /** In sentence case. A page that wants capitals should use CSS, so a screen reader still reads words. */
  headline: string;
  /** The sentence or two under it. */
  under: string;
  /** Whose portrait goes beside it, if they still live here. */
  knightId: string | null;
  /** The quest's own account of itself, for a tap. */
  report?: string;
}

export interface Edition {
  /** "s1-w4": one a week. */
  id: string;
  season: number;
  week: number;
  lead: Story;
  /** Smaller stories, best first. Often none. */
  others: readonly Story[];
  /** "Comings and goings": what the rival houses did. Missing when they did nothing worth printing. */
  elsewhere?: readonly string[];
  /** What the week did to the purse and the name of the house. */
  crowns: Change;
  renown: Change;
  /** Which small ads, by their key in content.ts, and what they say. */
  ads: readonly { id: string; text: string }[];
}
