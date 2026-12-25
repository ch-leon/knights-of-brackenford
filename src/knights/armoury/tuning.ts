// src/knights/armoury/tuning.ts — what everything in the armoury costs and how long it takes, and what moving it does.
// All in crowns and weeks. A usual house takes about 90 crowns a week and pays most of them out again.
import type { Coat } from '../../art/knights/roster';
import type { KindOf } from '../../match/joust';
import { TREASURE_KINDS } from './finds';
import type { Kinds, ThingSlot } from './types';

const each = <K extends string>(kinds: readonly K[], price: number): Record<K, number> => Object.fromEntries(kinds.map((k) => [k, price])) as Record<K, number>;

export const ARMOURY_TUNING = {
  /** The first turn anybody is asked what to wear: the first Quarter-Day. Until then everybody rides in what they have. */
  opens: 4,
  /** Plain ones. A young horse from the dealer is asked for between `horse` from and to, by how good a name it has, and an older one for less (`horseAges`). Raise any of it and rooms in the keep are what suffers. */
  price: {
    armour: { light: 15, mail: 40, plate: 90 },
    shield: each(['tower', 'curved', 'small'], 25),
    saddle: { low: 15, high: 40, straps: 30 },
    weapon: { sword: 5, axe: 45, spear: 25, mace: 35, pole: 25, net: 60 },
    cart: each(['light', 'racer', 'war'], 90),
    part: each(['ram', 'hubs', 'sides', 'axle'], 30),
    // Nobody sells these. It is what an upgrade is reckoned from, and what a second one is worth to the house. A draft, for piece 7.
    treasure: each(TREASURE_KINDS, 40),
  } satisfies { [S in Exclude<ThingSlot, 'horse'>]: Record<Kinds[S], number> },
  horse: { from: 130, to: 230 },
  /** Each lance broken, paid as the event ends. The long ones grow on trees. */
  lance: { long: 0, oak: 3, hollow: 3 } satisfies Record<KindOf<'lance'>, number>,
  /** Fine is this much of the price again, then Master this much. A horse is trained as if it had cost `horse`, and the house's lances as if they had cost `lances`. */
  upgrade: { share: [0.5, 1], weeks: [1, 3], horse: 90, lances: 60 },
  /** What you get back of everything you've put in. A horse then loses this much of that for each season it has been about. */
  sellsFor: 0.5, horseAges: 1 / 6,
  /** The horse dealer: his first week, how often he comes back, how many weeks he stays, and how many horses he brings. */
  dealer: { from: 7, every: 4, stays: 2, brings: 3 },
  /** How many things are mended in a week. */
  mends: { village: 1, withSmithy: 3 },
  /** What the smithy doesn't earn in a week, for each thing it is working on for you. Never more than the village made. */
  smithyLoses: 10,
  /** What each horse eats in a week. */
  eats: 3,
  room: { horses: 3, withStables: 6, things: 8, withArmoury: 24 },
  /** What mending costs. `split` is for a Fine or Master shield, which comes back a step down. */
  mend: { cracked: 5, split: 5, saddle: 6, treasure: 8, armour: { light: 0, mail: 5, plate: 6 } satisfies Record<KindOf<'armour'>, number> },
  /** Weeks a find is away being mended. The smith won't touch one, so it takes none of his time. */
  findWeeks: 3,
  /** How many named horses an old save's knights bring into the house's stable. */
  moveIn: 3,
  /**
   * The squire's rule of thumb for "Get them ready", in rough points of winning. It never looks at who is coming, so a player who does can
   * beat it. The kinds are how each did on top of the old set (`tests/knights/gearBots.ts`). `step` is for each upgrade, and only a thing worth more than the old one goes on.
   * `own` is for the horse they last rode, and `theirs` comes off one that somebody else last rode. `find` is for a shield with an odd rule of its own.
   */
  squire: {
    horse: { fast: 2, steady: 0, heavy: 3 }, armour: { light: 0, mail: 3, plate: 5 }, shield: { tower: 4, curved: 1, small: 0 }, saddle: { low: 0, high: 4, straps: 1 },
    step: 1, own: 4, theirs: 4, find: 2,
  } satisfies { [S in Exclude<ThingSlot, 'weapon' | 'cart' | 'part' | 'treasure'>]: Record<Kinds[S], number> } & { step: number; own: number; theirs: number; find: number },
  /** How many outings a thing remembers. */
  remembers: 12,
} as const;

/** What kind of horse each coat is, so that you can tell from the far end of the lists. */
export const COAT_KIND: Readonly<Record<Coat, KindOf<'horse'>>> = {
  grey: 'fast', white: 'fast', chestnut: 'fast', dun: 'steady', roan: 'steady', palomino: 'steady', bay: 'heavy', black: 'heavy',
};

/** Horses as animals (horses.ts). How tired they get, and how fast they get over it, is the riders' own: `legs` in src/knights/tourney/tuning.ts. */
export const HORSE_TUNING = {
  /** The chance in each joust of coming home lame, and the weeks it then misses. A village horse can go lame too, and the village lends another. */
  lame: 1 / 25, lameWeeks: 3,
  /** The chance in each joust of dying. Raise either and check that a house still loses one to three in ten seasons. */
  dies: { rested: 1 / 400, tired: 1 / 100 },
  /** What the last season multiplies that by. */
  lastSeason: 2,
  /** Events together before a horse knows somebody. What that is worth is `known` in src/match/joust/kitTuning.ts. */
  knows: 6,
  /** Seasons a horse is ridden before it goes to the field, give or take one. */
  seasons: [5, 7],
  /** How old it is when it is first ridden, in years. A season is a year. */
  startsAt: 4,
  /** Seasons a dealer's horse may already have behind it. */
  dealer: [0, 3],
  /** What a week at home takes off, for a horse who sleeps well. Any other takes the riders' own. */
  sleeperRest: 35,
  /** What a noisy event adds for one who hates drums, on top of the ride. */
  drums: 10,
  /** Events together for one who is quick, or slow, to take to people. */
  quick: 4, slow: 9,
  /** What to multiply the chance of going lame by, for one who watches its feet. */
  careful: 0.5,
} as const;
