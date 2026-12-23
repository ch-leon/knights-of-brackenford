// Every system at once, for a few seasons: the money holds up, and nobody is stuck. The wide ranges are on
// purpose. For the real tables, see docs/knights/balance.md.
import { describe, expect, it } from 'vitest';
import { change } from '../../src/knights/house';
import { mean, middle, PLANS, play } from './gameBots';

const SEEDS = [1, 7920, 15839, 23758, 31677, 39596], SEASONS = 6;

describe('the whole game, played by bots', () => {
  it('leaves a careful house paying its way, with something put by but not a hoard', () => {
    const all = SEEDS.map((s) => play(s, SEASONS, PLANS.sensible)), hand = all.map((c) => c.seasons[SEASONS - 1]!).map((s) => s.crowns / s.bill);
    expect(mean(all.map((c) => c.owing))).toBeLessThan(2);
    expect(middle(hand)).toBeGreaterThan(2); expect(middle(hand)).toBeLessThan(12);
    const rode = all.flatMap((c) => c.rode), won = rode.reduce((n, r) => n + r.won, 0) / rode.reduce((n, r) => n + r.ridden, 0);
    expect(won).toBeGreaterThan(0.55); expect(won).toBeLessThan(0.82);
  }, 60_000);

  it('lets a house that starts broke and in debt climb out within the season', () => {
    const all = SEEDS.map((s) => play(s, 2, PLANS.handsOff, (g) => ({ ...g, house: { ...change(g.house, { crowns: -340 }, 'A bad start'), owed: 172 } })));
    for (const c of all) expect(c.game.house.owed).toBe(0);
    expect(mean(all.map((c) => c.owing))).toBeLessThan(8);
  }, 60_000);
});
