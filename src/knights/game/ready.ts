// src/knights/game/ready.ts — getting ready for an event: what each rider could take, what they are told to, and what is known about
// what the others bring. The things are in src/knights/armoury/, and the page is src/knights/ui/ready.ts.
import type { Coat, Figure } from '../../art/knights';
import { GEAR, SLOTS, type KindOf, type Kit, type Slot, type Step } from '../../match/joust';
import { ARMOURY_TUNING, horseLegs, horseNotes, isHorse, kitOf, knowsRider, lentCoat, nameOf, OLD_SET, pieceName, ready, TASTES, textOf, thingIn, usualKit, whyNotUse, type FindId, type Thing, type Wearing } from '../armoury';
import { knightIn, turnOf } from '../house';
import { NEIGHBOURS } from '../neighbours';
import type { Offer, RivalHouse } from '../tourney';
import { inTheirGear, packsSpares, setsFor, type Asked } from './armoury';
import { asSeen } from './hats';
import { givingText, mindsGiving } from './minds';
import type { Game } from './systems';

/** Somewhere on a rider to put a thing: worn, carried for luck, or in the bag. */
export type Place = Slot | 'treasure' | 'spare';
/** What a rider goes out with, in the order it is shown. The treasure is only there once the house has one. */
export const dressPlaces = (game: Game, offer: Offer): Place[] => [...SLOTS, ...(game.armoury.things.some((t) => t.slot === 'treasure') ? ['treasure' as const] : []), ...(packsSpares(offer) ? ['spare' as const] : [])];
export interface Note { tone?: 'good' | 'bad' | 'mixed'; text: string }
/** One thing that could go somewhere. */
export interface Choice {
  slot: Slot | 'treasure';
  /** One of the house's things. Without it, it is the old set's, or lances. */
  id?: string;
  lance?: KindOf<'lance'>;
  /** The kind of thing, or an empty string for nothing at all. */
  kind: string;
  /** Which find it is, if it is one, for its picture. */
  find?: FindId;
  /** Horses only, so it can be drawn as itself. */
  coat?: Coat;
  step: Step;
  name: string;
  about: string;
  /** Why it can't go, or null if it can. */
  why: string | null;
  notes: readonly Note[];
  chosen: boolean;
}

const nameFor = (game: Game, id: string): string => knightIn(game.house, id)?.name ?? 'Somebody';
type Worn = Exclude<Slot, 'lance'>;
const PLACED = [...SLOTS, 'treasure'] as const;
const isWorn = (slot: Slot): slot is Worn => slot !== 'lance';
const aboutOf = (slot: Slot | 'treasure', kind: string, step: Step = 0, find?: FindId): string => textOf({ slot, kind, step, ...(find ? { find } : {}) }).about;

/** One of yours as they would ride out now. */
export function asDressed(game: Game, offer: Offer, ids: readonly string[], asked: Asked, rider: string): Figure {
  return inTheirGear(game, asSeen(game, knightIn(game.house, rider)!), rider, kitOf(game.armoury, setsFor(game, ids, asked, packsSpares(offer))[rider]), true);
}

/** What there is to know about this rider taking this thing, before they do. */
export function notesOn(game: Game, thing: Thing, rider: string): Note[] {
  if (!isHorse(thing)) return thing.found?.by === rider ? [{ tone: 'good', text: `${nameFor(game, rider)} found it` }] : [];
  const { wearing } = game.armoury, name = nameFor(game, rider), notes: Note[] = horseNotes(thing, { id: rider, name }, turnOf(game.house)), hurts = givingText(game, thing, rider), other = Object.keys(wearing).find((id) => id !== rider && wearing[id]!.horse === thing.id);
  if (hurts) return [...notes, { tone: 'bad', text: hurts }];
  // Knowing them says more than being the usual one.
  if (wearing[rider]?.horse === thing.id) return knowsRider(thing, rider) ? notes : [...notes, { tone: 'good', text: `${name}’s usual horse` }];
  return other ? [...notes, { text: `${nameFor(game, other)} usually rides this one` }] : notes;
}

