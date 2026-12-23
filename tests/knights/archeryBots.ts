// The Popinjay shot over and over by archers with different plans, to see whether choosing well pays and
// who it suits. Used by archery.test.ts; for the tables, run:
//   ARCHERY_SURVEY=10000 npx vite-node tests/knights/archeryBots.ts
import { ARCHERY_TUNING, asArcher, finish, marksmanship, startPopinjay, wisest, type Archer, type StandPlan } from '../../src/knights/archery';
import { makeRecruit, ORDERS, type Order } from '../../src/knights/people';

export const archer = (id: string, archery = 50, strength = archery, piety = archery): Archer => ({ id, name: id, house: 'emerald', stats: { archery, strength, piety } });
export const field = (level = 50, me = archer('me', level)): Archer[] => [me, ...Array.from({ length: ARCHERY_TUNING.archers - 1 }, (_, i) => archer(`r${i}`, level))];

const guess = (n: number): StandPlan => (t) => (['near', 'middle', 'far'] as const)[(n + t.number * 7 + t.wind) % 3];
export const PLANS = {
  sensible: () => wisest,
  themselves: () => [],
  guessing: guess,
  near: () => () => 'near',
  middle: () => () => 'middle',
  far: () => () => 'far',
} as const satisfies Record<string, (n: number) => StandPlan>;
export type PlanId = keyof typeof PLANS;

/** How often `me` wins with a plan, out of `n` contests. */
export function winRate(plan: PlanId, n: number, archers = field()): number {
  let won = 0;
  for (let seed = 1; seed <= n; seed++) if (finish(startPopinjay({ seed, archers }), { me: PLANS[plan](seed) }).verdict!.winner === 'me') won++;
  return won / n;
}

/** How often a hired knight of a class wins against five average archers, left to themselves. */
export function byClass(order: Order, n: number, level = 45): { rating: number; win: number } {
  let won = 0, rating = 0;
  for (let seed = 1; seed <= n; seed++) {
    const me = asArcher({ ...makeRecruit(seed, { tier: 'solid', order }), id: 'me' });
    rating += marksmanship(me.stats);
    if (finish(startPopinjay({ seed, archers: field(level, me) })).verdict!.winner === 'me') won++;
  }
  return { rating: rating / n, win: won / n };
}

const asked = Number(process.env['ARCHERY_SURVEY'] ?? 0);
if (asked) {
  const pct = (v: number): string => `${(v * 100).toFixed(1)}%`;
  for (const plan of Object.keys(PLANS) as PlanId[]) console.log(plan.padEnd(12), [30, 50, 70].map((l) => pct(winRate(plan, asked, field(l))).padStart(7)).join(''));
  console.log('\n+20 in one stat, against a field of 50');
  for (const [name, me] of Object.entries({ archery: archer('me', 70, 50, 50), strength: archer('me', 50, 70, 50), piety: archer('me', 50, 50, 70) })) console.log(name.padEnd(12), pct(winRate('themselves', asked, field(50, me))));
  console.log('\nby quality, against a field of 50');
  for (const level of [30, 40, 50, 60, 70, 80]) console.log(String(level).padEnd(12), pct(winRate('themselves', asked, field(50, archer('me', level)))));
  console.log('\nhired knights by class, against a field of 45');
  for (const order of ORDERS) { const r = byClass(order, Math.min(asked, 3000)); console.log(order.padEnd(12), Math.round(r.rating), pct(r.win)); }
  let arrows = 0, mine = 0, dusk = 0; const stands: Record<string, number> = {};
  for (let seed = 1; seed <= asked; seed++) {
    const p = finish(startPopinjay({ seed, archers: field() }), { me: PLANS.sensible() });
    arrows += p.shots.length; dusk += p.verdict!.by === 'dusk' ? 1 : 0;
    for (const s of p.shots) if (s.archer === 'me') { mine++; stands[s.stand] = (stands[s.stand] ?? 0) + 1; }
  }
  console.log('\narrows', (arrows / asked).toFixed(1), 'yours', (mine / asked).toFixed(1), 'dusk', pct(dusk / asked), 'sensible stands', Object.entries(stands).map(([k, v]) => `${k} ${pct(v / mine)}`).join(' '));
}
