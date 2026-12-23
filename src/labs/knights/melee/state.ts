// src/labs/knights/melee/state.ts — whose side everyone is on, where yours stand, and on which seed. No DOM.
import { isKnightId, KNIGHT_IDS, KNIGHTS, type HouseId, type KnightId } from '../../../art/knights';
import { bestPlacing, POSTS, rivalPlacing, rumour, startMelee, TEAM, type Fighter, type Melee, type Placing, type Post, type Rumour } from '../../../knights/melee';
import type { Order } from '../../../knights/people';
import { makeRng } from '../../../utils/rng';
import { MELEE_LAB_HASH } from '../route';

export const HOUSE: Readonly<Record<'left' | 'right', HouseId>> = { left: 'lastlight-teal', right: 'dragon' };
/** Four of the eight are yours. The other four are not happy about it. */
export interface Bout { team: readonly KnightId[]; placing: Placing; seed: number }

const FIRST: readonly KnightId[] = ['torra', 'cael', 'pip', 'osric'];
const LETTER: Readonly<Record<Post, string>> = { front: 'f', flank: 's', banner: 'b' };

export const fighter = (id: KnightId, side: 'left' | 'right'): Fighter => ({ id, name: KNIGHTS[id].name, house: HOUSE[side], order: KNIGHTS[id].order as Order, stats: KNIGHTS[id].stats });
export const rivalsOf = (team: readonly KnightId[]): KnightId[] => KNIGHT_IDS.filter((id) => !team.includes(id));
/** Somewhere sensible to stand them, to change or not. */
export const suggested = (team: readonly KnightId[]): Placing => bestPlacing(team.map((id) => fighter(id, 'left')), { front: 2, flank: 1, banner: 1 });

/** Read `#meleelab?team=torra,cael,pip,osric&place=fbsf&seed=12`. Bad values are ignored. */
export function boutFromHash(hash: string, freshSeed: number): Bout {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), asked = (q.get('team') ?? '').split(',').filter(isKnightId), seed = q.get('seed') ?? '';
  const team = new Set(asked).size === TEAM && asked.length === TEAM ? asked : FIRST;
  const place = [...(q.get('place') ?? '')].map((c) => POSTS.find((p) => LETTER[p] === c)).filter((p): p is Post => p !== undefined);
  return { team, placing: place.length === TEAM ? place : suggested(team), seed: /^\d{1,9}$/.test(seed) ? Number(seed) : freshSeed };
}
export const hashFor = (b: Bout): string => `${MELEE_LAB_HASH}?team=${b.team.join(',')}&place=${b.placing.map((p) => LETTER[p]).join('')}&seed=${b.seed}`;
/** The next seed along: a short number, easy to read out. */
export const nextSeed = (seed: number): number => makeRng(seed + 1).int(1, 99999);

const theirs = (b: Bout): { team: Fighter[]; placing: Placing } => { const team = rivalsOf(b.team).map((id) => fighter(id, 'right')); return { team, placing: rivalPlacing(team, b.seed) }; };
export const meleeFor = (b: Bout): Melee => startMelee({ seed: b.seed, left: { team: b.team.map((id) => fighter(id, 'left')), placing: b.placing }, right: theirs(b) });
export const rumourFor = (b: Bout): Rumour => rumour(theirs(b).placing, b.seed);
