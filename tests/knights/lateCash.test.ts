import { describe, expect, it } from 'vitest';
import { change, SEASON } from '../../src/knights/house';
import { KEEP } from '../../src/knights/keep';
import { PLANS, play } from './gameBots';
import { cashBySeason, debtBySeason } from './lateCash';

const books = (rooms: number, crowns: number, bill: number, ledger: Record<string, number> = {}) =>
  ({ rooms, crowns, bill, ledger, earned: ledger['prizes'] ?? 0 });

describe('late-career cash flow', () => {
  it('separates building, completion and full years, and keeps unfinished houses', () => {
    const rows = cashBySeason([books(3, 600, 100), books(4, 600, 50), books(4, 700, 50, { prizes: 100 }), books(4, 700, 0)], 600, 4);
    expect(rows.map(r => r.phase)).toEqual(['before', 'completion', 'after', 'after']);
    expect(rows.map(r => r.weeks)).toEqual([6, 12, 14, null]);
    expect(rows.map(r => r.cashEffect)).toEqual([null, 0, 2, 0]);
    expect(rows.map(r => r.payrollEffect)).toEqual([null, 6, 0, null]);
    expect(rows.every(r => r.unreconciled === 0 && r.firstFull === 2)).toBe(true);
    expect(cashBySeason([books(3, 400, 50)], 600, 4)[0]).toMatchObject({ firstFull: null, phase: 'unfinished', unreconciled: -200 });
    expect(cashBySeason([books(4, 600, 50)], 600, 4)[0]).toMatchObject({ firstFull: 1, phase: 'completion' });
  });

  it('keeps gross costs, gate receipts and prizes after fees separate', () => {
    const ledger = { 'A feast: supper': -30, 'Holding a tourney': -250, 'The builders finished: maps': -450,
      wages: -100, gate: 100, prizes: 420, 'entry fees': -25 };
    expect(cashBySeason([books(1, 665, 40, ledger)], 1000, 4)[0]).toMatchObject({
      feasts: 30, hosting: 250, buildingRooms: 450, prizes: 420, entryFees: 25, netPrizes: 395, net: -335, unreconciled: 0,
    });
  });

  it('counts each weekly settlement once, including the final one and excluding the opening debt', () => {
    const amounts = Array<number>(2 * SEASON.weeks + 1).fill(0);
    amounts[0] = 172;
    amounts[SEASON.weeks] = 20;
    amounts[2 * SEASON.weeks] = 10;
    expect(debtBySeason(amounts, SEASON.weeks)).toEqual([
      { openingOwed: 172, owingWeeks: 1, owed: 20 }, { openingOwed: 20, owingWeeks: 1, owed: 10 },
    ]);
    expect(() => debtBySeason(amounts.slice(1), SEASON.weeks)).toThrow(RangeError);
  });

  it('measures recovery from the cash left after the initial loss', () => {
    const amounts: number[] = [];
    const c = play(1, 1, PLANS.sensible, game => ({
      ...game, house: { ...change(game.house, { crowns: -340 }, 'A bad start'), owed: 172 },
    }), h => { amounts.push(h.owed); return h; });
    const [year] = cashBySeason(c.seasons, c.openingCash, KEEP.spaces);
    expect(year).toMatchObject({ setup: -340, openingCash: 60, net: c.seasons[0]!.crowns - 60, unreconciled: 0 });
    expect(year!.netPrizes).toBe(Object.values(c.competitions[0]!).reduce((n, r) => n + r.netPrizes, 0));
    expect(debtBySeason([...amounts, c.game.house.owed], SEASON.weeks)[0]).toEqual({ openingOwed: 172, owingWeeks: c.owing, owed: c.arrears[0] });
  });
});
