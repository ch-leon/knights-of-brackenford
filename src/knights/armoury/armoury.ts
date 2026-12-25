// src/knights/armoury/armoury.ts — the things a house owns: whose they are (the house's), who can use one, and what is put on when
// nobody says. Pure: an armoury in, an armoury out.
//
// Behind all of it stands the old set. It isn't in the save, because there is always another one, it never breaks, and nobody would buy it.
import type { Coat } from '../../art/knights/roster';
import { SLOTS, type KindOf, type Kit, type Piece, type Slot, type Step } from '../../match/joust';
import { branch } from '../people/roll';
import type { Spare } from '../tourney/types';
import { KIND_TEXT, STEP_NAMES } from './content';
import { horseLegs, knowsRider, longTogether } from './horses';
import { ARMOURY_TUNING as T, COAT_KIND } from './tuning';
import type { Armoury, HorseSelf, Kinds, Thing, ThingSlot, Wearing } from './types';

/** What anybody can ride in, however broke the house is: the horse is the village's. */
export const OLD_SET = { horse: { kind: 'steady' }, armour: { kind: 'light' }, shield: { kind: 'tower' }, lance: { kind: 'long' }, saddle: { kind: 'low' } } as const satisfies { [S in Slot]: Piece<S> };
/** And on foot. */
export const OLD_WEAPON = 'sword';
const LENT: readonly Coat[] = (Object.keys(COAT_KIND) as Coat[]).filter((c) => COAT_KIND[c] === OLD_SET.horse.kind);
/** Which of the village's horses this knight gets. It is always the same one, and it is always pleased to go home. */
export const lentCoat = (seed: number, knight: string): Coat => branch(seed, `lent ${knight}`).pick(LENT);

/** Somebody with a horse of their own, from before the house owned any. */
export interface Owner { id: string; mount: { name?: string; coat: Coat } }

export const EMPTY: Armoury = { things: [], lances: 0, wearing: {}, next: 1 };

export interface NewThing<S extends ThingSlot> { slot: S; kind: Kinds[S]; step?: Step; paid?: number; horse?: HorseSelf }
/** Add a thing. The only way in: buying and finding both come through here, and hiring never does. */
export function add<S extends ThingSlot>(a: Armoury, { slot, kind, step = 0, paid = 0, horse }: NewThing<S>): { armoury: Armoury; thing: Thing<S> } {
  const thing: Thing<S> = { id: `thing-${a.next}`, slot, kind, step, paid, ...(horse ? { horse } : {}), outings: [] };
  return { armoury: { ...a, things: [...a.things, thing as Thing], next: a.next + 1 }, thing };
}

/** The armoury of a house that hasn't had one: the first few horses with names, still under whoever rode them. */
export function moveIn(owners: readonly Owner[], turn: number): Armoury {
  return owners.filter((k) => k.mount.name).slice(0, T.moveIn).reduce((a, { id, mount: { name, coat } }) => {
    const { armoury, thing } = add(a, { slot: 'horse', kind: COAT_KIND[coat], horse: longTogether({ name: name!, coat, since: turn }, id) });
    return { ...armoury, wearing: { ...armoury.wearing, [id]: { horse: thing.id } } };
  }, EMPTY);
}

export const thingIn = (a: Armoury, id: string | undefined): Thing | undefined => (id === undefined ? undefined : a.things.find((t) => t.id === id));
export const nameOf = ({ slot, kind, step, horse }: Pick<Thing, 'kind' | 'step' | 'horse'> & { slot: ThingSlot | 'lance' }): string => {
  if (horse) return horse.name;
  const { name } = (KIND_TEXT[slot] as Readonly<Record<string, { name: string }>>)[kind]!;
  return step ? `${STEP_NAMES[step]} ${name.charAt(0).toLowerCase()}${name.slice(1)}` : name;
};

