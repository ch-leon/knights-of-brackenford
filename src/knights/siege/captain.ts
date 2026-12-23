// src/knights/siege/captain.ts — how either side runs itself when nobody is telling it what to do: who
// gets which job, what gets shouted, who runs where inside, and what is overheard the night before.
import type { StatId } from '../../art/knights/roster';
import { branch, weighted } from '../people/roll';
import { SIEGE_TUNING as T } from './tuning';
import { JOBS, POSTS, SHOUTS, TEAM, type Camp, type Fighter, type Job, type Jobs, type Man, type Post, type Posts, type Shout, type Siege } from './types';

const weigh = ({ stats }: Pick<Fighter, 'stats'>, by: object): number => (Object.entries(by) as [StatId, number][]).reduce((sum, [stat, share]) => sum + stats[stat] * share, 0);
/** How well a knight suits a job, on the same scale as their stats. */
export const fit = (who: Pick<Fighter, 'stats'>, job: Job): number => weigh(who, T.fit[job]);
/** How much use they are here: as good as the job they do best. */
export const siegecraft = (who: Pick<Fighter, 'stats'>): number => Math.max(...JOBS.map((j) => fit(who, j)));

/** The best way to deal out `counts` of each thing among five knights. */
function share<K extends string>(team: readonly Fighter[], counts: Readonly<Record<K, number>>, suits: (who: Fighter, k: K) => number): K[] {
  let best: K[] = [], top = -Infinity;
  const deal = (i: number, left: Record<K, number>, so: K[], sum: number): void => {
    if (i === team.length) { if (sum > top) { top = sum; best = so; } return; }
    for (const k of Object.keys(counts) as K[]) if (left[k] > 0) deal(i + 1, { ...left, [k]: left[k] - 1 }, [...so, k], sum + suits(team[i]!, k));
  };
  deal(0, { ...counts }, [], 0);
  return best;
}
export type JobCounts = Readonly<Record<Job, number>>;
/** Every way to split five knights between the four jobs. */
export const SPLITS: readonly JobCounts[] = Array.from({ length: TEAM + 1 }, (_, ram) => Array.from({ length: TEAM + 1 - ram }, (_, bow) =>
  Array.from({ length: TEAM + 1 - ram - bow }, (_, aid) => ({ ram, bow, aid, flag: TEAM - ram - bow - aid })))).flat(2);
export const bestJobs = (team: readonly Fighter[], counts: JobCounts): Jobs => share(team, counts, fit);

const jobCounts = ([ram, bow, aid, flag]: readonly number[]): JobCounts => ({ ram: ram!, bow: bow!, aid: aid!, flag: flag! });
/** A bit of everything, with whoever suits it. */
export const USUAL: JobCounts = { ram: 2, bow: 1, aid: 1, flag: 1 };
/** Splits a side would think of for itself, by ram, bow, aid and flag. */
const LIKES = ['2-1-1-1', '2-2-0-1', '3-1-0-1', '2-1-0-2', '1-2-1-1', '2-2-1-0', '3-1-1-0', '0-3-1-1', '0-2-1-2', '3-0-1-1'].map((s) => jobCounts(s.split('-').map(Number)));
/** Whatever suits these five, give or take an argument about it. */
export function ownJobs(team: readonly Fighter[], seed: number): Jobs {
  const rng = branch(seed, 'jobs');
  const plans = LIKES.map((c) => { const jobs = bestJobs(team, c); return { jobs, worth: jobs.reduce((n, j, i) => n + fit(team[i]!, j), 0) + rng.next() * T.captain.argue }; });
  return plans.reduce((a, b) => (b.worth > a.worth ? b : a)).jobs;
}

/** How rivals like to fill a castle, by wall, gate and yard. */
const TASTES = { '2-1-2': 4, '3-1-1': 4, '2-2-1': 4, '3-0-2': 2, '1-2-2': 2, '4-0-1': 1, '1-1-3': 1 } as const;
export function rivalPosts(team: readonly Fighter[], seed: number): Posts {
  const [wall, gate, yard] = weighted(branch(seed, 'posts'), TASTES).split('-').map(Number) as [number, number, number];
  return share<Post>(team, { wall, gate, yard }, (who, p) => weigh(who, T.holds[p]));
}

