// Whole seasons of the race to the Grand Tourney, to see how good a house must be to earn a place in it.
// Used by circuit.test.ts; for the table, run:
//   RACE_SURVEY=150 npx vite-node tests/knights/circuitBots.ts
import {
  COMPETITION_IDS, COMPETITION_NUMBERS, enter, fieldFor, finishWeek, invite, newCircuit, outlook, raceTable, rating, refusal, rideOut, rivalHouses, seasonCalendar, uninvited,
  type Circuit, type Competition, type CompetitionId, type Entrant, type Offer, type RaceRow, type RivalHouse,
} from '../../src/knights/tourney';
import { flat, RICH } from './tourneyBots';

/** `all` enters everything it can, `some` one competition a week, and `none` stays in bed. */
export type Habit = 'all' | 'some' | 'none';
export interface Race { circuit: Circuit; table: RaceRow[]; rivals: RivalHouse[]; grand: Offer; knights: Entrant[] }

/** Eleven weeks for four knights of the same quality, taking turns. Without `from`, only what the house game can show: the jousts. */
export function race(seed: number, level: number, habit: Habit, from: readonly CompetitionId[] = COMPETITION_IDS.filter((id) => !COMPETITION_NUMBERS[id].sport)): Race {
  const rivals = rivalHouses(seed, 1, RICH.house), year = seasonCalendar(seed, 1, from), renown = 20;
  const knights = [0, 1, 2, 3].map((i) => flat(`k${i}`, level));
  let circuit = newCircuit(1), turn = 0;
  for (let week = 1; week < 12; week++) {
    const away = new Set<string>(), offers = year.filter((o) => o.week === week), ridden: Competition[] = [];
    let entered = 0;
    for (const offer of offers) {
      const { enter: [fewest, most], orders } = COMPETITION_NUMBERS[offer.competition];
      const free = [0, 1, 2, 3].map((i) => knights[(i + turn) % 4]!).filter((k) => !away.has(k.id)).map((k) => (orders ? { ...k, order: orders[0]! } : k));
      const team = free.slice(0, most), can = habit === 'all' || (habit === 'some' && !entered);
      if (!can || team.length < fewest || refusal(offer, { ...RICH, renown }, team)) continue;
      const entry = enter(offer, RICH, team, rivals);
      if (!entry.ok) throw new Error(entry.message);
      entered++; turn += team.length;
      for (const k of team) away.add(k.id);
      ridden.push(rideOut(entry.competition));
    }
    circuit = finishWeek(circuit, { seed, number: week, offers, ridden, rivals, yours: RICH.house }).circuit;
  }
  return { circuit, rivals, knights, table: raceTable(circuit, rivals, RICH.house, knights), grand: year.find((o) => o.competition === 'grand')! };
}

/** The knights who would ride in the Grand Tourney: up to three who earned it, or one local hero. */
export function team({ table, knights }: Race): Entrant[] {
  const ids = table.filter((r) => r.yours && r.through).slice(0, 3).map((r) => r.id);
  return ids.length ? knights.filter((k) => ids.includes(k.id)) : knights.slice(0, 1);
}

const asked = Number(process.env['RACE_SURVEY'] ?? 0);
if (asked) {
  for (const habit of ['all', 'some'] as const) for (const level of [30, 40, 50, 60, 70]) {
    const sum = { through: 0, line: 0, best: 0, points: 0, win: 0, alone: 0, before: 0, field: 0, old: 0 };
    for (let seed = 1; seed <= asked; seed++) {
      const r = race(seed, level, habit), mine = r.table.filter((x) => x.yours), going = team(r), ids = going.map((k) => k.id);
      if (uninvited(r.table, ids, r.knights.map((k) => k.id))) throw new Error('The bot sent somebody with no place');
      const invited = invite(r.rivals, r.table, ids), now = enter(r.grand, RICH, going, invited), solo = enter(r.grand, RICH, going.slice(0, 1), invite(r.rivals, r.table, ids.slice(0, 1))), was = enter(r.grand, RICH, going.slice(0, 1), r.rivals);
      if (!now.ok || !solo.ok || !was.ok) throw new Error('Nobody let them in');
      const mean = (es: readonly Entrant[]): number => es.reduce((n, e) => n + rating(e), 0) / es.length;
      sum.through += mine.filter((x) => x.through).length; sum.line += r.table[6]!.points; sum.best += mine[0]!.place; sum.points += mine[0]!.points; sum.before += mine.some((x) => x.through) ? 1 : 0;
      sum.win += outlook(now.competition, 40).win; sum.alone += outlook(solo.competition, 40).win; sum.old += outlook(was.competition, 40).win;
      sum.field += mean(fieldFor(r.grand, invite(r.rivals, r.table, []), 8, RICH.house)) - mean(fieldFor(r.grand, r.rivals, 8, RICH.house));
    }
    const m = (k: keyof typeof sum): string => (sum[k] / asked).toFixed(2);
    console.log(`${habit} quality ${level}: earned a place ${m('before')} of seasons, ${m('through')} knights; best knight ${m('best')} with ${m('points')}, line at ${m('line')}; wins the Grand ${m('win')}, sending one ${m('alone')} (by rating: ${m('old')}); field ${m('field')} points harder`);
  }
}
