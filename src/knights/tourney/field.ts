// src/knights/tourney/field.ts — who else turns up: the seven rival houses, who they send, and the draw.
import { HOUSE_IDS, type HouseId } from '../../art/knights/palette';
import { STAT_IDS } from '../../art/knights/roster';
import type { Jouster } from '../../match/joust';
import { confusable, joustEffects, makeRecruit, makeUnlike, moveEarned, moveEffects, SIGNATURE_MOVES, ORDERS, overallAs, type Order, type Recruit, type Stats, type Ways } from '../people';
import { CONTEST_NUMBERS, MOVES } from '../contest';
import { branch } from '../people/roll';
import { COMPETITION_NUMBERS, TOURNEY_TUNING as T, type CompetitionNumbers } from './tuning';
import type { Entrant, Offer } from './types';

/** A rider as the joust knows them, in this week and with this much already spent today. Archery stays at home. */
export function asJouster({ id, name, house, stats: s, traits = [], move }: Entrant, week?: number, used: readonly string[] = []): Jouster {
  // The move goes first: a knight who has asked for it shouldn't use up Iron Seat on the same lance.
  const effects = [...moveEffects(move), ...joustEffects(traits, week)];
  return {
    id, name, house, stats: { strength: s.strength, speed: s.speed, defense: s.defense, melee: s.melee, nerve: s.piety },
    ...(effects.length ? { effects } : {}), ...(used.length ? { start: { used } } : {}),
  };
}

/** How good a jouster is, in one number: the average of the five stats the joust reads. */
export function rating({ stats: s }: Pick<Entrant, 'stats'>): number {
  return Math.round((s.strength + s.speed + s.defense + s.melee + s.piety) / 5);
}

/** How good a rider is at this one. In an odd contest, that is the average of the stats its three moves use. */
export function suitability({ contest }: Pick<CompetitionNumbers, 'contest'>, rider: Pick<Entrant, 'stats'>): number {
  if (!contest) return rating(rider);
  const { moves } = CONTEST_NUMBERS[contest];
  return Math.round(MOVES.reduce((n, m) => n + rider.stats[moves[m].stat], 0) / MOVES.length);
}

/** A rival rider: everything a hired knight has, so they can be drawn and have a story. */
export interface Rival extends Recruit { house: HouseId; move?: string }
export interface RivalHouse { house: HouseId; riders: readonly Rival[] }

/**
 * The seven houses you meet all career. The same seed always gives the same people, a little better every
 * season. None of them wears your colours. The best riders already have a signature move, each a different
 * one; `withMoves` adds the ones the others earn.
 */
export function rivalHouses(seed: number, season: number, yours: HouseId): RivalHouse[] {
  const rng = branch(seed, 'rivals'), all: Recruit[] = [], strengths = rng.shuffle(T.rivals.houses);
  const others = rng.shuffle(HOUSE_IDS).filter((h) => h !== yours), famous = branch(seed, 'moves').shuffle(SIGNATURE_MOVES).map((m) => m.id);
  return strengths.map((tiers, i) => {
    const house = others[i]!;
    const riders = tiers.map((tier, n): Rival => {
      const made = makeUnlike(rng, all, confusable, { tier });
      all.push(made);
      const stats = Object.fromEntries(STAT_IDS.map((s) => [s, Math.min(made.ceilings[s], made.stats[s] + T.rivals.growth * (season - 1))])) as unknown as Stats;
      return { ...made, id: `rival-${i}-${n}`, house, stats, overall: overallAs(stats, made.order), ...(tier === 'star' ? { move: famous.pop()! } : {}) };
    });
    return { house, riders };
  });
}

/** The rivals with the moves their wins have earned. `ways` is by rider: every `CompetitionResult.ways` so far, added up. One who already has a move keeps it. */
export function withMoves(houses: readonly RivalHouse[], ways: Readonly<Record<string, Ways>>): RivalHouse[] {
  return houses.map((h) => ({ ...h, riders: h.riders.map((r) => { const move = r.move ?? moveEarned(ways[r.id] ?? {}); return move ? { ...r, move } : r; }) }));
}

