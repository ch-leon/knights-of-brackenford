// The bots that measure Release 1: the three ways to run a house play as they say they do, and the figures
// count what they claim to. The figures themselves are in docs/knights/balance.md.
import { describe, expect, it } from 'vitest';
import { clearGearComparisons } from '../../src/knights/armoury';
import { newGame } from '../../src/knights/game';
import { change } from '../../src/knights/house';
import { formerIn, grow, knightsAwarded, PLANS, play, rides, type Career, type Rode } from './gameBots';
import { apart, pairedDifference, RELEASE_PLANS, savingsOf, seedOf, showWeeks, splitHouses, summarise, table, tally, WAYS, type ReleasePlan } from './releaseBots';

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
    expect(tally(c)).toMatchObject({ lost: 1, sentAway: 0, boardHires: 1 });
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
    expect(RELEASE_PLANS).toEqual(expect.arrayContaining(['family', 'strictFamily', 'ignores']));
    const extended = table({ sensible: row, plain: row, family: row, raise: row, stars: row, veterans: row, strictFamily: row, ignores: row }, 1);
    expect(extended.slice(8).map(([label]) => label)).toEqual(['Weeks saved, no board hires / sensibly', 'Events won in season 1, full village / ignored']);
    expect(rows.flat().join()).not.toMatch(/NaN|undefined|Infinity/);
    expect(apart([0.5, 0.4, 0.45])).toBeCloseTo(0.2);
  });
});

describe('matched land trials', () => {
  it('keeps the old seeds and gives each plan the same complete holdout, even across a short final share', () => {
    expect(seedOf(0)).toBe(1);
    expect(seedOf(1)).toBe(7920);
    const plans = ['family', 'strictFamily'] as const, shares = splitHouses(plans, 19, 10, 128);
    for (const p of plans) {
      const ids = shares.filter((s) => s.plan === p).flatMap(({ from, to }) => Array.from({ length: to - from }, (_, i) => from + i));
      expect(ids).toEqual(Array.from({ length: 19 }, (_, i) => 128 + i));
    }
    for (const bad of [-1, 0.5, NaN]) expect(() => splitHouses(plans, 1, 10, bad)).toThrow(RangeError);
    expect(() => splitHouses(plans, 1, 0)).toThrow(RangeError);
    expect(() => splitHouses(['family', 'family'], 1, 10)).toThrow();
  });

  it('pairs by index, pools distinct events, and resamples both plans together', () => {
    const a = [{ index: 4, events: [1, 1], won: [0, 1], weeks: [9.2] }, { index: 5, events: [1, 3], won: [0, 0], weeks: [5] }];
    const b = [{ index: 5, events: [1, 3], won: [1, 0], weeks: [3] }, { index: 4, events: [1, 1], won: [1, 1], weeks: [7.2] }];
    expect(pairedDifference(a, b, 'last')).toMatchObject({ estimate: 0, low: 0, high: 0, valid: 5000 });
    expect(pairedDifference(a, b, 'career').estimate).toBeCloseTo(-100 / 3);
    const savings = pairedDifference(a, b, 'savings');
    for (const n of [savings.estimate, savings.low, savings.high]) expect(n).toBeCloseTo(2);
    expect(() => pairedDifference(a, b.slice(1), 'career')).toThrow();
    expect(() => pairedDifference(a, [b[0]!, b[0]!], 'career')).toThrow();
    expect(() => pairedDifference([a[0]!, a[0]!], b, 'career')).toThrow();
  });

  it('leaves undefined shares and savings out of the intervals', () => {
    const empty = [{ index: 0, events: [0], won: [0], weeks: [null] }];
    for (const measure of ['last', 'career', 'savings'] as const) {
      expect(pairedDifference(empty, empty, measure)).toEqual({ estimate: null, low: null, high: null, valid: 0 });
    }
  });

  it('uses each reward amount even when several knights arrive together', () => {
    expect(knightsAwarded([{ kind: 'coins', amount: 40 }, { kind: 'knight', amount: 2 }])).toBe(2);
  });

  it('keeps the upper middle unrounded and reports houses without a bill separately', () => {
    const result = savingsOf([{ weeks: [4, 9.2] }, { weeks: [8] }, { weeks: [null] }]);
    expect(result).toEqual({ weeks: 9.2, noBill: 1 });
    expect(showWeeks(result)).toBe('9.2 (1 without payroll)');
    expect(savingsOf([{ weeks: [null] }])).toEqual({ weeks: null, noBill: 1 });
  });

  it('reconciles offers, eligible skips, starts and results each season', () => {
    const c = play(1, 2, PLANS.sensible), t = tally(c);
    expect(t.beforeRollover).toHaveLength(2);
    expect(t.netCash.reduce((a, b) => a + b, t.openingCash)).toBe(t.cash[1]);
    expect(t.questRecruits + c.game.house.waiting.length).toBe(t.questRewards);
    expect(t.competitions[1]!.castle).toMatchObject({ started: 1, riders: 5, firsts: 5, wins: 1, netPrizes: 395 });
    t.competitions.forEach((byKind, year) => {
      const rows = Object.values(byKind);
      for (const r of rows) {
        expect(r.eligible).toBeLessThanOrEqual(r.offered);
        expect(r.skipped + r.started).toBe(r.eligible);
      }
      for (const [key, totals] of [['started', t.events], ['wins', t.won], ['riders', t.entries], ['firsts', t.firsts]] as const) {
        expect(rows.reduce((n, r) => n + r[key], 0)).toBe(totals[year]);
      }
      const net = c.rode.filter((r) => r.season === year + 1).reduce((n, r) => n + r.crowns - r.fee, 0);
      expect(rows.reduce((n, r) => n + r.netPrizes, 0)).toBeCloseTo(net);
    });
  });

  it('only the historical family plan hires below four, even when both can afford it', () => {
    const starters = ['cael', 'torra', 'pip', 'aldous', 'iri'] as const;
    for (const count of [3, 4, 5]) {
      const start = newGame({ seed: 1, name: 'Bot', colours: 'lastlight-teal', knights: starters.slice(0, count) });
      const game = { ...start, house: change({ ...start.house, week: 6 }, { crowns: 10000 }, 'Windfall') };
      const family = grow(game, PLANS.family), hired = Number(count === 3);
      expect(family.house.knights).toHaveLength(count + hired);
      expect(family.hiring.candidates).toHaveLength(game.hiring.candidates.length - hired);
      expect(grow(game, PLANS.strictFamily)).toBe(game);
    }
  });

  it('stays off the board even after losing a starter', () => {
    const c = play(1, 1, PLANS.strictFamily, undefined, (h) => h.week === 5 ? { ...h, knights: h.knights.filter((k) => k.id !== 'cael') } : h);
    expect(tally(c).boardHires).toBe(0);
    expect(PLANS.strictFamily).toEqual({ ...PLANS.family, noBoard: true });
  });
});

it('keeps the same ledger after another house has considered the same equipment', () => {
  const seed = seedOf(4);
  clearGearComparisons();
  const fresh = play(seed, 1, PLANS.neglects).seasons[0]!;
  // Do not let the reference run prime the comparisons for the warm-up.
  clearGearComparisons();
  play(seed, 1, PLANS.sensible, (g) => ({ ...g, house: { ...g.house, crowns: 60, owed: 172 } }));
  const repeated = play(seed, 1, PLANS.neglects).seasons[0]!;
  expect(repeated.ledger).toEqual(fresh.ledger);
  expect(repeated.crowns).toBe(fresh.crowns);
}, 60_000);
