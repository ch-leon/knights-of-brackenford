// The wooden castle stormed over and over, to see whether who does what matters, whether any one split is
// always right, and what each class and stat brings. Used by siege.test.ts; for the tables, run:
//   SIEGE_SURVEY=1000 npx vite-node tests/knights/siegeBots.ts
import { STAT_IDS } from '../../src/art/knights/roster';
import { bestJobs, canShout, JOBS, likelyShout, ownJobs, rivalPosts, SHOUTS, simulateSiege, SPLITS, USUAL, type Fighter, type JobCounts, type Jobs, type Siege, type SiegePlan } from '../../src/knights/siege';
import { ORDERS, type Order } from '../../src/knights/people';
import { makeRng } from '../../src/utils/rng';
import { hired, plain } from './meleeBots';

const FIVE = [0, 1, 2, 3, 4];
/** Five hired knights of five different classes, a different five for each seed. */
export const mixed = (tag: string, seed: number): Fighter[] => {
  const orders = makeRng(seed).shuffle(ORDERS);
  return FIVE.map((i) => hired(`${tag}${i}`, seed * 31 + i * 7 + (tag === 'l' ? 0 : 500_009), orders[i]!));
};
export const five = (order: Order, seed: number): Fighter[] => FIVE.map((i) => hired(`l${i}`, seed * 31 + i * 7, order));
export const level = (n: number, more: Parameters<typeof plain>[2] = {}): Fighter[] => FIVE.map((i) => plain(`l${i}`, n, more));

export const silent: SiegePlan = () => null;
export const sensible: SiegePlan = (s) => likelyShout(s);
export const random = (seed: number): SiegePlan => {
  const rng = makeRng(seed);
  return (s) => { const open = SHOUTS.filter((x) => canShout(s, x)); return open.length && rng.next() < 0.25 ? rng.pick(open) : null; };
};
export interface Tally { win: number; beats: number; by: Record<string, number> }
/** The stormers' share of `n` sieges, against five hired knights unless told otherwise. */
export function assault(n: number, team: (i: number) => readonly Fighter[], jobs: (team: readonly Fighter[], i: number) => Jobs = (t, i) => ownJobs(t, i * 13 + 5), plan?: (i: number) => SiegePlan, rivals: (i: number) => readonly Fighter[] = (i) => mixed('r', i)): Tally {
  const by: Record<string, number> = {}; let win = 0, beats = 0;
  for (let i = 1; i <= n; i++) {
    const t = team(i), r = rivals(i), s: Siege = simulateSiege({ seed: i * 7919, storm: { team: t, jobs: jobs(t, i) }, hold: { team: r, posts: rivalPosts(r, i * 17 + 3) } }, plan?.(i));
    win += s.verdict!.winner === 'storm' ? 1 : 0; beats += s.beats.length; by[s.verdict!.by] = (by[s.verdict!.by] ?? 0) + 1 / n;
  }
  return { win: win / n, beats: beats / n, by };
}
export const splitName = (c: JobCounts): string => JOBS.map((j) => c[j]).join('-');
export const as = (c: JobCounts) => (t: readonly Fighter[]): Jobs => bestJobs(t, c);

const asked = Number(process.env['SIEGE_SURVEY'] ?? 0);
if (asked) {
  const part = process.env['SIEGE_PART'], on = (name: string): boolean => !part || part === name;
  const pc = (v: number): string => `${Math.round(v * 100)}%`.padStart(4), n = asked, mix = (i: number): Fighter[] => mixed('l', i);
  if (on('splits')) {
  const usual = assault(n, mix);
  console.log(`left to themselves ${pc(usual.win)}, ${usual.beats.toFixed(1)} beats,`, Object.entries(usual.by).map(([k, v]) => `${k} ${pc(v)}`).join(', '));
  console.log('\nsplit (ram-bow-aid-flag), mixed fives, best use of them');
  const rows = SPLITS.map((c) => ({ c, win: assault(n, mix, as(c)).win })).sort((a, b) => b.win - a.win);
  console.log(rows.map((r) => `${splitName(r.c)} ${pc(r.win)}`).join('\n'));
  }
  if (on('rest')) {
  console.log('\nshouts:', `never ${pc(assault(n, mix, as(USUAL), () => silent).win)}  random ${pc(assault(n, mix, as(USUAL), random).win)}  sensible ${pc(assault(n, mix, as(USUAL), () => sensible).win)}`);
  const wrong = (t: readonly Fighter[]): Jobs => { const j = bestJobs(t, USUAL); return [...j.slice(1), j[0]!]; };
  console.log('everyone in the next one along\'s job:', pc(assault(n, mix, wrong).win));
  }
  if (on('classes')) {
  console.log('\nfive of one class, best of any split / left to themselves');
  for (const o of ORDERS) { const best = SPLITS.map((c) => ({ c, win: assault(Math.ceil(n / 4), (i) => five(o, i), as(c)).win })).sort((a, b) => b.win - a.win)[0]!; console.log(o.padEnd(10), pc(best.win), splitName(best.c), pc(assault(n, (i) => five(o, i)).win)); }
  }
  if (on('rest')) {
  console.log('\none of a mixed five swapped for a');
  for (const o of ORDERS) console.log(o.padEnd(10), pc(assault(n, (i) => { const t = mix(i), at = Math.max(0, t.findIndex((k) => k.order === o)); return t.map((k, x) => (x === at ? hired(`l${x}`, i * 97, o) : k)); }).win));
  console.log('\nquality:', [-20, -10, -5, 0, 5, 10, 20].map((d) => `${d}: ${pc(assault(n, () => level(50 + d), undefined, undefined, () => FIVE.map((i) => plain(`r${i}`))).win)}`).join('  '));
  console.log('20 more in:', STAT_IDS.map((s) => `${s} ${pc(assault(n, () => level(50, { [s]: 70 }), undefined, undefined, () => FIVE.map((i) => plain(`r${i}`))).win)}`).join('  '));
  }
}
