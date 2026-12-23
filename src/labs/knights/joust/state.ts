// src/labs/knights/joust/state.ts — who is riding, on which seed, and how fast it plays. No DOM.
import { isKnightId, KNIGHT_IDS, KNIGHTS, type KnightId } from '../../../art/knights';
import { jouster, rivalHouse, startJoust, type JoustMatch } from '../../../match/joust';
import { makeRng } from '../../../utils/rng';
import { JOUST_LAB_HASH } from '../route';
import { DEFAULT_VIEW, VIEWS, type ViewId } from './view';

export const SPEEDS = [1, 1.5, 2] as const;
export type Speed = (typeof SPEEDS)[number];

export interface Bout { left: KnightId; right: KnightId; seed: number }

const nextKnight = (id: KnightId): KnightId => KNIGHT_IDS[(KNIGHT_IDS.indexOf(id) + 1) % KNIGHT_IDS.length]!;

/** What the address holds: who rides on which seed, and how it is being watched. */
export interface Opening { bout: Bout; speed: Speed; view: ViewId }

/** Read `#joustlab?left=torra&right=bram&seed=12&speed=2&view=side`. Bad values are ignored. */
export function boutFromHash(hash: string, freshSeed: number): Opening {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), seed = q.get('seed') ?? '';
  const l = q.get('left'), r = q.get('right'), left = isKnightId(l) ? l : 'torra', right = isKnightId(r) ? r : 'bram';
  return {
    bout: { left, right: right === left ? nextKnight(left) : right, seed: /^\d{1,9}$/.test(seed) ? Number(seed) : freshSeed },
    speed: SPEEDS.find((s) => String(s) === q.get('speed')) ?? 1,
    view: VIEWS.find((v) => v === q.get('view')) ?? DEFAULT_VIEW,
  };
}

/** The usual view and speed are left out, which keeps the address short. */
export const hashFor = (b: Bout, speed: Speed, view: ViewId = DEFAULT_VIEW): string => `${JOUST_LAB_HASH}?left=${b.left}&right=${b.right}&seed=${b.seed}${speed === 1 ? '' : `&speed=${speed}`}${view === DEFAULT_VIEW ? '' : `&view=${view}`}`;

/** Swap a rider in. Picking the knight on the other side trades places: nobody rides against themselves. */
export function seat(b: Bout, side: 'left' | 'right', id: KnightId): Bout {
  const far = side === 'left' ? 'right' : 'left';
  return { ...b, [side]: id, [far]: b[far] === id ? b[side] : b[far] };
}

/** The next seed along: a short number, easy to read out. */
export const nextSeed = (seed: number): number => makeRng(seed + 1).int(1, 99999);

export function matchFor(b: Bout): JoustMatch {
  return startJoust({ seed: b.seed, left: jouster(b.left), right: jouster(b.right, rivalHouse(b.right, KNIGHTS[b.left].house)) });
}
