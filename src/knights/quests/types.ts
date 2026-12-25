// src/knights/quests/types.ts — the shapes the quest rules work in. Plain data only, so a save can hold it later.
import type { FindId } from '../armoury/finds';
import type { GearId, StatId } from '../../art/knights/roster';
import type { Bond } from '../bonds';
import type { QuestId } from './content';

export const QUEST_KINDS = ['search', 'war', 'court', 'monster'] as const;
export type QuestKind = (typeof QUEST_KINDS)[number];
/** Who is asking. */
export type QuestSource = 'liege' | 'villager' | 'event';

/** The two ways a quest can end. */
export type Ending = 'success' | 'failure';

/** All the rules need to know about a knight. The house's own list is passed in, never kept here. */
export interface QuestKnight { id: string; name: string; stats: Readonly<Record<StatId, number>>; /** Ids into people/traits.ts. */ traits?: readonly string[]; /** Whom they feel strongly about. It only counts if that knight goes too. */ bond?: Bond }

/** How much a quest pays. Every field counts things; what the gear is called and who the patron is come from content.ts. */
export interface Pay { coins: number; renown: number; gear: number; land: number; patron: number; knight: number }

/** A piece of gear brought home. `like` is the sort of thing it is, for its picture. */
export interface GearFind { name: string; like: GearId; /** Which of the armoury's finds it is. */ find: FindId }

/** One thing in a reward, ready to show. */
export type RewardItem =
  | { kind: 'coins'; amount: number }
  | { kind: 'renown'; amount: number }
  | { kind: 'land'; amount: number }
  | { kind: 'knight'; amount: number }
  | { kind: 'gear'; amount: number; gear: GearFind }
  | { kind: 'patron'; amount: number; patron: string };

/** A quest on the board. It can be answered up to and including `lastWeek`. */
export interface Offer { id: string; questId: QuestId; since: number; lastWeek: number }

/** What you told them halfway (road.ts). */
export type RoadAnswer = 'push' | 'safe';

/** Knights who are out. `chance` is the one last shown, when they left or when you answered their letter, and the one rolled. */
export interface Expedition {
  offer: Offer;
  /** Best suited first: the first of them leads. */
  party: readonly { id: string; name: string; /** Weeks hurt if it fails, when their traits make it more or less than the quest's own. */ hurtWeeks?: number }[];
  chance: number;
  /** Crowns on top of what the quest pays, for a party with a nose for it. */
  extraCoins?: number;
  leftWeek: number;
  /** The first week they are home again. */
  backWeek: number;
  answer?: RoadAnswer;
  /** Called home: no ending, no pay and no hurts. */
  called?: boolean;
}

/** Everything the quests have brought in so far. The main game will pay these into its own books. */
export interface Purse { coins: number; renown: number; land: number; gear: readonly GearFind[]; patrons: readonly string[]; knights: number }

/** How a story stands. Kept under its first part. */
export interface StoryMemory {
  /** Times it has been played to an end. */
  told: number;
  /** The last part finished. Null once the story is over, until it starts again. */
  last: { questId: QuestId; ending: Ending; week: number; names: readonly string[] } | null;
}

export type News =
  | { kind: 'arrived' | 'lapsed'; questId: QuestId }
  | {
    kind: 'returned'; questId: QuestId; party: Expedition['party']; success: boolean; chance: number; story: string;
    /** Empty after a failure. */
    reward: readonly RewardItem[];
    /** Weeks in the infirmary, 0 after a success. A knight in `party` with their own number goes by that. */
    hurtWeeks: number;
    /** The story isn't over: another part will turn up. */
    more?: boolean;
  }
  | { kind: 'recalled'; questId: QuestId; party: Expedition['party'] }
  | { kind: 'tourney'; week: number; rode: readonly string[]; missed: readonly string[]; coins: number; renown: number };

export interface QuestState {
  seed: number;
  week: number;
  offers: readonly Offer[];
  out: readonly Expedition[];
  /** Hurt knights, and the first week each is fit again. */
  hurt: Readonly<Record<string, number>>;
  /** Quests seen lately, and the first week each may turn up again. */
  resting: Readonly<Partial<Record<QuestId, number>>>;
  /** Stories that have been started, by their first part. */
  stories: Readonly<Partial<Record<QuestId, StoryMemory>>>;
  purse: Purse;
  /** What happened as this week began. Replaced every week. */
  news: readonly News[];
}
