// src/knights/game/houses.ts — the seven rival houses in the house game. Everything that wants a rival asks
// here, never the seed: `rivalsOf(game)` for everybody, `houseOfRider(game, id)` for where one of them rides.
import type { HouseId } from '../../art/knights';
import { checkHouses, foundHouses, houseOf, type HouseOf, type HousesState } from '../houses';
import type { RivalHouse } from '../tourney';
import type { System } from './system';
import type { Game } from './systems';

type Known = Pick<Game, 'houses'>;

/** The village asks for every frame, so who is where is only worked out once. */
const known = new WeakMap<HousesState, HouseOf>();

/** The seven rival houses this season, always in the same order. */
export const rivalsOf = ({ houses }: Known): readonly RivalHouse[] => houses.houses;
/** Looks up which house a rider is in today. The rules in src/knights/rivals/ take one of these. */
export function lookUp({ houses }: Known): HouseOf {
  let of = known.get(houses);
  if (!of) known.set(houses, of = houseOf(houses.houses));
  return of;
}
/** The house a rider rides for today, or null for your own knights and anybody passing through. */
export const houseOfRider = (game: Known, id: string): HouseId | null => lookUp(game)(id);

/** They have their birthdays, and hang up their lances, in ageing.ts. */
export const houses: System<Game, 'houses'> = {
  id: 'houses',
  fresh: (house) => foundHouses(house.seed, house.season, house.colours),
  check: checkHouses,
};
