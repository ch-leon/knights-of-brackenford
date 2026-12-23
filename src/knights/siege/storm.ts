// src/knights/siege/storm.ts — a whole siege as a list of calls: first who does what, then one for every
// beat. It is what the season's calendar plays, and the calls are all a save has to keep.
import { branch } from '../people/roll';
import { ownJobs, rivalPosts, rumour, type Rumour } from './captain';
import { startSiege, stormBeat } from './siege';
import { JOBS, SHOUTS, TEAM, type Fighter, type Job, type Jobs, type Posts, type Siege } from './types';

/** Saying nothing is a call too. */
export const WAIT = 'wait';

/** Both sides at the castle. Until you have given out the jobs, `siege` is null. */
export interface Storm {
  readonly seed: number;
  readonly yours: readonly Fighter[];
  readonly theirs: readonly Fighter[];
  /** Where they will be. Show the rumour, not this. */
  readonly against: Posts;
  readonly jobs: Jobs | null;
  readonly siege: Siege | null;
}

export const jobsCall = (jobs: Jobs): string => jobs.join(' ');
/** Every way to give five knights a job each. */
const WAYS: readonly Jobs[] = Array.from({ length: TEAM }).reduce<Job[][]>((all) => all.flatMap((w) => JOBS.map((j) => [...w, j])), [[]]);
const JOBS_BY_CALL: ReadonlyMap<string, Jobs> = new Map(WAYS.map((w) => [jobsCall(w), w]));
export const STORM_CALLS: readonly string[] = [...JOBS_BY_CALL.keys(), ...SHOUTS, WAIT];

export const storm = (seed: number, yours: readonly Fighter[], theirs: readonly Fighter[]): Storm =>
  ({ seed, yours, theirs, against: rivalPosts(theirs, seed), jobs: null, siege: null });

/** One true thing about where they will be. */
export const rumourAt = ({ seed, against }: Storm): Rumour => rumour(against, seed);

/** Give out the jobs, or fight a beat. With no call they sort it out among themselves. */
export function stormCall(s: Storm, call?: string): Storm {
  if (!s.siege) {
    const jobs = call === undefined ? ownJobs(s.yours, branch(s.seed, 'yours').int(0, 0x7fffffff)) : JOBS_BY_CALL.get(call);
    if (!jobs) throw new Error(`Give out the jobs first: "${call}" is not a way to do it`);
    return { ...s, jobs, siege: startSiege({ seed: s.seed, storm: { team: s.yours, jobs }, hold: { team: s.theirs, posts: s.against } }) };
  }
  if (call === undefined) return { ...s, siege: stormBeat(s.siege) };
  const shout = call === WAIT ? null : SHOUTS.find((x) => x === call);
  if (shout === undefined) throw new Error(`"${call}" is not a shout`);
  return { ...s, siege: stormBeat(s.siege, shout) };
}

/** Every call made for your side so far, their own choices included. */
export const stormCalls = ({ jobs, siege }: Storm): string[] => (jobs && siege ? [jobsCall(jobs), ...siege.beats.map((b) => b.shout ?? WAIT)] : []);
