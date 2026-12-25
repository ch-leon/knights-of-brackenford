// src/knights/tourney/field.ts — who else turns up: the seven rival houses, who they send, and the draw.
import { HOUSE_IDS, type HouseId } from '../../art/knights/palette';
import { STAT_IDS } from '../../art/knights/roster';
import { birthday, confusable, learns, makeRecruit, makeUnlike, moveEarned, ORDERS, overallAs, SIGNATURE_MOVES, type Order, type Recruit, type Stats, type Tier, type Ways } from '../people';
import type { Rng } from '../../utils/rng';
import { branch } from '../people/roll';
import { COMPETITIONS } from './content';
import { onTheirLegs, type Legs } from './legs';
import { numbersOf } from './offer';
import { dealStyles, type StyleId } from '../rivals/styles';
import { suitability } from './sports';
import { TOURNEY_TUNING as T, type CompetitionNumbers } from './tuning';
import type { Entrant, Offer } from './types';
import type { HouseKnight } from '../house/types';
import type { Look } from '../../art/knights/roster';
import type { Kit } from '../../match/joust';
import { plainKit } from '../armoury/tastes';

/** What somebody who used to ride for you did while they were yours, for whoever wants to remember it. */
export interface WasYours extends Pick<HouseKnight, 'record' | 'joined' | 'ways' | 'deeds' | 'finds' | 'namesAnswered'> { /** The turn they came to a rival house. */ since: number }

/** A rival rider: everything a hired knight has, so they can be drawn and have a story. Only one of your first four has no face of their own. */
export interface Rival extends Omit<Recruit, 'look'> {
  look: Look;
  /** They used to be yours. */
  yours?: WasYours;
  house: HouseId;
  /** The id of their signature move, if they have one. */
  move?: string;
  /** The riding style of their house. */
  style: StyleId;
  /** They are the one you have a Matter of Honour with. See `callOut` in src/knights/rivals. */
  grudge?: boolean;
  /** They have a place in this season's Grand Tourney. See `invite` in circuit.ts. */
  invited?: boolean;
  /** How tired they are this week, if it matters. */
  legs?: Legs;
  /** What they are riding with this week. */
  kit?: Kit;
}
export interface RivalHouse { house: HouseId; /** How everybody in it rides. */ style: StyleId; riders: readonly Rival[] }

/** A rider some seasons on: a little better at everything, up to their ceilings. */
export function grown(r: Rival, seasons: number, points: number = T.rivals.growth): Rival {
  if (seasons <= 0) return r;
  const stats = Object.fromEntries(STAT_IDS.map((s) => [s, Math.max(r.stats[s], Math.min(r.ceilings[s], r.stats[s] + points * seasons))])) as unknown as Stats;
  return { ...r, stats, overall: overallAs(stats, r.order) };
}

/**
 * Deals the seven houses you meet all career. In the house game this happens once, and then they live in the
 * save (src/knights/houses/), so ask `rivalsOf(game)` there. The same seed always gives the same people, a little better every
 * season. None of them wears your colours, and each house has a riding style of its own. The best riders
 * already have a signature move, each a different one; `withMoves` adds the ones the others earn.
 */
export function rivalHouses(seed: number, season: number, yours: HouseId): RivalHouse[] {
  const rng = branch(seed, 'rivals'), all: Recruit[] = [], strengths = rng.shuffle(T.rivals.houses);
  const others = rng.shuffle(HOUSE_IDS).filter((h) => h !== yours), styles = dealStyles(seed), famous = branch(seed, 'moves').shuffle(SIGNATURE_MOVES).map((m) => m.id);
  return strengths.map((tiers, i) => {
    const house = others[i]!, style = styles[i]!;
    const riders = tiers.map((tier, n): Rival => {
      const made = makeUnlike(rng, all, confusable, { tier });
      all.push(made);
      // Only a name to tell them apart by. It is theirs for life, whichever house they end up in.
      return grown({ ...made, id: `rival-${i}-${n}`, house, style, ...(tier === 'star' ? { move: famous.pop()! } : {}) }, season - 1);
    });
    return { house, style, riders };
  });
}

/** A birthday for a rival, by the same rules as your own knights: better while they are learning, and worse once they fade. */
export function yearOlder(r: Rival, dice: Rng): Rival {
  const { who, lost } = birthday(r, dice);
  if (learns(who.age)) return grown(who, 1, T.rivals.learns);
  return Object.keys(lost).length ? { ...who, overall: overallAs(who.stats, who.order) } : who;
}

