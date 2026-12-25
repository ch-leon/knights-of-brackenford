// src/knights/game/village.ts — the village in the house game: the first town, its save and its part of the week.
// The rules of living in it are src/knights/house/villaging.ts, and its screen is ui/screens/village.ts.
import { inTown, VILLAGE_H, VILLAGE_ROADS, VILLAGE_W } from '../../art/knights/village/layout';
import { checkTown, openTown, villageStep, type NewTown, type Town } from '../house';
import type { Land } from '../village';
import type { System } from './system';
import type { Game } from './systems';

/** The land as it is today. A save keeps a copy, which `onThisLand` swaps for this one as it opens. */
const LAND: Land = { w: VILLAGE_W, h: VILLAGE_H, rows: VILLAGE_ROADS };
/** Four buildings, and room for a sparring ring beside the pell yard at (13, 5) in the town. See docs/knights/first-ten-minutes.md. */
const FIRST: Pick<NewTown, 'land' | 'buildings'> = {
  land: LAND,
  buildings: ([{ id: 'keep', gx: 7, gy: 0 }, { id: 'barracks', gx: 12, gy: 2 }, { id: 'field', gx: 1, gy: 5 }, { id: 'pellYard', gx: 11, gy: 5 }] as const).map(inTown),
};
/** A saved village on today's land, so new lanes and woods reach houses that are already being played. If the map itself grows, that needs a step in save/upgrades.ts as well. */
export const onThisLand = (town: Town): Town => ({ ...town, land: LAND });

export const village: System<Game, 'village'> = { id: 'village', fresh: (house) => openTown(house, FIRST), check: checkTown, steps: [villageStep<Game>()] };
