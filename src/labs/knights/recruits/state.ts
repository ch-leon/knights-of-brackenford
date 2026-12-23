// src/labs/knights/recruits/state.ts — what the recruit lab is showing, and its address. No DOM.
import { MODES, STATES, TEMPERS, inTemper, type Mode, type State, type Temper } from '../../../art/knights';
import { boardAt, HOUSE_SIZE, makeHousehold, ORDERS, type HiringBoard, type Order, type Recruit } from '../../../knights/people';
import { makeRng } from '../../../utils/rng';
import { RECRUIT_LAB_HASH } from '../route';

export const VIEWS = ['board', 'gallery'] as const;
export type View = (typeof VIEWS)[number];
/** Who is in the gallery: one house's worth, a crowd to judge variety by, or the eight named knights to compare with. */
export const CROWDS = ['house', 'crowd', 'eight'] as const;
export type Crowd = (typeof CROWDS)[number];
export const CROWD_SIZE: Readonly<Record<Crowd, number>> = { house: HOUSE_SIZE, crowd: 48, eight: 8 };
export const PICTURES = ['face', ...MODES] as const;
export type Picture = (typeof PICTURES)[number];

export interface LabState {
  view: View;
  seed: number;
  week: number;
  crowd: Crowd;
  picture: Picture;
  order: Order | 'all';
  /** Everyone in one house's colours, as they would be once hired. */
  matching: boolean;
  /** Everyone as rivals with a history with you, or null for their usual faces. */
  temper: Temper | null;
  /** Whose card is open: a place on the board or in the gallery. */
  open: number | null;
  mode: Mode;
  action: State;
}

export const LAST_SEED = 99999, LAST_WEEK = 200;
const oneOf = <T extends string>(all: readonly T[], v: string | null): T | undefined => all.find((x) => x === v);
export const inRange = (n: number, low: number, high: number): number => (Number.isFinite(n) ? Math.max(low, Math.min(high, Math.trunc(n))) : low);

/** Read `#recruitlab?view=gallery&seed=12&crowd=crowd&picture=mounted&open=3`. Bad values are ignored. */
export function stateFromHash(hash: string): LabState {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), get = (k: string): string | null => q.get(k);
  const s: LabState = {
    view: oneOf(VIEWS, get('view')) ?? 'board', seed: inRange(Number(get('seed') ?? 1), 0, LAST_SEED), week: inRange(Number(get('week') ?? 1), 1, LAST_WEEK),
    crowd: oneOf(CROWDS, get('crowd')) ?? 'crowd', picture: oneOf(PICTURES, get('picture')) ?? 'face', order: oneOf(ORDERS, get('order')) ?? 'all',
    matching: get('matching') === '1', temper: oneOf(TEMPERS, get('temper')) ?? null, open: null, mode: oneOf(MODES, get('mode')) ?? 'foot', action: oneOf(STATES, get('action')) ?? 'idle',
  };
  const open = Number(get('open') ?? NaN);
  return { ...s, open: Number.isInteger(open) && open >= 0 && open < cast(s).length ? open : null };
}

export function hashFor(s: LabState): string {
  const q = new URLSearchParams({ view: s.view, seed: String(s.seed) });
  if (s.view === 'board') q.set('week', String(s.week));
  else {
    q.set('crowd', s.crowd); q.set('picture', s.picture);
    if (s.order !== 'all') q.set('order', s.order);
    if (s.matching) q.set('matching', '1');
    if (s.temper) q.set('temper', s.temper);
  }
  if (s.open !== null) { q.set('open', String(s.open)); q.set('mode', s.mode); q.set('action', s.action); }
  return `${RECRUIT_LAB_HASH}?${q}`;
}

/** So the gallery isn't the board's people over again in other jobs. */
const GALLERY = 1_000_000;
let board: { key: string; made: HiringBoard } | undefined, crowd: { key: string; made: Recruit[] } | undefined;
export function boardFor(s: Pick<LabState, 'seed' | 'week'>): HiringBoard {
  const key = `${s.seed}/${s.week}`;
  if (board?.key !== key) board = { key, made: boardAt(s.seed, s.week) };
  return board.made;
}
export function crowdFor(s: Pick<LabState, 'seed' | 'crowd' | 'order' | 'temper'>): Recruit[] {
  if (s.crowd === 'eight') return [];
  const key = `${s.seed}/${s.crowd}/${s.order}`;
  if (crowd?.key !== key) crowd = { key, made: makeHousehold(makeRng(s.seed + GALLERY), CROWD_SIZE[s.crowd], s.order === 'all' ? {} : { order: s.order }) };
  return s.temper ? crowd.made.map((r) => inTemper(r, s.temper)) : crowd.made;
}
/** Everyone whose card can be opened from here, in the order they are shown. */
export const cast = (s: LabState): readonly Recruit[] => (s.view === 'board' ? boardFor(s).candidates.map((c) => c.recruit) : crowdFor(s));
