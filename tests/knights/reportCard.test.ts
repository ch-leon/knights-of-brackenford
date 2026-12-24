// The contest report card (reportCard.ts): its own sums, and the promises it holds the competitions to.
import { describe, expect, it } from 'vitest';
import { ORDERS, TIERS } from '../../src/knights/people';
import { COMPETITION_IDS, COMPETITION_NUMBERS } from '../../src/knights/tourney';
import { career, classCard, homeless, markClasses, picks, STARTERS, usesArchery } from './reportCard';

const often = (share: number, wobble = 0.05): number[] => Array.from({ length: 40 }, (_, i) => share + (i % 2 ? wobble : -wobble));

describe('the marks', () => {
  it('calls a class good at something only when it wins clearly more than the average class', () => {
    const row = markClasses({ Archer: often(0.6), Cleric: often(0.4), Squire: often(0.5) });
    expect(row.Archer!.win).toBeCloseTo(0.6); expect(row.Archer!.against).toBeCloseTo(1.2);
    expect([row.Archer!.good, row.Cleric!.good, row.Squire!.good]).toEqual([true, false, false]);
    // A little better is not enough, and neither is a lot better by luck.
    expect(markClasses({ Archer: often(0.52), Cleric: often(0.48) }).Archer!.good).toBe(false);
    expect(markClasses({ Archer: [1, 0, 1, 0, 1], Cleric: often(0.4) }).Archer!.good).toBe(false);
  });

  it('names the classes with nowhere to shine', () => {
    const lances = markClasses({ Commander: often(0.6), Archer: often(0.3) }), bows = markClasses({ Commander: often(0.3), Archer: often(0.6) });
    expect(homeless({ goose: lances })).toEqual(ORDERS.filter((o) => o !== 'Commander'));
    expect(homeless({ goose: lances, pigfair: bows })).toEqual(ORDERS.filter((o) => o !== 'Commander' && o !== 'Archer'));
  });

  it('marks every class that is allowed in, and nobody who is not', () => {
    const card = classCard(4, 2);
    for (const id of COMPETITION_IDS) for (const order of ORDERS) {
      const { orders } = COMPETITION_NUMBERS[id];
      if (orders && !orders.includes(order)) expect(card[id][order], `${order} in ${id}`).toBeUndefined();
      else if (COMPETITION_NUMBERS[id].noBetterThan === undefined) expect(card[id][order], `${order} in ${id}`).toBeDefined();
    }
  });
});

describe('the competitions', () => {
  it('are each the best thing on some weeks, for knights you can really hire', () => {
    const by = TIERS.map((tier) => picks(25, tier));
    for (const id of COMPETITION_IDS) expect(Math.max(...by.map((b) => (b[id] ? b[id].best / b[id].offered : 0))), id).toBeGreaterThan(0.1);
  }, 60_000);

  // Until Archery counts for something, an Archer can't have anywhere to shine, so this waits for the first
  // competition that uses it and then switches itself on. If it fails, run `npm run contests` to see the
  // whole card: the fix is a competition that suits the class named, not a lower bar.
  it.skipIf(!COMPETITION_IDS.some(usesArchery))('give every class one they are good at', () => {
    expect(homeless(classCard(200, 10)), 'classes with nothing they are good at').toEqual([]);
  }, 300_000); // One long simulation: about 70 s on a quiet CI runner, 137 s on a busy one.
});

describe('five seasons', () => {
  it('keep four knights fed and busy, and give each of them something to win', () => {
    const houses = [1, 2, 3, 4, 5, 6].map((seed) => career(seed));
    for (const years of houses) {
      expect(years).toHaveLength(5);
      expect(years[4]!.crowns).toBeGreaterThan(0); expect(years[4]!.renown).toBeGreaterThan(years[0]!.renown);
      for (const y of years) { expect(y.won).toBeLessThanOrEqual(y.entered); expect(y.entered).toBeGreaterThan(0); }
    }
    for (const id of STARTERS) expect(houses.flat().reduce((n, y) => n + y.knights[id].won, 0), id).toBeGreaterThan(0);
    expect(career(1)).toEqual(houses[0]);
  }, 60_000);
});