/** Why a rider can't enter, or null if they can. Rivals keep to the same rules. */
export function barred(numbers: CompetitionNumbers, rider: Pick<Entrant, 'name' | 'order' | 'stats'>): string | null {
  if (numbers.orders && !numbers.orders.includes(rider.order)) return `${rider.name} is the wrong class for this one`;
  if (numbers.noBetterThan !== undefined && rating(rider) > numbers.noBetterThan) return `${rider.name} is too good for this one`;
  return null;
}

const entrant = ({ id, name, house, order, stats, traits, move }: Entrant): Entrant =>
  ({ id, name, house, order, stats, ...(traits?.length ? { traits } : {}), ...(move ? { move } : {}) });

/** Someone passing through, good enough for this company and allowed to ride. */
function wanderer(offer: Offer, n: number, yours: HouseId): Entrant {
  const numbers = COMPETITION_NUMBERS[offer.competition], rng = branch(offer.seed, `wanderer ${n}`);
  let best: Recruit | null = null, gap = Infinity;
  for (let i = 0; i < 40 && gap > T.field.near; i++) {
    const r = makeRecruit(rng.int(0, 0x7fffffff), { order: rng.pick(numbers.orders ?? ORDERS.filter((o): o is Order => o !== 'Commander')) }), off = Math.abs(suitability(numbers, r) - numbers.level);
    if (!barred(numbers, r) && off < gap) { best = r; gap = off; }
  }
  if (!best) throw new Error(`Nobody could be found for ${offer.competition}`);
  return entrant({ ...best, id: `wanderer-${n}`, house: rng.pick(HOUSE_IDS.filter((h) => h !== yours)) });
}

/** The other riders, for however many places you leave. Asking for fewer never changes who the rest are. */
export function fieldFor(offer: Offer, rivals: readonly RivalHouse[], places: number, yours: HouseId): Entrant[] {
  const numbers = COMPETITION_NUMBERS[offer.competition], { level, shape } = numbers, rng = branch(offer.seed, 'field');
  if (shape === 'house') {
    const strength = (h: RivalHouse): number => h.riders.reduce((n, r) => n + rating(r), 0) / h.riders.length;
    const near = rivals.map((h) => ({ h, off: Math.abs(strength(h) - level) + rng.next() * T.field.wander })).sort((a, b) => a.off - b.off)[0]!.h;
    return near.riders.slice(0, places).map(entrant);
  }
  const queue = rivals.flatMap((h) => h.riders).map((r) => ({ r, off: Math.abs(suitability(numbers, r) - level) + rng.next() * T.field.wander }));
  const field = queue.filter(({ r, off }) => !barred(numbers, r) && off <= T.field.wander * 2).sort((a, b) => a.off - b.off).map(({ r }) => entrant(r)).slice(0, places);
  while (field.length < places) field.push(wanderer(offer, field.length, yours));
  return field;
}

/** Everyone in their places. Your own knights are kept apart for as long as the draw allows. */
export function drawFor(offer: Offer, mine: readonly Entrant[], others: readonly Entrant[]): Entrant[] {
  const { shape, riders } = COMPETITION_NUMBERS[offer.competition], yours = mine.map(entrant);
  if (shape === 'bridge') return [...yours, ...[...others].sort((a, b) => rating(a) - rating(b))];
  if (shape !== 'knockout') return [...yours, ...others];
  const rest = branch(offer.seed, 'draw').shuffle(others), apart = riders === 8 ? [0, 4, 2, 6] : [0, 2];
  return Array.from({ length: riders }, (_, i) => { const at = apart.indexOf(i); return at >= 0 && at < yours.length ? yours[at]! : rest.shift()!; });
}
