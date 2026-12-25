// Optional #231 test after the capped ledger comparison. See exhibitions.md for installation.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEASON } from '../../src/knights/house';
import { KEEP } from '../../src/knights/keep';
import { checkSurvey, exhibitions, line } from './exhibitions';
import { PLANS, play, rides } from './gameBots';
import { cashBySeason, debtBySeason } from './lateCash';
import { withField } from './trialAdapter';

const env = process.env;
const houses = Number(env['EXHIBITION_HOUSES'] ?? 1), from = Number(env['EXHIBITION_FROM'] ?? 0);
if (!Number.isSafeInteger(houses) || !Number.isSafeInteger(from) || from < 0 || houses < 1 ||
    !Number.isSafeInteger((from + houses - 1) * 7919 + 1)) throw Error('Invalid exhibition seed range');
checkSurvey(env['DIFFICULTY_CURVE'] ?? '', env['DIFFICULTY_ARM'] ?? '', 'decline', 'save');
const memory = resolve(dirname(fileURLToPath(import.meta.url)), '../../src/knights/game/memory.ts');
if (!readFileSync(memory, 'utf8').includes("house.busy[id]!.id === 'local-exhibition'")) {
  throw Error('Install the exhibition overlay in the disposable copy first');
}

for (let index = from; index < from + houses; index++) {
  const seed = index * 7919 + 1;
  const saving = new Map<string, string>();
  for (const plan of ['family', 'strictFamily'] as const) for (const choice of ['save', 150, 300] as const) {
    const arrears: number[] = [];
    const { watch, report } = exhibitions({ week: g => g, after: () => {} }, choice, PLANS[plan].keep);
    const { arm, curve, career } = withField(() => play(seed, 10, PLANS[plan], undefined,
      h => { arrears.push(h.owed); return h; }, watch));
    checkSurvey(curve, arm, 'decline', choice);
    const debt = debtBySeason([...arrears, career.game.house.owed], SEASON.weeks);
    if (debt.reduce((total, row) => total + row.owingWeeks, 0) !== career.owing) throw Error('Incomplete wage history');
    if (plan === 'strictFamily' && career.boardHires) throw Error('Unexpected board hire');
    const workloads = rides(career);
    const years = cashBySeason(career.seasons, career.openingCash, KEEP.spaces).map((year, i) => {
      const bought = report.outings.filter(o => o.season === year.season);
      const fee = bought[0]?.fee ?? 0;
      const starts = career.rode.filter(r => r.season === year.season);
      const wins = starts.filter(r => r.place === 1);
      const events = new Set(starts.map(r => r.event)).size, won = new Set(wins.map(r => r.event)).size;
      const rows = Object.values(career.competitions[i]!);
      const sum = (field: 'started' | 'wins' | 'riders' | 'netPrizes') => rows.reduce((n, row) => n + row[field], 0);
      if (bought.length > 1 || (fee && year.phase !== 'after') || (year.ledger[line] ?? 0) !== -fee ||
          year.unreconciled || year.netPrizes !== sum('netPrizes') || debt[i]!.owed !== career.arrears[i] ||
          events !== sum('started') || won !== sum('wins') || starts.length !== sum('riders')) {
        throw Error(`Check ${plan}, seed ${seed}, ${choice}, season ${year.season}`);
      }
      return { ...year, ...debt[i]!, fee, events, won, entries: starts.length, firsts: wins.length,
        grand: wins.some(r => r.competition === 'grand'), busiest: workloads[i]!.busiest };
    });
    const outcomes = JSON.stringify({ years, lost: career.gone, entrants: career.rode });
    if (choice === 'save') saving.set(plan, outcomes);
    else if (!report.outings.length && outcomes !== saving.get(plan)) throw Error('An unused offer changed the career');
    console.log(JSON.stringify({ index, seed, plan, arm, curve, exhibition: report, years,
      boardHires: career.boardHires, lost: career.gone.filter(g => g.lost).length, owingWeeks: career.owing }));
  }
}