/** Everything that could go in one place on one rider, best first, with the reason beside whatever can't. */
export function choicesFor(game: Game, offer: Offer, ids: readonly string[], asked: Asked, rider: string, place: Place): Choice[] {
  const { armoury: a } = game, sets = setsFor(game, ids, asked, packsSpares(offer)), on = sets[rider] ?? {}, turn = turnOf(game.house), bag = place === 'spare';
  const holder = new Map(ids.flatMap((id) => { const { spare, lance: _, ...worn } = sets[id]!; return [...Object.values(worn), spare?.id].flatMap((t) => (t ? [[t, id] as const] : [])); }));
  return PLACED.filter((s) => (bag ? s !== 'treasure' : s === place)).flatMap((slot): Choice[] => {
    const packed = bag && on.spare?.slot === slot ? on.spare : null;
    if (slot === 'lance') {
      const now = on.lance ?? OLD_SET.lance.kind;
      return GEAR.lance.filter((kind) => !bag || kind !== now).map((kind) => ({ slot, lance: kind, kind, step: a.lances, name: pieceName(slot, { kind, step: a.lances }), about: aboutOf(slot, kind), why: null, chosen: bag ? packed !== null && (packed.lance ?? OLD_SET.lance.kind) === kind : kind === now,
        notes: ARMOURY_TUNING.lance[kind] ? [{ text: `${ARMOURY_TUNING.lance[kind]} crowns for each one broken` }] : [] }));
    }
    const mine = a.things.filter((t) => t.slot === slot && !(bag && t.id === on[slot])).map((t): Choice => {
      const has = holder.get(t.id), taken = has !== undefined && has !== rider;
      return { slot, id: t.id, kind: t.kind, ...(t.horse ? { coat: t.horse.coat } : {}), ...(t.find ? { find: t.find } : {}), step: t.step, name: nameOf(t), about: aboutOf(slot, t.kind, t.step, t.find), notes: taken ? [] : notesOn(game, t, rider), chosen: bag ? packed?.id === t.id : on[slot] === t.id,
        why: whyNotUse(t, turn) ?? (taken ? `${nameFor(game, has)} has this one` : null) };
    }).sort((x, y) => Number(x.why !== null) - Number(y.why !== null) || y.step - x.step);
    if (slot === 'treasure') return [...mine, { slot, kind: '', step: 0, name: 'Nothing', about: 'Rides on skill alone.', why: null, notes: [], chosen: on[slot] === undefined }];
    const { kind } = OLD_SET[slot], old: Choice = { slot, kind, ...(slot === 'horse' ? { coat: lentCoat(game.house.seed, rider) } : {}), step: 0, name: slot === 'horse' ? 'Borrowed horse' : `Old ${nameOf({ slot, kind, step: 0 }).toLowerCase()}`, about: aboutOf(slot, kind), why: null, chosen: bag ? packed !== null && packed.id === undefined : on[slot] === undefined,
      notes: [{ text: slot === 'horse' ? 'The village’s, and there is always one' : 'Never breaks, and there is always another' }] };
    return [...mine, ...(bag && on[slot] === undefined ? [] : [old])];
  });
}

/** What they were last told, here or at another event, even if it can't all be had today. Changing one thing mustn't make them forget the rest. */
const wish = (game: Game, sets: Readonly<Record<string, Wearing>>, asked: Asked, rider: string): Wearing => asked[rider] ?? game.armoury.wearing[rider] ?? sets[rider] ?? {};
/** The same, to be changed. Their usual horse is only that until somebody picks it, so a Tired one stays at home. */
function wishFor(game: Game, sets: Readonly<Record<string, Wearing>>, asked: Asked, rider: string): Wearing {
  const on = wish(game, sets, asked, rider);
  return !asked[rider] && horseLegs({ horse: thingIn(game.armoury, on.horse)?.horse }) === 'tired' ? { ...on, rests: true } : on;
}
const without = (on: Wearing, slot: keyof Wearing): Wearing => { const { [slot]: _, ...rest } = on; return rest; };

