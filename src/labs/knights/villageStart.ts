// src/labs/knights/villageStart.ts — the two towns the lab can open with, and the address that picks one.
import { inTown, KNIGHT_IDS, KNIGHTS, PLACEMENTS, VILLAGE_H, VILLAGE_ROADS, VILLAGE_W, type Placement } from '../../art/knights';
import { makeHousehold, makeRecruit, type Recruit } from '../../knights/people';
import { makeRng } from '../../utils/rng';
import { hiredId } from './folk';
import { HABITS } from './villageHabits';
import { newVillage, type Land, type Village } from '../../knights/village';

export const TOWNS = ['small', 'full'] as const;
export type Town = (typeof TOWNS)[number];
export const TOWN_NAMES: Readonly<Record<Town, string>> = { small: 'Small town', full: 'Full town' };

/** Half a town, with gaps on purpose: room by the smithy for an armoury, by the pell yard for a ring. */
const SMALL: readonly Placement[] = ([
  { id: 'keep', gx: 7, gy: 0 }, { id: 'chapel', gx: 4, gy: 1 }, { id: 'barracks', gx: 12, gy: 2 },
  { id: 'field', gx: 1, gy: 5 }, { id: 'tavern', gx: 1, gy: 7 }, { id: 'messHall', gx: 3, gy: 7 }, { id: 'market', gx: 6, gy: 7 },
  { id: 'pellYard', gx: 11, gy: 5 }, { id: 'smithy', gx: 12, gy: 7 }, { id: 'stables', gx: 4, gy: 10 }, { id: 'tiltyard', gx: 10, gy: 11 },
] satisfies Placement[]).map(inTown);
const LAND: Land = { w: VILLAGE_W, h: VILLAGE_H, rows: VILLAGE_ROADS };

/** Who lives there: the eight named knights, or eight for hire, new ones for each seed, or one with each odd habit. */
export const FOLK = ['named', 'hired', 'quirks'] as const;
export type Folk = (typeof FOLK)[number];
export const FOLK_NAMES: Readonly<Record<Folk, string>> = { named: 'The eight', hired: 'Hired knights', quirks: 'Odd habits' };

/** One hired knight for each thing traits make people do in the village, new ones for each seed. */
function oddOnes(seed: number): Recruit[] {
  return Object.keys(HABITS).map((h, i) => { let n = seed * 1000 + i * 100; while (!makeRecruit(n).traits.includes(h)) n++; return makeRecruit(n); });
}

export function startTown(town: Town, seed: number, folk: Folk = 'named'): Village {
  const residents = folk !== 'named' ? (folk === 'quirks' ? oddOnes(seed) : makeHousehold(makeRng(seed), KNIGHT_IDS.length)).map((r) => ({ id: hiredId(r), stats: r.stats })) : KNIGHT_IDS.map((id) => ({ id, stats: KNIGHTS[id].stats }));
  return newVillage({ land: LAND, buildings: town === 'full' ? PLACEMENTS : SMALL, residents, seed });
}

/** Read `#knightslab?view=village&town=full&seed=12`. Bad values are ignored. */
export function townFromHash(hash: string): { town: Town; seed: number } {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), seed = Number(q.get('seed'));
  return { town: TOWNS.find((t) => t === q.get('town')) ?? 'small', seed: Number.isInteger(seed) && seed > 0 ? seed : 1 };
}

/** `&folk=hired` fills the town with knights for hire, `&folk=quirks` with the ones whose traits show in what they do. */
export const folkFromHash = (hash: string): Folk => FOLK.find((f) => f === new URLSearchParams(hash.split('?')[1] ?? '').get('folk')) ?? 'named';
