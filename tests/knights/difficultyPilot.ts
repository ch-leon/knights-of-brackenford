// One JSON line per simulation. Rates can be reconstructed by summing counts across matched houses.
import { PLANS, play, rides, type Plan } from './gameBots';
import type { Competition } from '../../src/knights/tourney';
import { SEASON } from '../../src/knights/house';
import { debtAndLosses, opposition, totalOpponents, verifyFieldOverlay } from './difficultyReport';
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
if (plans.some(p => !Object.prototype.hasOwnProperty.call(PLANS, p))) throw Error('Unknown plan');
if (!Number.isSafeInteger((offset + count - 1) * 7919 + 1)) throw Error('Seed range exceeds integer precision');
verifyFieldOverlay();
for (let index = offset; index < offset + count; index++) for (const plan of plans) for (const arm of arms) {
  const seed = index * 7919 + 1, mondays: number[] = [];
  const results = new Map<string, ReturnType<typeof opposition>>();
  function after(c: Competition) {
    if (results.has(c.offer.id)) throw Error('Repeated offer ' + c.offer.id);
    results.set(c.offer.id, opposition(c));
  }
  const { career, visits } = runTrial({ curve, arm }, () => play(seed, years, PLANS[plan] as Plan, undefined, undefined, {
    week(g) { mondays.push(g.house.owed); return g; }, after,
  }));
  const starts = rides(career), costs = debtAndLosses(mondays, career.game.house.owed, career.gone);
  const detail = visits.map(v => {
    const result = results.get(v.id);
    if (result && !v.eligible) throw Error('Started an ineligible event ' + v.id);
    return { ...v, started: !!result, drawn: result?.drawn ?? null, faced: result?.faced ?? null };
  });
  const seasons = career.seasons.map((s, i) => {
    const season = i + 1, seen = detail.filter(v => v.season === season), entered = career.rode.filter(r => r.season === season);
    const wins = entered.filter(r => r.place === 1), events = new Set(entered.map(r => r.event)).size;
    const eligible = seen.filter(v => v.eligible).length, measured = Object.values(career.competitions[i]!);
    if (!seen.length || seen.length !== measured.reduce((n, r) => n + r.offered, 0) ||
        eligible !== measured.reduce((n, r) => n + r.eligible, 0) || events !== seen.filter(v => v.started).length ||
        costs[i]!.owed !== career.arrears[i]) throw Error('Check pilot instrumentation in season ' + season);
    return { season, offers: seen.length, eligible, skipped: eligible - events, events, won: new Set(wins.map(r => r.event)).size,
      entries: entered.length, firsts: wins.length, grand: wins.some(r => r.competition === 'grand'),
      netPrizes: measured.reduce((n, r) => n + r.netPrizes, 0), busiest: starts[i]!.busiest,
      opponents: totalOpponents(seen.flatMap(v => v.drawn ? [v.drawn] : [])),
      faced: totalOpponents(seen.flatMap(v => v.faced ? [v.faced] : [])),
      income: s.earned, cash: s.crowns, payroll: s.bill, weeks: s.bill ? s.crowns / s.bill : null, rooms: s.rooms, ...costs[i]! };
  });
  const lost = career.gone.filter(g => g.lost).length;
  if (seasons.length !== years || costs[years - 1]!.lostToDate !== lost || costs[years - 1]!.owingWeeksToDate !== career.owing) {
    throw Error('Incomplete career totals');
  }
  console.log(JSON.stringify({ curve, arm, index, seed, plan, seasons, income: seasons.reduce((n,s) => n+s.income, 0),
    lost, owing: career.owing / (years * SEASON.weeks),
    ...(env['DIFFICULTY_DETAIL'] === '1' ? { visits: detail, rode: career.rode } : {}) }));
}
