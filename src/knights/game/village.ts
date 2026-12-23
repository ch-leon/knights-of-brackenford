// src/knights/game/village.ts — the village in the house game: the first town, its save and its part of the week.
// The rules of living in it are src/knights/house/villaging.ts, and its screen is ui/screens/village.ts.
import { VILLAGE_H, VILLAGE_ROADS, VILLAGE_W } from '../../art/knights/village/layout';
import { checkTown, openTown, villageStep, type NewTown } from '../house';
import type { System } from './system';
import type { Game } from './systems';

/** Four buildings, and room for a sparring ring beside the pell yard at (13, 5). See docs/knights/first-ten-minutes.md. */
const FIRST: Pick<NewTown, 'land' | 'buildings'> = {
  land: { w: VILLAGE_W, h: VILLAGE_H, rows: VILLAGE_ROADS },
  buildings: [{ id: 'keep', gx: 7, gy: 0 }, { id: 'barracks', gx: 12, gy: 2 }, { id: 'field', gx: 1, gy: 5 }, { id: 'pellYard', gx: 11, gy: 5 }],
};

export const village: System<Game, 'village'> = { id: 'village', fresh: (house) => openTown(house, FIRST), check: checkTown, steps: [villageStep<Game>()] };