/** Where a stranger is going, and what sort of stranger. `lean` is 1 to bring the better of several, -1 for the worse, and 0 for whoever comes first. */
export interface Wanted { house: HouseId; style: StyleId; tier: Tier; lean?: number; /** Nobody past learning. */ young?: boolean }
/** How many turn up to choose from, when it matters who does. */
const TRIES = 4;

/**
 * Somebody nobody here has met, for a rival house. `riders` is everybody they must not be mixed up with, and `known` is names they can't
 * have. A star has a signature move already, one that nobody else has if there is one left.
 */
export function stranger(seed: number, id: string, { house, style, tier, lean = 0, young = false }: Wanted, riders: readonly Rival[], known: readonly string[]): Rival {
  const rng = branch(seed, `newcomer ${id}`);
  const one = (): Recruit => { for (;;) { const r = makeUnlike(rng, riders, confusable, { tier }); if (!known.includes(r.name) && !(young && r.age > T.rivals.youngest[tier])) return r; } };
  const made = lean ? Array.from({ length: TRIES }, one).reduce((a, b) => ((b.overall - a.overall) * lean > 0 ? b : a)) : one();
  return joins(made, id, house, style, tier === 'star' ? famousMove(rng, riders) : undefined);
}
function famousMove(rng: Rng, riders: readonly Rival[]): string {
  const moves = SIGNATURE_MOVES.map((m) => m.id), spare = moves.filter((m) => !riders.some((r) => r.move === m));
  return rng.pick(spare.length ? spare : moves);
}
/** Somebody for hire in a rival house's colours. */
export const joins = (r: Recruit, id: string, house: HouseId, style: StyleId, move?: string): Rival => ({ ...r, id, house, style, ...(move ? { move } : {}) });

/** The `n`th of those who come as a season begins, to take a retired rider's place. */
export const newcomer = (seed: number, season: number, n: number, wanted: Wanted, riders: readonly Rival[], known: readonly string[]): Rival =>
  stranger(seed, `rival-s${season}-${n}`, { ...wanted, young: true }, riders, known);
/** Somebody a rival house sends for in the middle of a season. Only one comes to a house in a week. */
export const sentFor = (seed: number, turn: number, wanted: Wanted, riders: readonly Rival[], known: readonly string[]): Rival =>
  stranger(seed, `rival-t${turn}-${wanted.house}`, wanted, riders, known);

/** The rivals with the moves their wins have earned. `ways` is by rider: every `CompetitionResult.ways` so far, added up. One who already has a move keeps it. */
export function withMoves(houses: readonly RivalHouse[], ways: Readonly<Record<string, Ways>>): RivalHouse[] {
  return houses.map((h) => ({ ...h, riders: h.riders.map((r) => { const move = r.move ?? moveEarned(ways[r.id] ?? {}); return move ? { ...r, move } : r; }) }));
}

/** Why a rider can't enter, or null if they can. Rivals keep to the same rules. */
export function barred(numbers: CompetitionNumbers, rider: Pick<Entrant, 'name' | 'order' | 'stats'>): string | null {
  if (numbers.orders && !numbers.orders.includes(rider.order)) return `${rider.name} is the wrong class for this one`;
  if (numbers.noBetterThan !== undefined && suitability(numbers, rider) > numbers.noBetterThan) return `${rider.name} is too good for this one`;
  return null;
}

const entrant = ({ id, name, house, order, stats, traits, move, style, legs, kit, spare }: Entrant): Entrant =>
  ({ id, name, house, order, stats, ...(traits?.length ? { traits } : {}), ...(move ? { move } : {}), ...(style ? { style } : {}), ...(legs ? { legs } : {}), ...(kit ? { kit } : {}), ...(spare ? { spare } : {}) });
/** A rival as they turn up on the day, tired or not. */
const turnsUp = (r: Rival): Entrant => onTheirLegs(entrant(r));
/** How much further down the queue a rival's legs put them. */
const stays = ({ legs }: Pick<Rival, 'legs'>): number => (legs === 'tired' || legs === 'spent' ? T.legs.rivalStays[legs] : 0);

/** Whoever is under the mask. See src/knights/rivals/stranger.ts. */
export const isStranger = ({ id }: Pick<Entrant, 'id'>): boolean => id === 'stranger';
/** Somebody passing through: a hired stranger, or whoever is under the mask. Their id is only good for this one competition, so nobody can remember them by it. */
export const isPassing = ({ id }: Pick<Entrant, 'id'>): boolean => id === 'stranger' || id.startsWith('wanderer-');
/** They ride as well as whoever the field would have sent, in borrowed black. Don't show their `order`: it is part of the disguise. */
const masked = (e: Entrant, yours: HouseId): Entrant => ({ ...e, id: 'stranger', name: COMPETITIONS.stranger.title, house: yours === 'dragon' ? 'shadow' : 'dragon' });

