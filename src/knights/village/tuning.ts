// src/knights/village/tuning.ts — every number in the village, and nothing else.
//
// All of it is a first proposal (bible section 8 has no prices yet). Change a number here and the
// rules, the Build tray and the tests all follow. Times are seconds at 1×.
import type { BuildingId, Group } from '../../art/knights/village/catalogue';
import type { Effect, Gains } from './types';

export const VILLAGE = {
  ticksPerSecond: 10,
  daySeconds: 60,
  startCoins: 400,
  /** The keep hands this over every dawn, so an empty purse is never the end. */
  dawnCoins: 40,
  /** Share of the price back when a building comes down. Moving one is free. */
  refund: 0.5,
  /** Grass tiles a footpath may cross between a road and a door. */
  maxFootpath: 2,
  /** Empty tiles allowed between two buildings that still count as neighbours. 0 means touching. */
  neighbourGap: 0,
  /** Energy of a knight who has just joined, mended or come home. */
  homeEnergy: 80,
  /** Tiles a second, plus this much for each point of Speed. */
  walkBase: 1.1,
  walkPerSpeed: 0.006,
  /** Stats stop here, unless whoever is training has a lower ceiling of their own. */
  statCap: 99,
  /** Lessons in one stat that make a point of it. Fewer trains faster. */
  lessonsPerPoint: 2,
  /** The most lessons a knight can take in a day, so a town full of yards can't finish anyone in a season. A day here is a week in the house. */
  lessonsPerDay: 6,
} as const;

/** How a knight chooses where to go. Each building's chance is these multiplied together. */
export const CHOICE = {
  /** Seconds they stand about between jobs, shortest and longest. */
  pause: [0.4, 1.6],
  /** Energy got back by each of those pauses. */
  pauseRest: 2,
  /** Below this much energy, places to rest start to pull. */
  tiredBelow: 65,
  restWhenFresh: 0.2,
  restWhenTired: 5,
  /** Resting appeals less once there is less than this much energy to get back. */
  restRoom: 40,
  /** And nobody lies down for less than this. */
  restLeast: 15,
  /** Work and training: this when worn out, rising to 1 at full energy. */
  workWhenTired: 0.35,
  /** Knights lean towards their strong stats: chance × (base + stat / per). */
  leanBase: 0.4, leanPer: 60,
  /** Tiles away at which a building is half as likely. */
  halfAt: 12,
  /** The building they have just left. */
  again: 0.1,
} as const;

export interface Trade {
  cost: number;
  /** Knights at once. 0 means nobody visits: it is there for its neighbours. */
  places: number;
  seconds: number;
  /** Energy a visit takes. */
  tires: number;
  gives: Gains;
}

const none = { seconds: 0, tires: 0, places: 0, gives: {} } as const;
// What work pays is set against wages (src/knights/house/tuning.ts). Four knights in the lab's small town make
// about 30 a day, so with the keep's 40 a house still has to ride for some of its 86.
export const TRADES: Readonly<Record<BuildingId, Trade>> = {
  // It comes with the village, once. It pays the dawn coins.
  keep: { cost: 0, ...none },

  pellYard: { cost: 90, places: 3, seconds: 6, tires: 14, gives: { lessons: { strength: 1 } } },
  sparringRing: { cost: 120, places: 2, seconds: 7, tires: 16, gives: { lessons: { melee: 1 } } },
  archeryButts: { cost: 120, places: 3, seconds: 7, tires: 14, gives: { lessons: { archery: 1 } } },
  tiltyard: { cost: 320, places: 2, seconds: 10, tires: 22, gives: { lessons: { speed: 1, defense: 1 } } },

  barracks: { cost: 130, places: 4, seconds: 9, tires: 0, gives: { rest: 70 } },
  messHall: { cost: 120, places: 4, seconds: 6, tires: 0, gives: { rest: 40 } },
  infirmary: { cost: 140, places: 2, seconds: 8, tires: 0, gives: { rest: 100 } },
  chapel: { cost: 160, places: 4, seconds: 7, tires: 4, gives: { lessons: { piety: 1 } } },

  smithy: { cost: 140, places: 2, seconds: 8, tires: 14, gives: { coins: 7 } },
  fletcher: { cost: 110, places: 2, seconds: 7, tires: 10, gives: { coins: 5 } },
  armoury: { cost: 140, places: 2, seconds: 7, tires: 12, gives: { lessons: { defense: 1 } } },
  stables: { cost: 150, places: 3, seconds: 7, tires: 14, gives: { lessons: { speed: 1 } } },

  field: { cost: 50, places: 2, seconds: 6, tires: 12, gives: { coins: 3 } },
  market: { cost: 130, places: 3, seconds: 5, tires: 8, gives: { coins: 5 } },
  mill: { cost: 120, places: 2, seconds: 7, tires: 10, gives: { coins: 4 } },
  tavern: { cost: 120, places: 3, seconds: 6, tires: 0, gives: { coins: 2, rest: 25 } },

  garden: { cost: 60, places: 2, seconds: 4, tires: 0, gives: { rest: 15 } },
  statue: { cost: 50, ...none },
  banner: { cost: 40, ...none },
};

/** Which buildings a bonus reaches: one type, some groups, or anywhere knights go. */
export type Reach = BuildingId | readonly Group[] | 'visited';
export interface BonusRule {
  id: string; name: string;
  a: BuildingId; b: Reach;
  toA?: Effect; toB?: Effect;
}

/** Side by side, these help each other. Each rule counts once for a building, however many neighbours fit it. */
export const BONUSES: readonly BonusRule[] = [
  { id: 'arms', name: 'Arms row', a: 'smithy', b: 'armoury', toA: { coins: 2 }, toB: { lessons: { defense: 1 } } },
  { id: 'arrows', name: 'Fresh arrows', a: 'fletcher', b: 'archeryButts', toA: { coins: 2 }, toB: { lessons: { archery: 1 } } },
  { id: 'horses', name: 'Warm horses', a: 'stables', b: 'tiltyard', toA: { quicker: 0.2 }, toB: { lessons: { speed: 1 } } },
  { id: 'drill', name: 'Drill square', a: 'pellYard', b: 'sparringRing', toA: { lessons: { strength: 1 } }, toB: { lessons: { melee: 1 } } },
  { id: 'supper', name: 'Hot supper', a: 'messHall', b: 'barracks', toA: { rest: 15 }, toB: { rest: 20 } },
  { id: 'prayers', name: 'Kind prayers', a: 'chapel', b: 'infirmary', toA: { lessons: { piety: 1 } }, toB: { quicker: 0.25 } },
  { id: 'flour', name: 'Field to flour', a: 'mill', b: 'field', toA: { coins: 2 }, toB: { coins: 2 } },
  { id: 'marketDay', name: 'Market day', a: 'tavern', b: 'market', toA: { coins: 2 }, toB: { coins: 2 } },
  { id: 'garden', name: 'Garden view', a: 'garden', b: 'visited', toB: { rest: 5, appeal: 1.3 } },
  { id: 'statue', name: 'Good example', a: 'statue', b: ['training', 'making'], toB: { quicker: 0.2 } },
  { id: 'banner', name: 'Rally point', a: 'banner', b: ['training', 'earning'], toB: { places: 1 } },
];
