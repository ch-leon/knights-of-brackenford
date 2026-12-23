// The melee fought over and over, to see whether where you stand people matters, whether any one way of
// standing them is always right, and what each class and stat brings. Used by melee.test.ts; for the
// tables, run:
//   MELEE_SURVEY=2000 npx vite-node tests/knights/meleeBots.ts
import { STAT_IDS, type StatId } from '../../src/art/knights/roster';
import {
  bestPlacing, canShout, likelyShout, rivalPlacing, SHAPES_OF_FOUR, simulateMelee, SHOUTS,
  type Fighter, type Melee, type MeleePlan, type Placing, type Side,
} from '../../src/knights/melee';
import { makeRecruit, ORDERS, type Order } from '../../src/knights/people';
import { makeRng } from '../../src/utils/rng';

/** Someone whose six stats are all the same. */
export const plain = (id: string, level = 50, more: Partial<Record<StatId, number>> = {}, order: Order = 'Squire'): Fighter =>
  ({ id, name: id, house: 'dragon', order, stats: { strength: level, speed: level, defense: level, melee: level, archery: level, piety: level, ...more } });
export const hired = (id: string, seed: number, order: Order = ORDERS[seed % ORDERS.length]!): Fighter => {
  const { stats, name } = makeRecruit(seed, { tier: 'solid', order });
  return { id, name, house: 'dragon', order, stats };
};
const FOUR = [0, 1, 2, 3];
/** Four knights of four different classes, a different four for each seed. */
export const mixed = (tag: string, seed: number): Fighter[] => {
  const orders = makeRng(seed).shuffle(ORDERS);
  return FOUR.map((i) => hired(`${tag}${i}`, seed * 31 + i * 7 + (tag === 'l' ? 0 : 500_009), orders[i]!));
};

export const silent: MeleePlan = () => null;
export const sensible: MeleePlan = (m) => likelyShout(m, 'left');
/** Shouts something, any old time. */
export const random = (seed: number): MeleePlan => {
  const rng = makeRng(seed);
  return (m) => { const open = SHOUTS.filter((s) => canShout(m, 'left', s)); return open.length && rng.next() < 0.25 ? rng.pick(open) : null; };
};

export interface Tally { win: number; beats: number; by: Record<string, number> }
type Corner = (i: number) => { team: readonly Fighter[]; placing: Placing; plan?: MeleePlan };
/** The left side's share of `n` melees. */
export function fight(n: number, left: Corner, right: Corner): Tally {
  const by: Record<string, number> = {}; let win = 0, beats = 0;
  for (let i = 1; i <= n; i++) {
    const l = left(i), r = right(i), m: Melee = simulateMelee({ seed: i * 7919, left: l, right: r }, { ...(l.plan ? { left: l.plan } : {}), ...(r.plan ? { right: r.plan } : {}) });
    win += m.verdict!.winner === ('left' satisfies Side) ? 1 : 0; beats += m.beats.length; by[m.verdict!.by] = (by[m.verdict!.by] ?? 0) + 1;
  }
  for (const k of Object.keys(by)) by[k]! /= n;
  return { win: win / n, beats: beats / n, by };
}
export const usual = (team: readonly Fighter[], i: number): { team: readonly Fighter[]; placing: Placing } => ({ team, placing: rivalPlacing(team, i * 13 + 5) });
export const rivals: Corner = (i) => usual(mixed('r', i), i);
export const shapeName = (s: (typeof SHAPES_OF_FOUR)[number]): string => `${s.front}-${s.flank}-${s.banner}`;

/** Each shape against each other: [row][column] is the row's share. */
export function shapes(n: number): number[][] {
  const grid = SHAPES_OF_FOUR.map(() => SHAPES_OF_FOUR.map(() => 0.5));
  SHAPES_OF_FOUR.forEach((a, y) => SHAPES_OF_FOUR.forEach((b, x) => {
    if (x <= y) return;
    const l = FOUR.map((i) => plain(`l${i}`)), r = FOUR.map((i) => plain(`r${i}`));
    const { win } = fight(n, () => ({ team: l, placing: bestPlacing(l, a) }), () => ({ team: r, placing: bestPlacing(r, b) }));
    grid[y]![x] = win; grid[x]![y] = 1 - win;
  }));
  return grid;
}

const asked = Number(process.env['MELEE_SURVEY'] ?? 0);
if (asked) {
  const pc = (v: number): string => `${Math.round(v * 100)}%`, n = asked;
  const grid = shapes(Math.ceil(n / 5));
  console.log('shape (front-side-banner): average, worst, and against each');
  SHAPES_OF_FOUR.forEach((s, y) => console.log(shapeName(s), pc(grid[y]!.reduce((a, b) => a + b) / grid.length), pc(Math.min(...grid[y]!)), ' ', grid[y]!.map((v) => pc(v).padStart(4)).join('')));
  const mine = (plan?: MeleePlan): Corner => (i) => ({ ...usual(mixed('l', i), i + 999_983), ...(plan ? { plan } : {}) });
  const even = fight(n, mine(), rivals);
  console.log('even', pc(even.win), 'beats', even.beats.toFixed(1), Object.entries(even.by).map(([k, v]) => `${k} ${pc(v)}`).join(', '));
  console.log('shouts: none', pc(fight(n, mine(silent), rivals).win), 'random', pc(fight(n, (i) => mine(random(i))(i), rivals).win), 'sensible', pc(fight(n, mine(sensible), rivals).win));
  console.log('sensible without one shout:', SHOUTS.map((s) => `${s} ${pc(fight(n, mine((m) => { const x = likelyShout(m, 'left'); return x === s ? null : x; }), rivals).win)}`).join(', '));
  const worst = (i: number): ReturnType<Corner> => { const team = mixed('l', i), shape = { front: 2, flank: 1, banner: 1 }; const good = bestPlacing(team, shape); return { team, placing: [...good].reverse() }; };
  const jumbled = (i: number): ReturnType<Corner> => { const team = mixed('l', i); return { team, placing: makeRng(i).shuffle(['front', 'front', 'flank', 'banner'] as const) }; };
  console.log('2-1-1 placed well', pc(fight(n, (i) => { const team = mixed('l', i); return { team, placing: bestPlacing(team, { front: 2, flank: 1, banner: 1 }) }; }, rivals).win), 'at random', pc(fight(n, jumbled, rivals).win), 'reversed', pc(fight(n, worst, rivals).win));
  console.log('each shape against the usual rivals:', SHAPES_OF_FOUR.map((s) => `${shapeName(s)} ${pc(fight(n, (i) => { const team = mixed('l', i); return { team, placing: bestPlacing(team, s) }; }, rivals).win)}`).join(', '));
  console.log('better by 5/10/20/30:', [5, 10, 20, 30].map((up) => pc(fight(n, (i) => usual(FOUR.map((k) => plain(`l${k}`, 45 + up)), i + 9), (i) => usual(FOUR.map((k) => plain(`r${k}`, 45)), i)).win)).join(' '));
  console.log('+20 in one stat for all four:', STAT_IDS.map((s) => `${s} ${pc(fight(n, (i) => usual(FOUR.map((k) => plain(`l${k}`, 50, { [s]: 70 })), i + 9), (i) => usual(FOUR.map((k) => plain(`r${k}`)), i)).win)}`).join(', '));
  console.log('one of the class and three others:', ORDERS.map((o) => `${o} ${pc(fight(n, (i) => usual([hired('l0', i * 17, o), ...mixed('l', i).slice(1)], i + 9), rivals).win)}`).join(', '));
}
