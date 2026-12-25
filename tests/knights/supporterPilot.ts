// #230. SUPPORT_HOUSES=2 SUPPORT_PLANS=sensible,ignores,neglects,fedNeglect npx vite-node tests/knights/supporterPilot.ts
import { legsIn, moodOf, ratedFor, type Game } from '../../src/knights/game';
import { betterArrows, helps } from '../../src/knights/game/brings';
import { rulesNow } from '../../src/knights/liege';
import { knightIn } from '../../src/knights/house';
import { legsCost, numbersOf } from '../../src/knights/tourney';
import { PLANS, play, rides, type Plan, type Rode, type Watch } from './gameBots';
import { botChoice, options, penalty, recordTrip, type Trip } from './travellingSupporters';

type Policy = Parameters<typeof botChoice>[2];

function supporters(policy: Policy, relief: Trip['relief']) {
  let last: Trip | null = null;
  const opportunities: number[] = [], trips: Trip[] = [];
  const watch: Watch = {
    week: (game) => game,
    after: () => {},
    entered(before: Game, after: Game): Game {
      const running = after.competitions.running!;
      const { offer } = running, { week, season } = before.house;
      const mine = running.mine.map((id) => ({ id, legs: legsIn(before, id), rating: ratedFor(before, offer, knightIn(before.house, id)!) }));
      if (!mine.some((k) => k.legs === 'tired')) return after;
      const families = before.families.here.map(({ id }) => ({ id, mood: moodOf(before, id).word, available: helps(before, id) }));
      const day = { season, week, offer, families, mine, level: numbersOf(offer).level };
      const choices = options(day, last, relief);
      if (choices.length) opportunities.push(season);
      const rider = botChoice(day, choices, policy);
      if (!rider) return after;
      const trip = recordTrip(day, last, relief, rider, true);
      if (!trip || trip === last) throw new Error('Invalid supporter choice');
      const normal = legsCost('tired'), reduced = penalty(day, trip, rider, 'tired', normal);
      const arrows = betterArrows(before, numbersOf(offer).sport);
      const raw = knightIn(before.house, rider)!.stats, decree = rulesNow(before.liege).stats;
      // Rebuild only the supported rider's event stats. Preserve the stat floor and Dunnock's archery.
      const entrants = running.entrants.map((e) => {
        if (e.id !== rider) return e;
        if (e.legs !== 'tired') throw new Error('Unexpected rider fatigue');
        const stats = { ...e.stats };
        for (const key of Object.keys(raw) as (keyof typeof raw)[]) {
          const equipped = key === 'archery' && arrows ? Math.min(99, raw[key] + arrows) : raw[key];
          const fresh = Math.max(1, equipped + (decree[key] ?? 0));
          if (stats[key] !== Math.max(1, fresh - normal)) throw new Error('Recheck entry modifiers for ' + key);
          stats[key] = Math.max(1, fresh - reduced);
        }
        return { ...e, stats };
      });
      last = trip;
      trips.push(trip);
      return { ...after, competitions: { ...after.competitions, running: { ...running, entrants } } };
    },
  };
  return { watch, trips, opportunities };
}

function totals(rows: Rode[]) {
  const firsts = rows.filter((r) => r.place === 1);
  const events = (all: Rode[]) => new Set(all.map((r) => r.event)).size;
  return { entries: rows.length, firsts: firsts.length, events: events(rows), wins: events(firsts),
    tired: rows.filter((r) => r.legs === 'tired').length, grandEntries: rows.filter((r) => r.competition === 'grand').length };
}

const integer = (name: string, fallback: number, min = 1) => {
  const v = Number(process.env[name] ?? fallback);
  if (!Number.isSafeInteger(v) || v < min) throw new Error('Invalid ' + name);
  return v;
};
const houses = integer('SUPPORT_HOUSES', 1), seasons = integer('SUPPORT_SEASONS', 10), from = integer('SUPPORT_FROM', 0, 0);
const plans: Record<string, Plan> = { ...PLANS, fedNeglect: { ...PLANS.neglects, feeds: true } };
const variants = [['decline', 2], ['now', 2], ['now', 4], ['hard', 2], ['hard', 4]] as const;
for (const name of (process.env['SUPPORT_PLANS'] ?? 'sensible').split(',')) {
  const plan = plans[name];
  if (!plan || !Object.hasOwn(plans, name)) throw new Error('Unknown plan ' + name);
  for (let index = from; index < from + houses; index++) {
    const seed = index * 7919 + 1;
    for (const [policy, relief] of variants) {
      const { watch, trips, opportunities } = supporters(policy, relief);
      const career = play(seed, seasons, plan, undefined, undefined, watch);
      const final = career.seasons[seasons - 1]!;
      console.log(JSON.stringify({ name, index, seed, seasons, policy, relief: policy === 'decline' ? 0 : relief,
        opportunities: opportunities.length, uses: trips.length, endUses: trips.filter((t) => t.season === seasons).length,
        career: totals(career.rode), end: totals(career.rode.filter((r) => r.season === seasons)),
        busiest: rides(career).map((r) => r.busiest), crowns: final.crowns, bill: final.bill,
        income: career.seasons.reduce((sum, s) => sum + s.earned, 0), owing: career.owing, rooms: final.rooms,
        ...(process.env['SUPPORT_DETAIL'] ? { trips } : {}) }));
    }
  }
}
