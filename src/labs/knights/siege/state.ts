// src/labs/knights/siege/state.ts — who storms the castle, what each does, and on which seed. No DOM.
import { isKnightId, KNIGHT_IDS, KNIGHTS, type Figure, type HouseId, type KnightId } from '../../../art/knights';
import { makeRecruit, type Order } from '../../../knights/people';
import { bestJobs, JOBS, storm, TEAM, USUAL, type Fighter, type Job, type Jobs, type Storm } from '../../../knights/siege';
import { makeRng } from '../../../utils/rng';
import { SIEGE_LAB_HASH } from '../route';

export const HOUSE: Readonly<Record<'storm' | 'hold', HouseId>> = { storm: 'lastlight-teal', hold: 'dragon' };
/** Five of the eight are yours. The other three are inside, with two hired hands. */
export interface Raid { team: readonly KnightId[]; jobs: Jobs; seed: number }

const FIRST: readonly KnightId[] = ['torra', 'cael', 'pip', 'bram', 'aldous'];
const LETTER: Readonly<Record<Job, string>> = { ram: 'r', bow: 'b', aid: 'a', flag: 'f' };

const fighter = (id: KnightId, camp: 'storm' | 'hold'): Fighter => ({ id, name: KNIGHTS[id].name, house: HOUSE[camp], order: KNIGHTS[id].order as Order, stats: KNIGHTS[id].stats });
export const rivalsOf = (team: readonly KnightId[]): KnightId[] => KNIGHT_IDS.filter((id) => !team.includes(id));
/** Who makes up the numbers inside. The same seed hires the same two. */
const hands = (seed: number): (Fighter & Figure)[] => [0, 1].map((n) => { const r = makeRecruit(seed * 2 + n, { tier: 'solid' }); return { ...r, id: `hand-${n}`, house: HOUSE.hold }; });
export const suggested = (team: readonly KnightId[]): Jobs => bestJobs(team.map((id) => fighter(id, 'storm')), USUAL);

/** Read `#siegelab?team=torra,cael,pip,bram,aldous&jobs=rbfra&seed=12`. Bad values are ignored. */
export function raidFromHash(hash: string, freshSeed: number): Raid {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), asked = (q.get('team') ?? '').split(',').filter(isKnightId), seed = q.get('seed') ?? '';
  const team = new Set(asked).size === TEAM && asked.length === TEAM ? asked : FIRST;
  const jobs = [...(q.get('jobs') ?? '')].map((c) => JOBS.find((j) => LETTER[j] === c)).filter((j): j is Job => j !== undefined);
  return { team, jobs: jobs.length === TEAM ? jobs : suggested(team), seed: /^\d{1,9}$/.test(seed) ? Number(seed) : freshSeed };
}
export const hashFor = (r: Raid): string => `${SIEGE_LAB_HASH}?team=${r.team.join(',')}&jobs=${r.jobs.map((j) => LETTER[j]).join('')}&seed=${r.seed}`;
/** The next seed along: a short number, easy to read out. */
export const nextSeed = (seed: number): number => makeRng(seed + 1).int(1, 99999);

export const stormFor = (r: Raid): Storm => storm(r.seed, r.team.map((id) => fighter(id, 'storm')), [...rivalsOf(r.team).map((id) => fighter(id, 'hold')), ...hands(r.seed).map(({ id, name, house, order, stats }) => ({ id, name, house, order, stats }))]);
export const figuresFor = (r: Raid): Record<string, Figure> => ({ ...KNIGHTS, ...Object.fromEntries(hands(r.seed).map((h) => [h.id, h])) });
