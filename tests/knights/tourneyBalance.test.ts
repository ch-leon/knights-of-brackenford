// Whether each competition is worth entering, from bots riding them over and over. Apart from
// tourney.test.ts because it is the slow part, and test files run side by side.
import { describe, expect, it } from 'vitest';
import { COMPETITION_IDS, outlook, rideOut, settle } from '../../src/knights/tourney';
import { favourites, LEVELS, offerOf, open, seeds, survey, worth } from './tourneyBots';

describe('the balance', () => {
  it('shows honest odds before you enter', () => {
    const wins = seeds(400).filter((seed) => settle(rideOut({ ...open('cheese', 9), offer: { ...offerOf('cheese', 9), seed: seed * 31 } })).finishes[0]!.place === 1).length / 400;
    expect(Math.abs(outlook(open('cheese', 9), 400).win - wins)).toBeLessThan(0.1);
  });

  it('always rewards a better knight, and never makes one a certainty', () => {
    for (const [id, row] of Object.entries(survey(40))) {
      const seen = row.filter((o) => o !== null);
      expect(seen.length, id).toBeGreaterThanOrEqual(2);
      seen.forEach((o, i) => { expect(o.win, id).toBeLessThan(0.95); const down = seen[i - 1]; if (down) expect(worth(o), id).toBeGreaterThan(worth(down)); });
    }
  }, 90_000);

  it('makes every competition the best choice for somebody, and none of them for everybody', () => {
    // Enough seasons that something best nine times in ten isn't best every time by luck.
    const by = LEVELS.map((level) => favourites(40, level));
    for (const id of COMPETITION_IDS) {
      const share = by.map((b) => b[id]).filter((s) => s !== undefined).map((s) => s.best / s.offered);
      expect(Math.max(...share), id).toBeGreaterThan(0.1);
    }
    for (const b of by) for (const [id, s] of Object.entries(b)) if (s.offered >= 10) expect(s.best / s.offered, id).toBeLessThan(1);
  }, 90_000);
});
