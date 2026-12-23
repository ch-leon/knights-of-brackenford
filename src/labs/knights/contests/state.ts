// src/labs/knights/contests/state.ts — which contest, which knight and which dice, kept in the address.
import type { HouseId } from '../../../art/knights/palette';
import { isKnightId, KNIGHT_IDS, KNIGHTS, type Figure, type KnightId } from '../../../art/knights/roster';
import { CONTEST_IDS, type ContestId } from '../../../knights/contest';
import { makeRecruit } from '../../../knights/people';
import { enter, rivalHouses, type Competition, type Entrant, type RivalHouse } from '../../../knights/tourney';
import { CONTEST_LAB_HASH } from '../route';

export interface LabState { contest: ContestId; knight: KnightId; seed: number }

/** The house the lab plays for. It has money and a name, so nobody is turned away. */
export const HOUSE = { house: 'lastlight-teal', crowns: 999, renown: 99 } as const;

/** `#contestlab?contest=dragons&knight=iri&seed=12`. Anything missing or silly gets a sensible value. */
export function stateFromHash(hash: string, fallback: number): LabState {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), seed = Number(q.get('seed') || NaN);
  return {
    contest: CONTEST_IDS.find((c) => c === q.get('contest')) ?? 'pies', knight: KNIGHT_IDS.find((k) => k === q.get('knight')) ?? 'torra',
    seed: Number.isInteger(seed) && seed > 0 && seed < 1e6 ? seed : fallback,
  };
}
export const hashFor = (s: LabState): string => `${CONTEST_LAB_HASH}?contest=${s.contest}&knight=${s.knight}&seed=${s.seed}`;
/** Another game, the same one every time from the same seed. */
export const nextSeed = (seed: number): number => (seed * 7919 + 104_729) % 99_991 + 1;

export const asEntrant = (id: KnightId): Entrant => ({ id, name: KNIGHTS[id].name, house: HOUSE.house, order: 'Squire', stats: KNIGHTS[id].stats });

/** The same people whichever contest you try, so a rival can become a familiar face. */
const RIVAL_SEED = 7;
export const RIVALS: readonly RivalHouse[] = rivalHouses(RIVAL_SEED, 1, HOUSE.house);

export function open({ contest, knight, seed }: LabState): Competition {
  const entry = enter({ id: `lab-${contest}-${seed}`, competition: contest, season: 1, week: 1, seed }, HOUSE, [asEntrant(knight)], RIVALS);
  if (!entry.ok) throw new Error(entry.message);
  return entry.competition;
}

/** What everybody in it looks like. A passer-by gets a face from their own dice, the same every time. */
export function figuresIn(c: Competition): Record<string, Figure & { house: HouseId }> {
  return Object.fromEntries(c.entrants.map((e, i) => {
    const { look, mount }: Figure = isKnightId(e.id) ? KNIGHTS[e.id] : RIVALS.flatMap((r) => r.riders).find((r) => r.id === e.id) ?? makeRecruit(c.offer.seed + i, { order: e.order });
    return [e.id, { look, mount, house: e.house }];
  }));
}