export interface Rumour { post: Post; count: number; text: string }
/** One true thing about where they will be, overheard before you give out the jobs. */
export function rumour(posts: Posts, seed: number): Rumour {
  const post = branch(seed, 'rumour').pick(POSTS), count = posts.filter((p) => p === post).length;
  const many = ['none', 'one', 'two', 'three', 'four', 'all five'][count]!;
  return { post, count, text: `Overheard at supper: ${many} of them will be ${{ wall: 'up on the wall', gate: 'leaning on the gate', yard: 'sat by the flag' }[post]}.` };
}

export const going = <M extends Man>(men: readonly M[], camp?: Camp): M[] => men.filter((m) => m.wind > 0 && (!camp || m.camp === camp));
export const at = (men: readonly Man[], camp: Camp, ...places: readonly Man['at'][]): Man[] => going(men, camp).filter((m) => places.includes(m.at));

const sneaky = (k: Man): boolean => k.camp === 'storm' && k.job === 'flag';
/** Who each guard in the yard picks, by id: spread out, and whoever came for the flag is the last to be noticed. Anyone in the yard nobody picks is free to climb the pole. */
export function minding(men: readonly Man[]): { by: ReadonlyMap<string, string>; free: readonly Man[] } {
  const raiders = at(men, 'storm', 'yard', 'pole').sort((a, b) => Number(sneaky(a)) - Number(sneaky(b))), guards = at(men, 'hold', 'yard');
  const by = new Map(raiders.length ? guards.map((g, n) => [g.who.id, raiders[n % raiders.length]!.who.id] as const) : []), picked = new Set(by.values());
  return { by, free: raiders.filter((k) => !picked.has(k.who.id)) };
}

export function shoutsLeft(s: Siege): number {
  const led = going(s.men, 'storm').some((k) => k.who.order === 'Commander');
  return Math.max(0, T.shouts + (led ? T.commander : 0) - s.beats.filter((b) => b.shout).length);
}
/** Whether a shout would do anything now. */
export function canShout(s: Siege, shout: Shout): boolean {
  if (s.verdict || !shoutsLeft(s)) return false;
  if (shout === 'heave') return s.gate < 1 && going(s.men, 'storm').some((k) => k.camp === 'storm' && k.job === 'ram');
  // Nobody falls for the duck twice, and there has to be somebody up there to fall for it.
  return shout !== 'duck' || (!s.beats.some((b) => b.shout === 'duck') && at(s.men, 'hold', 'wall').length > 0);
}

/** What a sensible captain would shout now, or null to save it. */
export function likelyShout(s: Siege): Shout | null {
  if (!shoutsLeft(s) || s.heeding) return null;
  const wall = at(s.men, 'hold', 'wall').length, sore = going(s.men, 'storm').filter((k) => k.wind < k.full * 0.45).length, door = at(s.men, 'storm', 'door'), ladder = at(s.men, 'storm', 'ladder').length;
  if (ladder && canShout(s, 'duck')) return 'duck';
  if (door.length >= 2 && canShout(s, 'heave')) return 'heave';
  return wall >= 2 && sore >= 2 && canShout(s, 'cover') ? 'cover' : null;
}
/** Knights left to themselves know the right shout more often than they get round to it. */
export function ownShout(s: Siege, roll: number): Shout | null {
  const shout = likelyShout(s);
  return shout && SHOUTS.includes(shout) && roll < T.captain[shout] ? shout : null;
}

/** One rival changes places in a beat, at most: down to the flag when it needs them, or up to an empty wall. */
export function reinforce(s: Pick<Siege, 'gate' | 'men'>): { who: Man; to: 'wall' | 'yard' } | null {
  const wall = at(s.men, 'hold', 'wall'), gate = at(s.men, 'hold', 'gate'), yard = at(s.men, 'hold', 'yard'), raiders = at(s.men, 'storm', 'yard', 'pole').length;
  const freshest = (men: readonly Man[]): Man => men.reduce((a, b) => (b.wind > a.wind ? b : a));
  if (raiders > yard.length) { const from = gate.length ? gate : wall; return from.length ? { who: freshest(from), to: 'yard' } : null; }
  if (!wall.length && s.gate < 1 && !raiders) { const from = yard.length > 1 ? yard : gate; return from.length ? { who: freshest(from), to: 'wall' } : null; }
  return null;
}
