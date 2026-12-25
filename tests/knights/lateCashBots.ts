// LEDGER_HOUSES=128 LEDGER_FROM=0 npx vite-node tests/knights/lateCashBots.ts > cash.jsonl
import { change } from '../../src/knights/house';
import { KEEP } from '../../src/knights/keep';
import { PLANS, play } from './gameBots';
import { cashBySeason } from './lateCash';

const houses = Number(process.env['LEDGER_HOUSES'] ?? 8), from = Number(process.env['LEDGER_FROM'] ?? 0);
if (!Number.isSafeInteger(houses) || !Number.isSafeInteger(from) || from < 0 || houses < 1) throw new Error('Expected positive house count and nonnegative seed index.');
for (const plan of ['family', 'strictFamily', 'sensible', 'six', 'veterans', 'debt'] as const) {
  for (let i = from; i < from + houses; i++) {
    const seed = 7919 * i + 1;
    const arrears: number[] = [];
    const career = play(seed, 10, PLANS[plan === 'debt' ? 'sensible' : plan], (game) => {
      const house = plan === 'debt' ? { ...change(game.house, { crowns: -340 }, 'A bad start'), owed: 172 } : game.house;
      return { ...game, house };
    }, (h) => { arrears.push(h.owed); return h; });
    arrears.push(career.game.house.owed);
    const years = cashBySeason(career.seasons, career.openingCash, KEEP.spaces);
    for (const row of years) {
      const debt = arrears.slice((row.season - 1) * 12 + 1, row.season * 12 + 1);
      console.log(JSON.stringify({ plan, seed, boardHires: career.boardHires, ...row, owingWeeks: debt.filter((n) => n > 0).length, owed: debt[11] }));
    }
  }
}
