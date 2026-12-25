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
    // The armoury is for using: they buy, they make things better, and they dress for whoever is coming.
    for (const { game: { armoury }, sets } of all) { expect(armoury.things.length).toBeGreaterThan(4); expect(armoury.things.some((t) => t.step > 0)).toBe(true); expect(sets.changed / sets.of).toBeGreaterThan(0.5); }
  }, 60_000);

  it('lives in a full village, a forgotten one or an empty one, as the plan says', () => {
    const [full, forgotten, empty] = (['sensible', 'neglects', 'ignores'] as const).map((p) => play(1, 4, PLANS[p]).seasons[3]!);
    expect(full!.homes).toBeGreaterThan(3); expect(full!.happy).toBeGreaterThan(full!.homes / 2);
    expect(forgotten!.homes).toBeGreaterThan(3); expect(forgotten!.happy).toBeLessThan(full!.happy);
    expect(empty!.homes).toBe(1);
  }, 60_000);

  it('never buys anything for a house that never opens the Armoury', () => {
    const c = play(1, 2, PLANS.unarmed);
    expect(c.game.armoury.things.every((t) => !t.step && (t.find || (t.slot === 'horse' && !t.paid)))).toBe(true);
  }, 60_000);

  it('lets a house that starts broke and in debt climb out within the season', () => {
    const all = SEEDS.map((s) => play(s, 2, PLANS.handsOff, (g) => ({ ...g, house: { ...change(g.house, { crowns: -340 }, 'A bad start'), owed: 172 } })));
    // Any house can have a bad week, so one of them may be a few crowns short on the very last day.
    expect(all.filter((c) => c.game.house.owed).length).toBeLessThan(2);
    expect(mean(all.map((c) => c.owing))).toBeLessThan(8);
  }, 60_000);
});
