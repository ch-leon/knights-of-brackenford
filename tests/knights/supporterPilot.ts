// #230. SUPPORT_HOUSES=2 SUPPORT_PLANS=sensible,ignores,neglects,fedNeglect npx vite-node tests/knights/supporterPilot.ts
import { PLANS, play, rides, type Plan, type Rode } from './gameBots';
import { supporters } from './supporterWatch';
import { withField } from './trialAdapter';

function totals(rows: Rode[], support: ReturnType<typeof supporters>, season?: number) {
  const matches = (year: number) => season === undefined || season === year;
  const firsts = rows.filter((r) => r.place === 1);
  const events = (all: Rode[]) => new Set(all.map((r) => r.event)).size;
  return { entries: rows.length, firsts: firsts.length, events: events(rows), wins: events(firsts),
    tired: rows.filter((r) => r.legs === 'tired').length, spent: rows.filter((r) => r.legs === 'spent').length,
    riders: new Set(rows.map((r) => r.by)).size,
    grandEntries: rows.filter((r) => r.competition === 'grand').length,
    grandQualifications: support.qualifications.filter(matches).length,
    eligible: support.eligible.filter(matches).length, opportunities: support.opportunities.filter(matches).length,
    eligibleQuarters: [...support.eligibleQuarters].filter((key) => season === undefined || key.startsWith(season + '-')).length,
    uses: support.trips.filter((t) => matches(t.season)).length };
}

const integer = (name: string, fallback: number, min = 1) => {
  const v = Number(process.env[name] ?? fallback);
  if (!Number.isSafeInteger(v) || v < min) throw new Error('Invalid ' + name);
  return v;
};
const houses = integer('SUPPORT_HOUSES', 1), seasons = integer('SUPPORT_SEASONS', 10), from = integer('SUPPORT_FROM', 0, 0);
const plans: Record<string, Plan> = { ...PLANS, fedNeglect: { ...PLANS.neglects, feeds: true } };
const variants = [['decline', 2], ['now', 2], ['now', 4], ['hard', 2], ['hard', 4]] as const;
const selected = (process.env['SUPPORT_PLANS'] ?? 'sensible').split(',');
if (!Number.isSafeInteger((from + houses - 1) * 7919 + 1)) throw new RangeError('Seed range exceeds integer precision');
if (new Set(selected).size !== selected.length) throw new Error('Duplicate support plan');
for (const name of selected) {
  const plan = plans[name];
  if (!plan || !Object.prototype.hasOwnProperty.call(plans, name)) throw new Error('Unknown plan ' + name);
  for (let index = from; index < from + houses; index++) {
    const seed = index * 7919 + 1;
    for (const [policy, relief] of variants) {
      const { career: { career, support }, arm, curve } = withField((levelFor) => {
        const support = supporters(policy, relief, levelFor);
        return { support, career: play(seed, seasons, plan, undefined, undefined, support.watch) };
      });
      const { trips, opportunities } = support;
      const final = career.seasons[seasons - 1]!;
      console.log(JSON.stringify({ name, index, seed, seasons, arm, curve, policy, relief: policy === 'decline' ? 0 : relief,
        opportunities: opportunities.length, uses: trips.length, endUses: trips.filter((t) => t.season === seasons).length,
        career: totals(career.rode, support), end: totals(career.rode.filter((r) => r.season === seasons), support, seasons),
        busiest: rides(career).map((r) => r.busiest), crowns: final.crowns, bill: final.bill,
        income: career.seasons.reduce((sum, s) => sum + s.earned, 0), owing: career.owing, rooms: final.rooms,
        ...(process.env['SUPPORT_DETAIL'] === '1' ? { trips, starts: career.rode.map(({ event, by, legs }) => ({ event, by, legs })) } : {}) }));
    }
  }
}
