// src/knights/houses/houses.ts — the seven rival houses and their riders, as the save keeps them. They are
// dealt from the seed once, when a house is founded, and from then on the save is the truth about them.
//
// A rider's id is theirs for life and says nothing about their house: look that up with `houseOf`.
import { isHouseId, type HouseId } from '../../art/knights/palette';
import { checkArmoury } from '../armoury';
import { STAT_IDS } from '../../art/knights/roster';
import type { Rng } from '../../utils/rng';
import { between, branch } from '../people/roll';
import { isPassing, newcomer, rivalHouses, yearOlder, type Rival, type RivalHouse } from '../tourney/field';
import { STYLE_IDS } from '../rivals/styles';
import { foundGear } from './gear';
import { HOUSES_TUNING, PLANNING } from './tuning';
import { MOVE_KINDS, PLAN_IDS, type Books, type HousesState, type PlanId } from './types';

const { purse: PURSE, contract: CONTRACT, squad: SQUAD, riders: RIDERS, rail: RAIL } = HOUSES_TUNING;

/** How good a house's squad is: the average of its best three. */
export function squadOf({ riders }: Pick<RivalHouse, 'riders'>): number {
  const best = riders.map((r) => r.overall).sort((a, b) => b - a).slice(0, SQUAD.counts);
  return [...best, ...Array.from({ length: SQUAD.counts - best.length }, () => SQUAD.nobody)].reduce((n, o) => n + o, 0) / SQUAD.counts;
}
/** Where each house's squad stands among the seven, from 1. A tie goes to whoever is first in the list. */
export function standings(houses: readonly RivalHouse[]): Record<string, number> {
  return Object.fromEntries([...houses].sort((a, b) => squadOf(b) - squadOf(a)).map((h, i) => [h.house, i + 1]));
}
export const billOf = ({ riders }: Pick<RivalHouse, 'riders'>): number => riders.reduce((n, r) => n + r.wage, 0);

/** Which sort of stranger turns up: better than usual (1) when the seven houses have fallen behind, worse (-1) when they have run away, and otherwise anybody (0). */
export function rail(houses: readonly RivalHouse[]): number {
  const all = houses.flatMap((h) => h.riders), mean = all.reduce((n, r) => n + r.overall, 0) / all.length;
  return mean > RAIL.should + RAIL.drift ? -1 : mean < RAIL.should - RAIL.drift ? 1 : 0;
}

/** What a house sets out to do this season, from its squad's age, its purse and how it stands. */
export function planFor(h: RivalHouse, purse: number, place: number): PlanId {
  const weeks = purse / Math.max(1, billOf(h)), age = h.riders.reduce((n, r) => n + r.age, 0) / h.riders.length;
  return weeks < PLANNING.poor ? 'sell' : place <= PLANNING.best && weeks >= PLANNING.gloryWeeks ? 'glory' : age >= PLANNING.old ? 'again' : 'build';
}

/** The last season of a contract signed in this one. Nobody signs an old rider for long. */
export const signsUntil = (season: number, age: number, dice: Rng): number => season + (age >= CONTRACT.old ? CONTRACT.oldSeasons : between(dice, CONTRACT.seasons));

/** The seven houses as the seed deals them. A game saved before they were kept gets the very people it already knew. */
export const foundHouses = (seed: number, season: number, yours: HouseId): HousesState => withBooks({ season, houses: rivalHouses(seed, season, yours) }, seed);

/** Give the houses books and contracts, if they were saved before they had any. */
export function withBooks(s: Pick<HousesState, 'season' | 'houses'> & Partial<HousesState>, seed: number, turn = 1): HousesState {
  if (s.books && s.until && s.moves) {
    // Saved before the houses had any things of their own: they get what their riders were always seen in.
    if (s.houses.every((h) => s.books![h.house]?.gear as unknown)) return s as HousesState;
    return { ...s, books: Object.fromEntries(s.houses.map((h) => { const b = s.books![h.house]!; return [h.house, { ...b, gear: b.gear as unknown ? b.gear : foundGear(seed, h, turn) }]; })) } as HousesState;
  }
  const place = standings(s.houses), books: Record<string, Books> = {}, until: Record<string, number> = {};
  for (const h of s.houses) {
    const dice = branch(seed, `books ${h.house}`), purse = between(dice, PURSE.opens);
    books[h.house] = { purse, plan: planFor(h, purse, place[h.house]!), won: 0, lastWon: 0, began: place[h.house]!, gear: foundGear(seed, h, turn) };
    // One in this season's last contract, one in next, so nobody loses everybody at once.
    h.riders.forEach((r, i) => { until[r.id] = s.season + ((i + place[h.house]!) % CONTRACT.seasons[1]); });
  }
  return { season: s.season, houses: s.houses, books, until, moves: [] };
}

