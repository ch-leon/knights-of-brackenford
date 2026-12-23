// src/labs/knights/villageStart.ts — the two towns the lab can open with, and the address that picks one.
import { KNIGHT_IDS, KNIGHTS, PLACEMENTS, VILLAGE_H, VILLAGE_ROADS, VILLAGE_W, type Placement } from '../../art/knights';
import { newVillage, type Land, type Village } from '../../knights/village';

export const TOWNS = ['small', 'full'] as const;
export type Town = (typeof TOWNS)[number];
export const TOWN_NAMES: Readonly<Record<Town, string>> = { small: 'Small town', full: 'Full town' };

/** Half a town, with gaps on purpose: room by the smithy for an armoury, by the pell yard for a ring. */
const SMALL: readonly Placement[] = [
  { id: 'keep', gx: 7, gy: 0 }, { id: 'chapel', gx: 4, gy: 1 }, { id: 'barracks', gx: 12, gy: 2 },
  { id: 'field', gx: 1, gy: 5 }, { id: 'tavern', gx: 1, gy: 7 }, { id: 'messHall', gx: 3, gy: 7 }, { id: 'market', gx: 6, gy: 7 },
  { id: 'pellYard', gx: 11, gy: 5 }, { id: 'smithy', gx: 12, gy: 7 }, { id: 'stables', gx: 4, gy: 10 }, { id: 'tiltyard', gx: 10, gy: 11 },
];
const LAND: Land = { w: VILLAGE_W, h: VILLAGE_H, rows: VILLAGE_ROADS };

export function startTown(town: Town, seed: number): Village {
  return newVillage({ land: LAND, buildings: town === 'full' ? PLACEMENTS : SMALL, residents: KNIGHT_IDS.map((id) => ({ id, stats: KNIGHTS[id].stats })), seed });
}

/** Read `#knightslab?view=village&town=full&seed=12`. Bad values are ignored. */
export function townFromHash(hash: string): { town: Town; seed: number } {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), seed = Number(q.get('seed'));
  return { town: TOWNS.find((t) => t === q.get('town')) ?? 'small', seed: Number.isInteger(seed) && seed > 0 ? seed : 1 };
}
