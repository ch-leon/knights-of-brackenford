// One JSON line per simulation. Rates can be reconstructed by summing counts across matched houses.
import { PLANS, play, rides, type Plan } from './gameBots';
import { numbersOf, suitability, type Competition } from '../../src/knights/tourney';
import { runTrial } from './difficultyRun';
import type { Arm, Curve } from './competitionDifficulty';

const env = process.env;
function option(name: string, fallback: number, min = 1) {
  const n = Number(env[name] ?? fallback);
  if (!Number.isSafeInteger(n) || n < min) throw Error('Invalid ' + name);
  return n;
}
const count = option('DIFFICULTY_HOUSES', 1), years = option('DIFFICULTY_SEASONS', 10), offset = option('DIFFICULTY_OFFSET', 0, 0);
const curve = (env['DIFFICULTY_CURVE'] ?? 'capped') as Curve;
const arms = (env['DIFFICULTY_ARMS'] ?? 'control,field,selection,both').split(',') as Arm[];
const plans = (env['DIFFICULTY_PLANS'] ?? 'sensible').split(',') as (keyof typeof PLANS)[];
if (!['half', 'capped', 'protectLocal'].includes(curve) || arms.some(a => !['control','field','selection','both'].includes(a))) throw Error('Invalid curve or arm');
if (plans.some(p => !Object.hasOwn(PLANS, p))) throw Error('Unknown plan');
for (let index = offset; index < offset + count; index++) for (const plan of plans) for (const arm of arms) {
  const seed = index * 7919 + 1;
  const opponents = Array.from({ length: years }, () => ({ riders: 0, wanderers: 0, masked: 0, ratingSum: 0 }));
  function after(c: Competition) {
    const totals = opponents[c.offer.season - 1]!;
    for (const e of c.entrants) if (!c.mine.includes(e.id)) {
      totals.riders++;
      totals.wanderers += Number(e.id.startsWith('wanderer-'));
      totals.masked += Number(e.id === 'stranger');
      totals.ratingSum += suitability(numbersOf(c.offer), e);
    }
  }
  const { career, visits } = runTrial({ curve, arm }, () => play(seed, years, PLANS[plan] as Plan, undefined, undefined, { week: g => g, after }));
  const starts = rides(career);
  const seasons = career.seasons.map((s, i) => {
    const season = i + 1, seen = visits.filter(v => v.season === season), entered = career.rode.filter(r => r.season === season);
    const wins = entered.filter(r => r.place === 1), events = new Set(entered.map(r => r.event)).size;
    const eligible = seen.filter(v => v.eligible).length;
    if (events > eligible || !seen.length) throw Error('Check pilot instrumentation and eligibility counts');
    return { season, offers: seen.length, eligible, skipped: eligible - events, events, won: new Set(wins.map(r => r.event)).size,
      entries: entered.length, firsts: wins.length, grand: wins.some(r => r.competition === 'grand'),
      netPrizes: entered.reduce((n, r) => n + r.crowns - r.fee, 0), busiest: starts[i]!.busiest,
      opponents: opponents[i], income: s.earned, cash: s.crowns, payroll: s.bill, weeks: s.bill ? s.crowns / s.bill : null, rooms: s.rooms };
  });
  console.log(JSON.stringify({ curve, arm, index, seed, plan, seasons, income: seasons.reduce((n,s) => n+s.income, 0),
    lost: career.gone.filter(g => g.lost).length, owing: career.owing / (years * 12),
    ...(env['DIFFICULTY_DETAIL'] === '1' ? { visits, rode: career.rode } : {}) }));
}
