// src/knights/houses/houses.ts — the seven rival houses and their riders, as the save keeps them. They are
// dealt from the seed once, when a house is founded, and from then on the save is the truth about them.
//
// A rider's id is theirs for life and says nothing about their house: look that up with `houseOf`.
import { isHouseId, type HouseId } from '../../art/knights/palette';
import { STAT_IDS } from '../../art/knights/roster';
import type { Rng } from '../../utils/rng';
import { isPassing, newcomer, rivalHouses, yearOlder, type Rival, type RivalHouse } from '../tourney/field';
import { STYLE_IDS } from '../rivals/styles';

/** Save it with the house. Always the same seven, in the same order. */
export interface HousesState {
  /** The season their riders were last brought up to. */
  season: number;
  houses: readonly RivalHouse[];
}

/** The seven houses as the seed deals them. A game saved before they were kept gets the very people it already knew. */
export const foundHouses = (seed: number, season: number, yours: HouseId): HousesState => ({ season, houses: rivalHouses(seed, season, yours) });

/** Everybody a year on, as a season ends, and somebody new in the place of each rider in `going`. `dice` are a rider's own, this season, and `known` is names nobody new may have. */
export function newSeason({ season, houses }: HousesState, seed: number, going: readonly string[], known: readonly string[], dice: (riderId: string) => Rng): { state: HousesState; swaps: { gone: Rival; came: Rival }[] } {
  const swaps: { gone: Rival; came: Rival }[] = [];
  let all = houses.flatMap((h) => h.riders.map((r) => (going.includes(r.id) ? r : yearOlder(r, dice(r.id)))));
  for (const gone of all.filter((r) => going.includes(r.id))) {
    const came = newcomer(seed, season + 1, swaps.length, gone, all, known);
    swaps.push({ gone, came }); all = all.map((r) => (r === gone ? came : r));
  }
  let at = 0;
  return { swaps, state: { season: season + 1, houses: houses.map((h) => ({ ...h, riders: h.riders.map(() => all[at++]!) })) } };
}

/** Which house a rider rides for today, or null if it is none of the seven: one of yours, or somebody passing through. */
export type HouseOf = (riderId: string) => HouseId | null;
export function houseOf(houses: readonly RivalHouse[]): HouseOf {
  const at = new Map(houses.flatMap((h) => h.riders.map((r) => [r.id, h.house] as const)));
  return (id) => at.get(id) ?? null;
}

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const SEVEN = 7;

/** What is wrong with a saved set of houses, or null. */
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
  return colours.size === SEVEN && v.houses.length === SEVEN ? null : 'there are not seven houses';
}
