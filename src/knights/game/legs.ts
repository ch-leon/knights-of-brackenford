// src/knights/game/legs.ts — how tired everybody is, yours and the rivals', in the house game. A competition tires
// its riders the moment it is over, so the next page you open says so. The rules are in src/knights/tourney/legs.ts.
import { whereabouts, type HouseKnight, type HouseState } from '../house';
import { legsFor, restedBy, tireBy, tireFrom, tiringOf, TOURNEY_TUNING, type Competition, type Legs, type RivalHouse, type SportId, type Weariness } from '../tourney';
import { isRecord, type System } from './system';
import type { Game } from './systems';

const { legs: T } = TOURNEY_TUNING;

export interface LegsState { /** By rider id, for life. */ tiredness: Weariness }

export const legsIn = (game: Pick<Game, 'legs'>, id: string): Legs => legsFor(game.legs.tiredness[id]);
/** How they would be the day after one of these. */
export const legsAfter = (game: Pick<Game, 'legs'>, id: string, sport?: SportId): Legs => legsFor(tireBy(game.legs.tiredness[id], tiringOf(sport)));

/** For the entry desk and the draw: the word, if it makes any difference. */
export function heavy(state: LegsState, id: string): { legs?: Legs } {
  const legs = legsFor(state.tiredness[id]);
  return T.off[legs] ? { legs } : {};
}
export const tiredRiders = (state: LegsState, houses: readonly RivalHouse[]): RivalHouse[] => houses.map((h) => ({ ...h, riders: h.riders.map((r) => ({ ...r, ...heavy(state, r.id) })) }));

/**
 * The end of a week, once everything has been ridden. `ridden` has tired its riders already, and `others` are the ones ridden
 * without you. A quest tires whoever is on it, the liege's errands neither tire nor rest, and everybody else has had a week at home.
 */
export function afterTheWeek({ tiredness }: LegsState, house: HouseState, rivals: readonly RivalHouse[], ridden: readonly Competition[], others: readonly Competition[]): LegsState {
  const now = others.reduce(tireFrom, tiredness), rode = new Set([...ridden, ...others].flatMap((c) => c.entrants.map((e) => e.id))), next: Record<string, number> = {};
  const put = (id: string, n: number): void => { if (n > 0) next[id] = n; };
  const yours = ({ id, age }: HouseKnight): number => {
    const at = whereabouts(house, id), n = now[id] ?? 0;
    if (at.at === 'busy' && at.errand.kind === 'quest') return tireBy(n, T.quest);
    return rode.has(id) || (at.at === 'busy' && at.errand.kind === 'duty') ? n : restedBy(n, age);
  };
  for (const k of house.knights) put(k.id, yours(k));
  for (const { id, age } of rivals.flatMap((h) => h.riders)) put(id, rode.has(id) ? now[id] ?? 0 : restedBy(now[id], age));
  return { tiredness: next };
}

export const legs: System<Game, 'legs'> = {
  id: 'legs',
  fresh: () => ({ tiredness: {} }),
  check: (v) => (isRecord(v) && isRecord(v.tiredness) && Object.values(v.tiredness).every((n) => Number.isFinite(n) && (n as number) >= 0) ? null : 'somebody is tired beyond counting'),
};
