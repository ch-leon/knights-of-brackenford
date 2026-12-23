// src/knights/melee/muster.ts — a whole melee as a list of calls: first where your four stand, then one
// for every beat. It is what the season's calendar plays, and the calls are all a save has to keep.
import { branch } from '../people/roll';
import { rivalPlacing, rumour, type Rumour } from './captain';
import { fightBeat, startMelee } from './melee';
import { POSTS, SHOUTS, type Fighter, type Melee, type Placing, type Shout } from './types';

/** Saying nothing is a call too. */
export const WAIT = 'wait';

/** Both sides on the field. Until you have placed yours, `melee` is null. */
export interface Muster {
  readonly seed: number;
  readonly yours: readonly Fighter[];
  readonly theirs: readonly Fighter[];
  /** Where they will stand. Show the rumour, not this. */
  readonly against: Placing;
  readonly placing: Placing | null;
  readonly melee: Melee | null;
}

export const placingCall = (placing: Placing): string => placing.join(' ');
/** Every way to stand four knights, and the placing each one means. */
const PLACES: ReadonlyMap<string, Placing> = new Map(
  POSTS.flatMap((a) => POSTS.flatMap((b) => POSTS.flatMap((c) => POSTS.map((d): [string, Placing] => [placingCall([a, b, c, d]), [a, b, c, d]])))),
);
export const MUSTER_CALLS: readonly string[] = [...PLACES.keys(), ...SHOUTS, WAIT];

export const muster = (seed: number, yours: readonly Fighter[], theirs: readonly Fighter[]): Muster =>
  ({ seed, yours, theirs, against: rivalPlacing(theirs, seed), placing: null, melee: null });

/** One true thing about where they will stand. */
export const rumourAt = ({ seed, against }: Muster): Rumour => rumour(against, seed);

/** Place your four, or fight a beat. With no call they sort it out among themselves. */
export function musterCall(m: Muster, call?: string): Muster {
  if (!m.melee) {
    const placing = call === undefined ? rivalPlacing(m.yours, branch(m.seed, 'yours').int(0, 0x7fffffff)) : PLACES.get(call);
    if (!placing) throw new Error(`Place your knights first: "${call}" is not a way to stand`);
    return { ...m, placing, melee: startMelee({ seed: m.seed, left: { team: m.yours, placing }, right: { team: m.theirs, placing: m.against } }) };
  }
  if (call === undefined) return { ...m, melee: fightBeat(m.melee) };
  const shout = call === WAIT ? null : SHOUTS.find((s) => s === call);
  if (shout === undefined) throw new Error(`"${call}" is not a shout`);
  return { ...m, melee: fightBeat(m.melee, { left: shout }) };
}

/** Every call made for your side so far, its captain's own included. */
export const musterCalls = ({ placing, melee }: Muster): string[] =>
  (placing && melee ? [placingCall(placing), ...melee.beats.map((b): Shout | typeof WAIT => b.shouts.left ?? WAIT)] : []);
