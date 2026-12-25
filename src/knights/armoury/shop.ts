// src/knights/armoury/shop.ts — buying, selling, mending and making better. Pure, and the same for your house and a rival's: an armoury in,
// and an armoury out with what it cost. Whether there are the crowns, the building or the room is asked first, by whoever is paying.
import type { Step } from '../../match/joust';
import { SEASON } from '../house/tuning';
import { add, priceOf, upgradeOf, type NewThing } from './armoury';
import { ARMOURY_TUNING as T } from './tuning';
import type { Armoury, Thing, ThingSlot } from './types';

/** `crowns` is what it cost, or for a sale what it brought in. */
export interface Deal { armoury: Armoury; crowns: number }

/** What the shop has out. Weapons and carts join it with the first event that uses them: nobody should pay for something that does nothing. */
export const FOR_SALE = ['armour', 'shield', 'saddle'] as const satisfies readonly ThingSlot[];

const change = (a: Armoury, id: string, by: (t: Thing) => Thing): Armoury => ({ ...a, things: a.things.map((t) => (t.id === id ? by(t) : t)) });
const find = (a: Armoury, id: string): Thing => { const t = a.things.find((o) => o.id === id); if (!t) throw new Error(`Nothing called ${id} in the armoury`); return t; };

/** A Plain one from the shop, or a horse at the price asked for it. */
export function buy<S extends ThingSlot>(a: Armoury, what: Pick<NewThing<S>, 'slot' | 'kind' | 'horse'>, asked?: number): Deal & { thing: Thing<S> } {
  const crowns = asked ?? priceOf(what.slot as Exclude<ThingSlot, 'horse'>, what.kind);
  return { ...add(a, { ...what, paid: crowns }), crowns };
}

/**
 * Start on the next step. It counts as better from now, and `away` keeps it out of anybody's hands until it's done.
 * `weeks` is for somebody who is quicker than usual, and with none at all it never leaves its peg.
 * The lances are the exception: there are always some about, so the old ones are used until the new ones are ready.
 */
export function improve(a: Armoury, what: string, turn: number, weeks?: number): Deal {
  if (what === 'lances') {
    const next = upgradeOf('lances', a.lances);
    return next && a.fletching === undefined ? { armoury: { ...a, fletching: turn + next.weeks }, crowns: next.crowns } : { armoury: a, crowns: 0 };
  }
  const next = upgradeOf(find(a, what));
  if (!next) return { armoury: a, crowns: 0 };
  return { armoury: change(a, what, (t) => ({ ...t, step: next.step, paid: t.paid + next.crowns, ...((weeks ?? next.weeks) > 0 ? { away: { why: 'upgrading' as const, until: turn + (weeks ?? next.weeks) } } : {}) })), crowns: next.crowns };
}

/** How many weeks mending takes. The smith won't touch a find: it goes to somebody two valleys over who knows about these things. */
export const mendTakes = ({ find }: Pick<Thing, 'find'>): number => (find ? T.findWeeks : 1);
/** Hand it to the smith. */
export function mend(a: Armoury, id: string, turn: number): Deal {
  const { mend: crowns = 0 } = find(a, id);
  return { armoury: change(a, id, ({ mend: _, first: __, ...t }) => ({ ...t, away: { why: 'mending', until: turn + mendTakes(t) } })), crowns };
}

/** Mended while you wait. What it costs is up to whoever did it. */
export const mendNow = (a: Armoury, id: string): Armoury => change(a, id, ({ mend: _, first: __, ...t }) => t);

/** What somebody would give you for it: half of what went in, less for a horse who has been about a while, and less what it needs doing to it. */
export function worth({ paid, horse, mend: broken = 0 }: Thing, turn: number): number {
  const seasons = horse ? Math.max(0, Math.floor((turn - horse.since) / SEASON.weeks)) : 0;
  return Math.max(0, Math.floor(paid * T.sellsFor * Math.max(0, 1 - seasons * T.horseAges)) - broken);
}
export const sell = (a: Armoury, id: string, turn: number): Deal => ({ armoury: { ...a, things: a.things.filter((t) => t.id !== id) }, crowns: worth(find(a, id), turn) });

/** Everything that is ready on this turn is back on its peg. */
export function workDone(a: Armoury, turn: number): Armoury {
  const { fletching, ...rest } = a, back = a.things.some((t) => t.away && t.away.until <= turn);
  const things = back ? a.things.map((t) => { if (!t.away || t.away.until > turn) return t; const { away: _, ...here } = t; return here; }) : a.things;
  if (fletching !== undefined && fletching <= turn) return { ...rest, things, lances: Math.min(2, a.lances + 1) as Step };
  return back ? { ...a, things } : a;
}

/** What waits for the smith, in the order he will get to it whatever you said, and then whatever was used last. */
export const mendQueue = (a: Armoury): Thing[] => a.things.filter((t) => t.mend).sort((x, y) => Number(y.first ?? false) - Number(x.first ?? false) || (y.used ?? 0) - (x.used ?? 0));

/** Which of the buildings that matter to an armoury a house has. */
export interface Yard { stables: boolean; armoury: boolean; smithy: boolean; fletcher: boolean }
/** How many of these fit, and how many there are. Horses have the stalls to themselves. */
export function roomFor(a: Armoury, slot: ThingSlot, yard: Pick<Yard, 'stables' | 'armoury'>): { most: number; has: number } {
  const horse = slot === 'horse', { horses, withStables, things, withArmoury } = T.room;
  return { most: horse ? (yard.stables ? withStables : horses) : yard.armoury ? withArmoury : things, has: a.things.filter((t) => (t.slot === 'horse') === horse).length };
}
/** Who does the upgrading: one thing at a time each. */
export const takes = (what: Thing | 'lances'): 'stables' | 'smithy' | 'fletcher' => (what === 'lances' ? 'fletcher' : what.slot === 'horse' ? 'stables' : 'smithy');
