// Split the season that finishes the keep from the full years that follow.
// A house can double its reserves in weeks simply by halving the bill.
import type { Season } from './gameBots';

type Books = Pick<Season, 'crowns' | 'bill' | 'rooms' | 'earned' | 'ledger'>;
/** The opening debt precedes all weekly settlements. The last observation closes the last season. */
export function debtBySeason(observations: readonly number[], weeks: number) {
  if (!Number.isSafeInteger(weeks) || weeks < 1 || observations.length <= 1 || (observations.length - 1) % weeks !== 0) {
    throw new RangeError('Expected an opening balance and complete weeks for each season');
  }
  return Array.from({ length: (observations.length - 1) / weeks }, (_, i) => {
    const start = i * weeks, end = start + weeks;
    const owingWeeks = observations.slice(start + 1, end + 1).filter(n => n > 0).length;
    return { openingOwed: observations[start]!, owingWeeks, owed: observations[end]! };
  });
}

export function cashBySeason(seasons: readonly Books[], opening: number, spaces: number) {
  const full = seasons.findIndex((s) => s.rooms >= spaces);
  return seasons.map((s, i) => {
    const previous = seasons[i - 1];
    const openingCash = previous?.crowns ?? opening, net = s.crowns - openingCash;
    // The debt fixture records its setup transaction in the first diary before play starts.
    const setup = i === 0 ? (s.ledger['A bad start'] ?? 0) : 0;
    const ledgerNet = Object.values(s.ledger).reduce((a, b) => a + b, 0) - setup;
    // Gross spending only. Gate receipts and the benefits of a feast are separate.
    const spentOn = (prefix: string) => Object.entries(s.ledger).reduce((n, [what, value]) =>
      what.startsWith(prefix) ? n + Math.max(0, -value) : n, 0);
    const feasts = spentOn('A feast:'), hosting = spentOn('Holding '), buildingRooms = spentOn('The builders finished:');
    const prizes = s.ledger['prizes'] ?? 0, entryFees = Math.max(0, -(s.ledger['entry fees'] ?? 0));
    const phase = full < 0 ? 'unfinished' : i < full ? 'before' : i === full ? 'completion' : 'after';
    const weeks = s.bill > 0 ? s.crowns / s.bill : null;
    const previousBill = previous?.bill;
    // Keep the old bill fixed first, then apply the change in payroll to closing cash.
    const cashEffect = previousBill && previousBill > 0 ? net / previousBill : null;
    const payrollEffect = previousBill && previousBill > 0 && weeks !== null ? weeks - s.crowns / previousBill : null;
    return { season: i + 1, phase, firstFull: full < 0 ? null : full + 1, openingCash, crowns: s.crowns, bill: s.bill,
      weeks, cashEffect, payrollEffect, net, feasts, hosting, buildingRooms, earned: s.earned, rooms: s.rooms,
      prizes, entryFees, netPrizes: prizes - entryFees, setup, unreconciled: net - ledgerNet, ledger: s.ledger };
  });
}