/** Everybody a year on, as a season ends, and somebody new in the place of each rider in `going`, if the house needs anybody: as good as it can pay for. `dice` are a rider's own, this season, and `known` is names nobody new may have. */
export function newSeason(s: HousesState, seed: number, going: readonly string[], known: readonly string[], dice: (riderId: string) => Rng): { state: HousesState; swaps: { gone: Rival; came: Rival | null }[] } {
  const swaps: { gone: Rival; came: Rival | null }[] = [], books: Record<string, Books> = { ...s.books } as Record<string, Books>, until: Record<string, number> = { ...s.until }, lean = rail(s.houses);
  let all = s.houses.flatMap((h) => h.riders.map((r) => (going.includes(r.id) ? r : yearOlder(r, dice(r.id)))));
  for (const gone of all.filter((r) => going.includes(r.id))) {
    const { house, style } = gone, left = all.filter((r) => r.house === house && r !== gone), { purse } = books[house]!;
    let came: Rival | null = null;
    if (left.length < RIDERS.usual) {
      // They look for the best they could keep, then settle for less.
      for (const tier of ['star', 'solid', 'prospect'] as const) {
        came = newcomer(seed, s.season + 1, swaps.length, { house, style, tier, lean }, all.filter((r) => r !== gone), known);
        if (came.fee <= purse && carries(purse - came.fee, billOf({ riders: left }) + came.wage)) break;
      }
      const fee = Math.min(purse, came!.fee);
      books[house] = { ...books[house]!, purse: purse - fee }; until[came!.id] = signsUntil(s.season, came!.age, dice(came!.id));
    }
    delete until[gone.id];
    swaps.push({ gone, came }); all = all.flatMap((r) => (r === gone ? (came ? [came] : []) : [r]));
  }
  return { swaps, state: { ...s, season: s.season + 1, books, until, houses: s.houses.map((h) => ({ ...h, riders: all.filter((r) => r.house === h.house) })) } };
}
/** Whether a purse could stand this wage bill for a good while, prizes or no prizes. */
export const carries = (purse: number, bill: number): boolean => purse >= (bill - PURSE.income) * HOUSES_TUNING.carries;

/** Which house a rider rides for today, or null if it is none of the seven: one of yours, or somebody passing through. */
export type HouseOf = (riderId: string) => HouseId | null;
export function houseOf(houses: readonly RivalHouse[]): HouseOf {
  const at = new Map(houses.flatMap((h) => h.riders.map((r) => [r.id, h.house] as const)));
  return (id) => at.get(id) ?? null;
}

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const SEVEN = 7;

const isCount = (n: unknown): boolean => Number.isInteger(n) && (n as number) >= 0;
const isBooks = (b: unknown): boolean => isRecord(b) && [b.purse, b.won, b.lastWon, b.began].every(isCount) && PLAN_IDS.some((p) => p === b.plan) && (b.gear === undefined || isGear(b.gear));
/** Missing from a house saved before the seven had any things of their own. */
const isGear = (g: unknown): boolean => isRecord(g) && checkArmoury(g.armoury) === null && Array.isArray(g.got) && g.got.every((x) => isRecord(x) && isCount(x.turn) && typeof x.name === 'string') && isRecord(g.saw) && Object.values(g.saw).every((x) => isRecord(x) && isCount(x.turn) && isCount(x.times) && isRecord(x.kit));
const isMove = (m: unknown): boolean => isRecord(m) && isCount(m.turn) && MOVE_KINDS.some((k) => k === m.what) && typeof m.house === 'string' && isHouseId(m.house)
  && (m.from === undefined || (typeof m.from === 'string' && isHouseId(m.from))) && (m.who === undefined || (isRecord(m.who) && typeof m.who.id === 'string' && typeof m.who.title === 'string'))
  && (m.crowns === undefined || isCount(m.crowns)) && (m.plan === undefined || PLAN_IDS.some((p) => p === m.plan));

/** What is wrong with a saved set of houses, or null. The books are missing from a house saved before there were any, and `withBooks` adds them. */
export function checkHouses(v: unknown): string | null {
  if (!isRecord(v) || !Array.isArray(v.houses)) return 'no houses';
  if (!Number.isInteger(v.season) || (v.season as number) < 1) return 'no season';
  const numbers = (o: unknown): boolean => isRecord(o) && STAT_IDS.every((s) => Number.isFinite(o[s]));
  const ids = new Set<unknown>(), colours = new Set<unknown>();
  for (const h of v.houses as unknown[]) {
    if (!isRecord(h) || typeof h.house !== 'string' || !isHouseId(h.house) || !STYLE_IDS.some((s) => s === h.style) || !Array.isArray(h.riders) || !h.riders.length) return 'a house is missing something';
    colours.add(h.house);
    for (const r of h.riders as unknown[]) {
      if (!isRecord(r) || typeof r.id !== 'string' || typeof r.name !== 'string' || !isRecord(r.look) || !isRecord(r.mount) || !Array.isArray(r.traits) || !numbers(r.stats) || !numbers(r.ceilings)) return 'a rider is missing something';
      if (r.house !== h.house || r.style !== h.style) return 'a rider is in the wrong colours';
      if (ids.has(r.id) || isPassing({ id: r.id })) return 'two people answer to one id';
      ids.add(r.id);
    }
  }
  if (colours.size !== SEVEN || v.houses.length !== SEVEN) return 'there are not seven houses';
  if (v.books === undefined && v.until === undefined && v.moves === undefined) return null;
  const { books, until } = v;
  if (!isRecord(books) || ![...colours].every((c) => isBooks(books[c as string]))) return 'a house has lost its books';
  if (!isRecord(until) || ![...ids].every((id) => isCount(until[id as string]))) return 'a rider has no contract';
  return Array.isArray(v.moves) && v.moves.every(isMove) ? null : 'nobody knows who came and went';
}