/** Tell one rider to put this there. `null` empties the bag. */
export function putOn(game: Game, offer: Offer, ids: readonly string[], asked: Asked, rider: string, place: Place, what: Pick<Choice, 'slot' | 'id' | 'lance'> | null): Asked {
  const sets = setsFor(game, ids, asked, packsSpares(offer)), was = wishFor(game, sets, asked, rider);
  if (!what) return { ...asked, [rider]: without(was, 'spare') };
  const { slot, id, lance } = what;
  // Nobody packs a second one of these: there is only one.
  if (place === 'spare') return slot === 'treasure' ? asked : { ...asked, [rider]: { ...was, spare: { slot, ...(id === undefined ? {} : { id }), ...(lance ? { lance } : {}) } } };
  const rest = without(slot === 'horse' ? without(was, 'rests') : was, slot), next: Wearing = slot === 'lance' ? { ...rest, lance: lance! } : id === undefined ? rest : { ...rest, [slot]: id };
  // What came out of the bag is not still in it.
  const { spare } = was, same = spare?.slot === slot && spare.id === id && spare.lance === lance;
  return { ...asked, [rider]: same ? without(next, 'spare') : next };
}

/** Something they would have worn, and why they aren't: "Bramble: Lame, back in 2 weeks". */
export function unready(game: Game, offer: Offer, ids: readonly string[], asked: Asked, rider: string): Partial<Record<Place, string>> {
  const spares = packsSpares(offer), sets = setsFor(game, ids, asked, spares), want = wish(game, sets, asked, rider), on = sets[rider] ?? {}, turn = turnOf(game.house), out: Partial<Record<Place, string>> = {};
  const say = (place: Place, id: string | undefined, has: string | undefined): void => {
    const t = thingIn(game.armoury, id);
    if (!t || has === id) return;
    const holder = ids.find((o) => o !== rider && Object.values(sets[o]!).includes(t.id));
    out[place] = `${nameOf(t)}: ${whyNotUse(t, turn) ?? (holder ? `${nameFor(game, holder)} has this one` : horseLegs(t) === 'tired' ? 'Tired, so staying at home' : 'Staying at home')}`;
  };
  for (const slot of PLACED) if (slot !== 'lance') say(slot, want[slot], on[slot]);
  if (spares) say('spare', want.spare?.id, on.spare?.id);
  return out;
}

/**
 * "Get them ready": a decent set for each rider by rule of thumb (`ARMOURY_TUNING.squire`), the first rider choosing first. Nobody who is
 * already in it is told anything, so whoever's own horse is lame today still has it when it's better.
 */
