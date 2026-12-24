// A house that enters what it can for several seasons, to see how feuds grow and get settled. Used by
// rivals.test.ts; for the table, run:
//   RIVAL_SURVEY=60 npx vite-node tests/knights/rivalBots.ts
import { callOut, feudOf, metHouse, newLedger, noteCompetition, recordOf, RIVALS_TUNING, type RivalLedger } from '../../src/knights/rivals';
import { houseOf } from '../../src/knights/houses';
import { COMPETITION_NUMBERS, enter, refusal, rideOut, rivalHouses, seasonCalendar, settle } from '../../src/knights/tourney';
import { flat, RICH } from './tourneyBots';

export interface Career {
  /** For each season's end, how many rivals are at each feud level, strangers left out. */
  feuds: number[][];
  /** Feuds settled, and the extra renown they paid, in all. */
  settled: number;
  bonus: number;
  /** Renown from prizes, in all. */
  renown: number;
  grudges: { ridden: number; won: number };
  /** The most often one rival was met, for each season. */
  busiest: number[];
  /** Jousts against each of the seven houses so far, at each season's end. */
  houses: number[][];
}

/** Four knights of the same quality, a little better every season, sharing out everything on the calendar. */
export function career(seed: number, seasons: number, level: number): Career {
  const out: Career = { feuds: [], settled: 0, bonus: 0, renown: 0, grudges: { ridden: 0, won: 0 }, busiest: [], houses: [] };
  let ledger: RivalLedger = newLedger();
  for (let season = 1; season <= seasons; season++) {
    const rivals = rivalHouses(seed, season, RICH.house), names = rivals.flatMap((h) => h.riders);
    for (let week = 1, year = seasonCalendar(seed, season); week <= 12; week++) {
      let free = 4;
      for (const offer of year.filter((o) => o.week === week)) {
        const { enter: [fewest, most] } = COMPETITION_NUMBERS[offer.competition], size = Math.min(most, free);
        const team = Array.from({ length: size }, (_, i) => flat(`k${free - i}`, level + 2 * (season - 1), offer.competition));
        if (size < fewest || refusal(offer, RICH, team)) continue;
        const entry = enter(offer, RICH, team, callOut(rivals, ledger, season));
        if (!entry.ok) continue;
        free -= size;
        const done = rideOut(entry.competition), result = settle(done), noted = noteCompetition(ledger, done);
        ledger = noted.ledger; out.renown += result.renown; out.bonus += noted.renown;
        out.settled += noted.news.filter((n) => n.kind === 'settled').length;
        if (offer.competition === 'grudge') { out.grudges.ridden++; out.grudges.won += result.finishes[0]!.place === 1 ? 1 : 0; }
      }
    }
    out.feuds.push([0, 1, 2, 3].map((l) => names.filter((r) => recordOf(ledger, r.id).met && feudOf(ledger, r.id) === l).length));
    out.houses.push(rivals.map((h) => metHouse(ledger, h.riders[0]!.id, houseOf(rivals))));
    out.busiest.push(Math.max(0, ...names.map((r) => recordOf(ledger, r.id).metNow)));
  }
  return out;
}

const asked = Number(process.env['RIVAL_SURVEY'] ?? 0);
if (asked) {
  for (const level of [35, 45, 55, 65]) {
    const all = Array.from({ length: asked }, (_, i) => career(i + 1, 5, level)), mean = (f: (c: Career) => number): string => (all.reduce((n, c) => n + f(c), 0) / asked).toFixed(1);
    console.log(`quality ${level}: rivals at feud 1/2/3 after seasons 1, 3, 5: ${[0, 2, 4].map((s) => [1, 2, 3].map((l) => mean((c) => c.feuds[s]![l]!)).join('/')).join('  ')}`);
    console.log(`  over 5 seasons: grudges ${mean((c) => c.grudges.ridden)} won ${mean((c) => c.grudges.won)}, settled ${mean((c) => c.settled)}, bonus renown ${mean((c) => c.bonus)} on ${mean((c) => c.renown)}; most met in a season ${mean((c) => Math.max(...c.busiest))}`);
    console.log(`  houses with a rumour/known after seasons 1, 2, 3: ${[0, 1, 2].map((s) => [RIVALS_TUNING.learn.rumour, RIVALS_TUNING.learn.habit].map((from) => mean((c) => c.houses[s]!.filter((n) => n >= from).length)).join('/')).join('  ')}`);
  }
}
