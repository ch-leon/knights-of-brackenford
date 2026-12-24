// src/knights/game/houses.ts — the seven rival houses in the house game. Everything that wants a rival asks
// here, never the seed: `rivalsOf(game)` for everybody, `houseOfRider(game, id)` for where one of them rides.
import type { HouseId } from '../../art/knights';
import { checkHouses, foundHouses, houseOf, inSeason, type HouseOf, type HousesState } from '../houses';
import type { RivalHouse } from '../tourney';
import type { System } from './system';
import type { Game } from './systems';

type Known = Pick<Game, 'houses' | 'house'>;

/** The village asks for every frame, so each set of houses is only worked out once. */
const known = new WeakMap<HousesState, { season: number; now: HousesState; of: HouseOf }>();
function now({ houses, house: { season } }: Known): { now: HousesState; of: HouseOf } {
  let k = known.get(houses);
  if (k?.season !== season) { const today = inSeason(houses, season); known.set(houses, k = { season, now: today, of: houseOf(today.houses) }); }
  return k!;
}

/** The seven rival houses this season, always in the same order. */
export const rivalsOf = (game: Known): readonly RivalHouse[] => now(game).now.houses;
/** Looks up which house a rider is in today. The rules in src/knights/rivals/ take one of these. */
export const lookUp = (game: Known): HouseOf => now(game).of;
/** The house a rider rides for today, or null for your own knights and anybody passing through. */
export const houseOfRider = (game: Known, id: string): HouseId | null => lookUp(game)(id);

export const houses: System<Game, 'houses'> = {
  id: 'houses',
  fresh: (house) => foundHouses(house.seed, house.season, house.colours),
  check: checkHouses,
  morning: (game) => { const { now: today } = now(game); return today === game.houses ? game : { ...game, houses: today }; },
};