export function getReady(game: Game, offer: Offer, ids: readonly string[]): Asked {
  const { squire: S } = ARMOURY_TUNING, { armoury: a } = game, turn = turnOf(game.house), taken = new Set<string>(), sets = setsFor(game, ids, {}, packsSpares(offer)), out: Record<string, Wearing> = {};
  const worth = (rider: string, slot: Worn, kind: string, step: number, id?: string, find?: FindId): number => {
    const horse = id !== undefined && slot === 'horse', own = horse && a.wearing[rider]?.horse === id, theirs = horse && !own && Object.values(a.wearing).some((w) => w.horse === id);
    return (S[slot] as Readonly<Record<string, number>>)[kind]! + step * S.step + (own ? S.own : theirs ? -S.theirs : 0) + (find ? S.find : 0);
  };
  const best = (rider: string, slot: Worn): Thing | undefined => a.things.filter((t) => t.slot === slot && !taken.has(t.id) && ready(t, turn) && horseLegs(t) !== 'tired' && !mindsGiving(game, t, rider).length)
    .map((t) => [worth(rider, slot, t.kind, t.step, t.id, t.find), t] as const).filter(([n]) => n > worth(rider, slot, OLD_SET[slot].kind, 0)).sort((x, y) => y[0] - x[0])[0]?.[1];
  for (const rider of ids) {
    let on: Wearing = {};
    for (const slot of SLOTS) if (isWorn(slot)) { const t = best(rider, slot); if (t) { on = { ...on, [slot]: t.id }; taken.add(t.id); } }
    // A horse that's lame or Tired today, or armour at the smith's, is still theirs.
    for (const slot of SLOTS) if (isWorn(slot) && !on[slot]) { const usual = thingIn(a, a.wearing[rider]?.[slot]); const rests = horseLegs({ horse: usual?.horse }) === 'tired'; if (usual && (rests || !ready(usual, turn))) on = { ...on, [slot]: usual.id, ...(rests ? { rests } : {}) }; }
    out[rider] = on;
  }
  // Whoever usually carries something odd keeps it, whoever found it comes next, and the rest is shared out.
  const lucky = (rider: string): Thing | undefined => a.things.filter((t) => t.slot === 'treasure' && !taken.has(t.id) && ready(t, turn))
    .map((t) => [(a.wearing[rider]?.treasure === t.id ? 9 : Object.values(a.wearing).some((w) => w.treasure === t.id) ? -9 : 0) + (t.found?.by === rider ? 3 : 0) + t.step, t] as const).sort((x, y) => y[0] - x[0])[0]?.[1];
  for (const rider of ids) { const t = lucky(rider), usual = thingIn(a, a.wearing[rider]?.treasure), id = t?.id ?? usual?.id; if (id) { out[rider] = { ...out[rider], treasure: id }; taken.add(id); } }
  // Then a second shield each, because that's what breaks first.
  if (packsSpares(offer)) for (const rider of ids) {
    const on = out[rider]!, t = best(rider, 'shield');
    if (t) taken.add(t.id);
    if (t || on.shield) out[rider] = { ...on, spare: { slot: 'shield', ...(t ? { id: t.id } : {}) } };
  }
  const line = ({ horse, armour, shield, saddle, treasure, lance = OLD_SET.lance.kind, spare }: Wearing): string => JSON.stringify([horse, armour, shield, saddle, treasure, lance, spare?.slot, spare?.id, spare?.lance]);
  const now = setsFor(game, ids, out, packsSpares(offer));
  return Object.fromEntries(Object.entries(out).filter(([id]) => line(now[id]!) !== line(sets[id]!)));
}

/** What you would expect of a rival: what they had on last time, or failing that what their house likes. Null when nobody knows. */
export type LastSeen = { kit: Kit; from: 'seen'; /** Weeks ago. */ ago: number; at: string } | { kit: Kit; from: 'taste'; lord: string };
export function lastSeen(game: Game, rider: string): LastSeen | null {
  const seen = game.armoury.seen?.[rider];
  if (seen) return { from: 'seen', kit: seen.kit, at: seen.at, ago: turnOf(game.house) - seen.turn };
  const home = game.houses.houses.find((h) => h.riders.some((r) => r.id === rider));
  return home?.style && TASTES[home.style] ? { from: 'taste', kit: usualKit(home.riders.find((r) => r.id === rider)!.mount.coat, home.style), lord: NEIGHBOURS[home.style].name } : null;
}
/** The rival houses in what you would expect of them, for everything you're shown before you go. What they really bring is only known on the day, unless you have been `told`. */
export const asKnown = (game: Game, houses: readonly RivalHouse[], told?: string): RivalHouse[] =>
  houses.map((h) => ({ ...h, riders: h.riders.map((r) => (r.id === told ? r : { ...r, kit: game.armoury.seen?.[r.id]?.kit ?? usualKit(r.mount.coat, h.style) })) }));
