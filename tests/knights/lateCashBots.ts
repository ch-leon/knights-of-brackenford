// LEDGER_HOUSES=128 LEDGER_FROM=0 npx vite-node tests/knights/lateCashBots.ts > cash.jsonl
import { change, SEASON } from '../../src/knights/house';
import { KEEP } from '../../src/knights/keep';
import { PLANS, play } from './gameBots';
import { cashBySeason, debtBySeason } from './lateCash';
import { withField } from './trialAdapter';

const houses = Number(process.env['LEDGER_HOUSES'] ?? 8), from = Number(process.env['LEDGER_FROM'] ?? 0);
if (!Number.isSafeInteger(houses) || !Number.isSafeInteger(from) || from < 0 || houses < 1) throw new Error('Expected positive house count and nonnegative seed index.');
if (!Number.isSafeInteger(7919 * (from + houses - 1) + 1)) throw new RangeError('Seed range exceeds integer precision');
for (const plan of ['family', 'strictFamily', 'sensible', 'six', 'veterans', 'debt'] as const) {
  for (let i = from; i < from + houses; i++) {
    const seed = 7919 * i + 1;
    const arrears: number[] = [];
    const { career, arm, curve } = withField(() => play(seed, 10, PLANS[plan === 'debt' ? 'sensible' : plan], (game) => {
      const house = plan === 'debt' ? { ...change(game.house, { crowns: -340 }, 'A bad start'), owed: 172 } : game.house;
      return { ...game, house };
    }, (h) => { arrears.push(h.owed); return h; }));
    arrears.push(career.game.house.owed);
    const years = cashBySeason(career.seasons, career.openingCash, KEEP.spaces);
    const debt = debtBySeason(arrears, SEASON.weeks);
    if (debt.length !== years.length || debt.reduce((n, d) => n + d.owingWeeks, 0) !== career.owing) throw new Error('Incomplete wage history');
    years.forEach((row, y) => {
      const net = Object.values(career.competitions[y]!).reduce((n, r) => n + r.netPrizes, 0);
      if (row.unreconciled || row.netPrizes !== net || debt[y]!.owed !== career.arrears[y]) {
        throw new Error(`Check the ledger for ${plan} seed ${seed}, season ${row.season}`);
      }
      console.log(JSON.stringify({ plan, index: i, seed, arm, curve, boardHires: career.boardHires, ...row, ...debt[y]! }));
    });
  }
}
