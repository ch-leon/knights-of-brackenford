// src/knights/bonds/tuning.ts — every number about friends and quarrels, and what moving it does.
import type { QuestKind } from '../quests/types';
import type { Feeling } from './types';

export const BONDS = {
  /**
   * Points of suitability a pair adds to a quest they are both on. Ten points is worth 20%. Not Speaking has to
   * cost more than the second knight brings (about 7 points on a search), or it would never change who you send.
   */
  quest: {
    friends: { search: 5, war: 5, court: 5, monster: 5 },
    // Racing each other is a help when there is something to hit, and no help at all with one map between two.
    rivals: { search: -4, war: 4, court: -4, monster: 4 },
    notSpeaking: { search: -10, war: -10, court: -10, monster: -10 },
  } satisfies Record<Feeling, Record<QuestKind, number>>,
  /** The chance that something comes of it. One new tie at most from any one event. */
  chance: {
    /** Two who did a quest together become friends. */
    questWon: 0.5,
    /** Two who failed one together each decide whose fault it was. */
    questLost: 0.4,
    /** One of yours won more than another at the same competition: rivals. */
    beaten: 0.4,
    /** Two of yours lost every joust at the same competition: friends. The judges were blind. */
    bothLost: 0.3,
    /** Each week, somebody at home takes somebody's pie. */
    pie: 0.1,
  },
  /** Weeks each lasts if nothing more happens. Friends last until something spoils it. */
  weeks: { rivals: 12, notSpeaking: 4 },
} as const;