/** One event a week for these, with one rider. Shields and saddles can go twice. */
const ONCE: readonly ThingSlot[] = ['horse', 'armour', 'cart'];
const weeks = (n: number): string => (n === 1 ? 'next week' : `in ${n} weeks`);
/** Why nobody can use this now, or null if they can. */
export function whyNotUse({ slot, mend, away, used, horse }: Thing, turn: number): string | null {
  if (away && away.until > turn) return `${{ mending: 'With the smith', upgrading: slot === 'horse' ? 'In training' : 'Being worked on', lame: 'Lame' }[away.why]}, back ${weeks(away.until - turn)}`;
  if (mend) return 'Needs mending';
  if (used === turn && ONCE.includes(slot)) return 'Already been out this week';
  return horseLegs({ horse }) === 'spent' ? 'Spent. Needs a rest' : null;
}
export const ready = (thing: Thing, turn: number): boolean => whyNotUse(thing, turn) === null;

const WORN = ['horse', 'armour', 'shield', 'saddle', 'weapon'] as const satisfies readonly (keyof Wearing)[];
/**
 * What these riders put on, in order, with each thing on one rider only: what `asked` says, or else what they last had on. Anything that is
 * away, broken, sold or already taken falls back to the old set. A horse whose rider has left the house goes to whoever has none.
 * A Tired horse stays at home unless it was asked for by name: nobody risks one without meaning to.
 * With `spares`, each also packs the spare they were told to, once everybody is dressed.
 */
export function dressFor(a: Armoury, riders: readonly string[], turn: number, house: readonly string[], asked: Readonly<Record<string, Wearing>> = {}, spares = false): Record<string, Wearing> {
  const taken = new Set<string>(), theirs = new Set(house.map((id) => a.wearing[id]?.horse)), out: Record<string, Wearing> = {};
  const free = (id: string | undefined, slot: ThingSlot): id is string => { const t = thingIn(a, id); return t !== undefined && t.slot === slot && !taken.has(t.id) && ready(t, turn); };
  const willing = (id: string | undefined): boolean => horseLegs({ horse: thingIn(a, id)?.horse }) !== 'tired';
  for (const rider of riders) {
    const want = asked[rider] ?? a.wearing[rider] ?? {}, on: { -readonly [K in keyof Wearing]: Wearing[K] } = want.lance && want.lance !== OLD_SET.lance.kind ? { lance: want.lance } : {};
    for (const slot of WORN) { const id = want[slot]; if (free(id, slot) && ((asked[rider] && !asked[rider].rests) || willing(id))) { on[slot] = id; taken.add(id); } }
    out[rider] = on;
  }
  // Only for somebody who has never had a horse picked for them: choosing the village's is a choice.
  for (const rider of riders) if (!asked[rider] && !a.wearing[rider]) {
    const spare = a.things.find((t) => t.slot === 'horse' && !theirs.has(t.id) && free(t.id, 'horse') && willing(t.id));
    if (spare) { out[rider] = { ...out[rider], horse: spare.id }; taken.add(spare.id); }
  }
  if (spares) for (const rider of riders) {
    const { spare } = asked[rider] ?? a.wearing[rider] ?? {}, on = out[rider]!;
    if (!spare) continue;
    const { slot, id, lance } = spare;
    // The old one is always there to pack, unless they already have it on.
    const packed = slot === 'lance' ? (lance ?? OLD_SET.lance.kind) !== (on.lance ?? OLD_SET.lance.kind) : id === undefined ? on[slot] !== undefined : free(id, slot) && (asked[rider] !== undefined || willing(id));
    if (packed) { out[rider] = { ...on, spare }; if (id !== undefined) taken.add(id); }
  }
  return out;
}

