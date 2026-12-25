// src/knights/armoury/tuning.ts — what everything in the armoury costs and how long it takes, and what moving it does.
// All in crowns and weeks. A usual house takes about 90 crowns a week and pays most of them out again.
import type { Coat } from '../../art/knights/roster';
import type { KindOf } from '../../match/joust';
import type { Kinds, ThingSlot } from './types';

const each = <K extends string>(kinds: readonly K[], price: number): Record<K, number> => Object.fromEntries(kinds.map((k) => [k, price])) as Record<K, number>;

export const ARMOURY_TUNING = {
  /** The first turn anybody is asked what to wear: the first Quarter-Day. Until then everybody rides in what they have. */
  opens: 4,
  /** Plain ones. A horse from the dealer is asked for between `horse` from and to, by how good a name it has. Raise any of it and rooms in the keep are what suffers. */
  price: {
    armour: { light: 15, mail: 40, plate: 90 },
    shield: each(['tower', 'curved', 'small'], 25),
    saddle: { low: 15, high: 40, straps: 30 },
    weapon: { sword: 5, axe: 45, spear: 25, mace: 35, pole: 25, net: 60 },
    cart: each(['light', 'racer', 'war'], 90),
    part: each(['ram', 'hubs', 'sides', 'axle'], 30),
  } satisfies { [S in Exclude<ThingSlot, 'horse'>]: Record<Kinds[S], number> },
  horse: { from: 130, to: 230 },
  /** Each lance broken, paid as the event ends. The long ones grow on trees. */
  lance: { long: 0, oak: 3, hollow: 3 } satisfies Record<KindOf<'lance'>, number>,
  /** Fine is this much of the price again, then Master this much. A horse is trained as if it had cost `horse`, and the house's lances as if they had cost `lances`. */
  upgrade: { share: [0.5, 1], weeks: [1, 3], horse: 90, lances: 60 },
  /** Not used until the page that sells things opens. */
  sellsFor: 0.5,
  room: { horses: 3, withStables: 6, things: 8, withArmoury: 24 },
  /** What mending costs. `split` is for a Fine or Master shield, which comes back a step down. */
  mend: { cracked: 5, split: 5, saddle: 6, armour: { light: 0, mail: 5, plate: 6 } satisfies Record<KindOf<'armour'>, number> },
  /** How many named horses an old save's knights bring into the house's stable. */
  moveIn: 3,
  /**
   * The squire's rule of thumb for "Get them ready", in rough points of winning. It never looks at who is coming, so a player who does can
   * beat it. The kinds are how each did on top of the old set (`tests/knights/gearBots.ts`). `step` is for each upgrade, and only a thing worth more than the old one goes on.
   * `own` is for the horse they last rode, and `theirs` comes off one that somebody else last rode.
   */
  squire: {
    horse: { fast: 2, steady: 0, heavy: 3 }, armour: { light: 0, mail: 3, plate: 5 }, shield: { tower: 4, curved: 1, small: 0 }, saddle: { low: 0, high: 4, straps: 1 },
    step: 1, own: 4, theirs: 4,
  } satisfies { [S in Exclude<ThingSlot, 'weapon' | 'cart' | 'part'>]: Record<Kinds[S], number> } & { step: number; own: number; theirs: number },
  /** How many outings a thing remembers. */
  remembers: 12,
} as const;

/** What kind of horse each coat is, so that you can tell from the far end of the lists. */
export const COAT_KIND: Readonly<Record<Coat, KindOf<'horse'>>> = {
  grey: 'fast', white: 'fast', chestnut: 'fast', dun: 'steady', roan: 'steady', palomino: 'steady', bay: 'heavy', black: 'heavy',
};
