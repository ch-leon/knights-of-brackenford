// src/labs/knights/letters/state.ts — the game the letter lab plays with, its address, and its pretend jousts. No DOM.
import type { HouseId } from '../../../art/knights/palette';
import { atHome, endWeek, newHouse } from '../../../knights/house';
import { neighboursStep, startNeighbours, type HasNeighbours } from '../../../knights/neighbours';
import { COMPETITIONS, rivalHouses } from '../../../knights/tourney';
import { seedFromHash } from '../quests/state';
import { LETTER_LAB_HASH } from '../route';

export { nextSeed } from '../quests/state';
export { seedFromHash };
export const hashFor = (seed: number): string => `${LETTER_LAB_HASH}?seed=${seed}`;

export function startLab(seed: number): HasNeighbours {
  const house = newHouse({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
  return { house, neighbours: startNeighbours(house) };
}
export const turnWeek = (game: HasNeighbours): HasNeighbours => endWeek(game, [neighboursStep()]);

/** Pretend you met this house at the Pig Fair. The main game tells the neighbours about real competitions instead. */
export function pretendMet(game: HasNeighbours, house: HouseId, youWon: boolean): HasNeighbours {
  const { house: h, neighbours: s } = game, knight = (atHome(h)[0] ?? h.knights[0]!).name;
  const rider = rivalHouses(h.seed, h.season, h.colours).find((r) => r.house === house)!.riders[0]!.name;
  return { ...game, neighbours: { ...s, met: [...s.met.filter((m) => m.house !== house), { house, youWon, knight, rider, title: COMPETITIONS.pigfair.title }] } };
}