const pieceOf = <S extends Exclude<Slot, 'lance'>>(a: Armoury, slot: S, id: string | undefined, rider: string): Piece<S> => {
  const t = thingIn(a, id);
  return t ? { kind: t.kind as KindOf<S>, ...(t.step ? { step: t.step } : {}), id: t.id, ...(t.horse && horseLegs(t) !== 'fresh' && horseLegs(t) !== 'fine' ? { tired: true as const } : {}), ...(knowsRider(t, rider) ? { known: true as const } : {}) } : (OLD_SET[slot] as Piece<S>);
};
const lancesOf = ({ lances }: Armoury, kind: KindOf<'lance'> = OLD_SET.lance.kind): Piece<'lance'> => ({ kind, ...(lances ? { step: lances } : {}) });
/** What somebody wears, as the joust reads it. Say who `rider` is, or no horse will know them. */
export function kitOf(a: Armoury, on: Wearing = {}, rider = ''): Kit {
  return { horse: pieceOf(a, 'horse', on.horse, rider), armour: pieceOf(a, 'armour', on.armour, rider), shield: pieceOf(a, 'shield', on.shield, rider), lance: lancesOf(a, on.lance), saddle: pieceOf(a, 'saddle', on.saddle, rider) };
}
/** What they packed, as the tent reads it. */
export const spareOf = (a: Armoury, { spare }: Wearing = {}, rider = ''): Spare | undefined =>
  spare && { slot: spare.slot, piece: spare.slot === 'lance' ? lancesOf(a, spare.lance) : pieceOf(a, spare.slot, spare.id, rider) };

/** A piece in words: "Fine plate", "Heavy horse". */
export const pieceName = (slot: Slot, { kind, step = 0 }: Piece): string => nameOf({ slot, kind: kind as Thing['kind'], step });
/** A whole set in one line, the horse first. */
export const kitWords = (kit: Kit): string => SLOTS.flatMap((slot) => (kit[slot] ? [pieceName(slot, kit[slot]!)] : [])).map((s, i) => (i ? s.charAt(0).toLowerCase() + s.slice(1) : s)).join(', ');

/** They have gone, in this. Marks what is out this week, and remembers what each was told to wear, even if today it was lame or at the smith's. */
export function takeOut(a: Armoury, on: Readonly<Record<string, Wearing>>, turn: number, asked: Readonly<Record<string, Wearing>> = {}): Armoury {
  const out = new Set(Object.values(on).flatMap((w) => [...WORN.map((slot) => w[slot]), w.spare?.id])), wearing = { ...a.wearing };
  for (const [rider, w] of Object.entries(on)) if (asked[rider]) wearing[rider] = asked[rider]; else if (!wearing[rider] && Object.keys(w).length) wearing[rider] = w;
  return { ...a, wearing, things: a.things.map((t) => (out.has(t.id) ? { ...t, used: turn } : t)) };
}

/** Forget what somebody who has left had on. What it was stays. */
export function onlyFor(a: Armoury, house: readonly string[]): Armoury {
  const gone = Object.keys(a.wearing).some((id) => !house.includes(id));
  return gone ? { ...a, wearing: Object.fromEntries(Object.entries(a.wearing).filter(([id]) => house.includes(id))) } : a;
}

/** What the next step up costs and how long it takes, or null for a Master thing. For the house's lances, pass 'lances'. */
export function upgradeOf(what: Thing | 'lances', lances: Step = 0): { step: Step; crowns: number; weeks: number } | null {
  const step = what === 'lances' ? lances : what.step;
  if (step === 2) return null;
  const { share, weeks: long, horse, lances: all } = T.upgrade;
  const price = what === 'lances' ? all : what.slot === 'horse' ? horse : priceOf(what.slot, what.kind);
  return { step: (step + 1) as Step, crowns: Math.round(price * share[step]!), weeks: long[step]! };
}
/** What a Plain one costs in the shop. Horses are priced one by one, by the dealer. */
export const priceOf = (slot: Exclude<ThingSlot, 'horse'>, kind: string): number => (T.price[slot] as Readonly<Record<string, number>>)[kind]!;