/** Someone passing through, good enough for this company and allowed to ride. A house short of a knight lends them its colours. */
function wanderer(offer: Offer, n: number, yours: HouseId, hiredBy?: HouseId): Entrant {
  const numbers = numbersOf(offer), rng = branch(offer.seed, `wanderer ${n}`);
  let best: Recruit | null = null, gap = Infinity;
  for (let i = 0; i < 40 && gap > T.field.near; i++) {
    const r = makeRecruit(rng.int(0, 0x7fffffff), { order: rng.pick(numbers.orders ?? ORDERS.filter((o): o is Order => o !== 'Commander')) }), off = Math.abs(suitability(numbers, r) - numbers.level);
    if (!barred(numbers, r) && off < gap) { best = r; gap = off; }
  }
  if (!best) throw new Error(`Nobody could be found for ${offer.competition}`);
  return entrant({ ...best, kit: plainKit(rng.int(0, 0x7fffffff), 'theirs', best.mount.coat), id: `wanderer-${n}`, house: hiredBy ?? rng.pick(HOUSE_IDS.filter((h) => h !== yours)) });
}

/** The other riders, for however many places you leave. Asking for fewer never changes who the rest are. */
export function fieldFor(offer: Offer, houses: readonly RivalHouse[], places: number, yours: HouseId): Entrant[] {
  // Nobody can tell how tired a mask is.
  const rivals: readonly RivalHouse[] = offer.competition === 'stranger' ? houses.map((h) => ({ ...h, riders: h.riders.map(({ legs: _, ...r }) => r) })) : houses;
  const numbers = numbersOf(offer), { level, asHouse } = numbers, rng = branch(offer.seed, 'field');
  // A grudge is personal: whoever it is with turns up, however good they are.
  const caller = offer.competition === 'grudge' && rivals.flatMap((h) => h.riders).find((r) => r.grudge && !barred(numbers, r));
  if (caller) return [turnsUp(caller)].slice(0, places);
  // The Grand Tourney goes by the season's table once there is one, and leaves the last place for a local hero.
  const invited = offer.competition === 'grand' ? rivals.flatMap((h) => h.riders).filter((r) => r.invited).map(turnsUp) : [];
  if (asHouse) {
    const strength = (h: RivalHouse): number => h.riders.reduce((n, r) => n + suitability(numbers, r), 0) / h.riders.length;
    const near = rivals.map((h) => ({ h, off: Math.abs(strength(h) - level) + h.riders.reduce((n, r) => n + stays(r), 0) / h.riders.length + rng.next() * T.field.wander })).sort((a, b) => a.off - b.off)[0]!.h;
    const side = near.riders.slice(0, places).map(turnsUp);
    while (side.length < places) side.push(wanderer(offer, side.length, yours, near.house));
    return side;
  }
  const queue = rivals.flatMap((h) => h.riders).map((r) => ({ r, off: Math.abs(suitability(numbers, r) - level) + stays(r) + rng.next() * T.field.wander }));
  const field = invited.length ? invited.slice(0, places) : queue.filter(({ r, off }) => !barred(numbers, r) && off <= T.field.wander * 2).sort((a, b) => a.off - b.off).map(({ r }) => turnsUp(r)).slice(0, places);
  while (field.length < places) field.push(wanderer(offer, field.length, yours));
  return offer.competition === 'stranger' ? field.map((e) => masked(e, yours)) : field;
}

/** Everyone in their places. Your own knights are kept apart for as long as the draw allows. */
export function drawFor(offer: Offer, mine: readonly Entrant[], others: readonly Entrant[]): Entrant[] {
  const numbers = numbersOf(offer), { shape, riders } = numbers, yours = mine.map(entrant);
  if (shape === 'bridge') return [...yours, ...[...others].sort((a, b) => suitability(numbers, a) - suitability(numbers, b))];
  if (shape !== 'knockout') return [...yours, ...others];
  const rest = branch(offer.seed, 'draw').shuffle(others), apart = riders === 8 ? [0, 4, 2, 6] : [0, 2];
  return Array.from({ length: riders }, (_, i) => { const at = apart.indexOf(i); return at >= 0 && at < yours.length ? yours[at]! : rest.shift()!; });
}
