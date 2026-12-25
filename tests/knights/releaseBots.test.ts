// The bots that measure Release 1: the three ways to run a house play as they say they do, and the figures
// count what they claim to. The figures themselves are in docs/knights/balance.md.
import { describe, expect, it } from 'vitest';
import { formerIn, PLANS, play, rides, type Career, type Rode } from './gameBots';
import { apart, summarise, table, tally, WAYS, type ReleasePlan } from './releaseBots';

const SEEDS = [1, 7920, 15839], SEASONS = 4;

describe('three ways to run a house', () => {
  const all = Object.fromEntries(WAYS.map((w) => [w, SEEDS.map((s) => play(s, SEASONS, PLANS[w]))])) as Record<(typeof WAYS)[number], Career[]>;
  const starters = ['torra', 'cael', 'pip', 'aldous'];

  it('raises its own: takes on beginners, and never sends anybody away', () => {
    for (const c of all.raise) {
      expect(c.gone.filter((g) => !g.retired)).toEqual([]);
      expect(c.game.house.knights.length).toBeGreaterThan(6);
    }
  });

  it('buys stars: fewer and better, and its weakest make room', () => {
    const [stars, raise] = [all.stars, all.raise].map((cs) => summarise(cs.map(tally)));
    expect(stars!.overall).toBeGreaterThan(raise!.overall);
    expect(stars!.knights).toBeLessThan(raise!.knights);
  });

  it('keeps six veterans: about six, all grown but the starters', () => {
    for (const c of all.veterans) {
      const { knights } = c.game.house;
      // A knight a quest brings home stays until the week after.
      expect(knights.length).toBeLessThanOrEqual(7);
      expect(knights.filter((k) => !starters.includes(k.id) && k.joined < SEASONS * 12 - 1).every((k) => k.age! >= 22)).toBe(true);
    }
  });

  it('leaves every one of them paying its way', () => {
    for (const c of Object.values(all).flat()) expect(c.owing).toBeLessThan(SEASONS * 12 * 0.25);
  });
}, 60_000);

describe('what is counted', () => {
  it('tells a knight the house lost from one it sent away', () => {
    // Somebody walks out on the first Monday of the second month.
    const c = play(1, 1, PLANS.family, undefined, (h) => (h.week === 5 ? { ...h, knights: h.knights.filter((k) => k.id !== 'cael') } : h));
    expect(c.gone).toEqual([{ id: 'cael', season: 1, lost: true }]);
    expect(tally(c)).toMatchObject({ lost: 1, sentAway: 0 });
  });

  it('knows a former knight in the saddle, but not a stranger or one of your own', () => {
    const bout = (left: string, right: string) => ({ label: '', left, right, winner: left, by: '', score: { left: 1, right: 0 }, fallen: null });
    const gone = [{ id: 'cael', season: 1, lost: true }];
    expect(formerIn({ mine: ['pip', 'torra'], bouts: [bout('pip', 'cael'), bout('cael', 'torra'), bout('pip', 'torra'), bout('pip', 'rival'), bout('rival', 'cael')] }, gone)).toEqual(['cael', 'cael']);
  });

  it('counts rides for each knight, each season', () => {
    const rode = [['a', 1], ['a', 1], ['b', 1], ['b', 2]].map(([by, season]) => ({ by, season })) as Rode[];
    expect(rides({ rode, seasons: [{ knights: 3 }, { knights: 4 }] as Career['seasons'] })).toEqual([{ busiest: 2, average: 1 }, { busiest: 1, average: 0.25 }]);
  });

  it('counts an event once, however many of yours went to it', () => {
    const rode = [['w1', 1], ['w1', 5], ['w2', 3], ['w2', 2]].map(([event, place]) => ({ event, place, season: 1 })) as unknown as Rode[];
    expect(tally({ rode, gone: [], met: [], seasons: [{ knights: 2 }] as Career['seasons'] })).toMatchObject({ entries: [4], firsts: [1], events: [2], won: [1] });
  });

  it('fills in every line of the table', () => {
    const row = summarise([tally(play(1, 1, PLANS.plain))]), of = (firsts: number) => ({ ...row, firsts });
    const rows = table({ sensible: row, plain: row, family: row, raise: of(0.5), stars: of(0.4), veterans: of(0.45) } satisfies Record<ReleasePlan, typeof row>, 1);
    expect(rows).toHaveLength(8);
    expect(rows.flat().join()).not.toMatch(/NaN|undefined|Infinity/);
    expect(apart([0.5, 0.4, 0.45])).toBeCloseTo(0.2);
  });
});
