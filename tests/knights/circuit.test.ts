// The race to the Grand Tourney (src/knights/tourney/circuit.ts): points, the contests you skip, and who gets a place.
import { describe, expect, it } from 'vitest';
import {
  COMPETITION_IDS, COMPETITION_NUMBERS, enter, finishWeek, invite, isOver, newCircuit, placings, pointsFrom, pointsShort, raceTable, rideOut, rideWithout, rivalHouses, score, starsOf,
  TOURNEY_TUNING, uninvited, type Circuit, type RaceRow, type RivalHouse,
} from '../../src/knights/tourney';
import { ordinal } from '../../src/utils/ordinal';
import { race, team as going } from './circuitBots';
import { flat, offerOf, open, RICH, seeds } from './tourneyBots';

const T = TOURNEY_TUNING.circuit, HOUSES = rivalHouses(5, 1, RICH.house), NAMES = HOUSES.flatMap((h) => h.riders.map((r) => r.id));
const with_ = (points: Record<string, number>): Circuit => ({ season: 1, points, counted: [] });
const mine = ['a', 'b', 'c', 'd'].map((id) => flat(id, 45));
const table = (points: Record<string, number>): RaceRow[] => raceTable(with_(points), HOUSES, RICH.house, mine);
/** Every rival on the same points. */
const level = (n: number): Record<string, number> => Object.fromEntries(NAMES.map((id) => [id, n]));
const invited = (houses: readonly RivalHouse[]): string[] => houses.flatMap((h) => h.riders).filter((r) => r.invited).map((r) => r.id);

describe('points', () => {
  it('go to everybody with a name who rode, and more for harder competitions', () => {
    for (const id of COMPETITION_IDS) for (const seed of seeds(5)) {
      const c = rideOut(open(id, seed)), points = pointsFrom(c);
      if (id === 'grand') { expect(points).toEqual({}); continue; }
      for (const k of c.mine) expect(points[k], id).toBeGreaterThanOrEqual(T.rode);
      expect(Object.keys(points).every((who) => c.mine.includes(who) || who.startsWith('rival-'))).toBe(true);
      if (id === 'stranger') expect(Object.keys(points)).toEqual([...c.mine]);
    }
    expect(['pigfair', 'cheese', 'banners', 'quarterday'].map((id) => starsOf(id as 'pigfair'))).toEqual([1, 2, 3, 3]);
  });

  it('are what the tuning says for a knockout, and count once', () => {
    const c = rideOut(open('quarterday', 3)), winner = placings(c).find((p) => p.place === 1)!.id, out = c.bouts[0]!, beaten = out.winner === out.left ? out.right : out.left;
    const points = pointsFrom({ ...c, mine: c.entrants.map((e) => e.id) });
    expect(points[winner]).toBe(T.rode + 3 * T.wins[3]!); expect(points[beaten]).toBe(T.rode);
    const once = score(newCircuit(1), c);
    expect(score(once, c)).toBe(once);
    expect(score(newCircuit(2), c)).toEqual(newCircuit(2));
    expect(() => pointsFrom(open('quarterday', 3))).toThrow();
  });

  it('leave out whoever was still queueing when the bridge fell', () => {
    const c = seeds(40).map((s) => rideOut(open('ogre', s))).find((x) => x.bouts.length === 1)!;
    const rode = [c.bouts[0]!.left, c.bouts[0]!.right];
    expect(Object.keys(pointsFrom(c)).every((id) => rode.includes(id))).toBe(true);
  });
});

describe('a competition you skip', () => {
  it('is ridden by a full field without you, whatever it is, the same way every time', () => {
    for (const id of COMPETITION_IDS) for (const seed of seeds(6)) {
      const c = rideWithout(offerOf(id, seed), HOUSES, RICH.house);
      if (id === 'stranger') { expect(c).toBeNull(); continue; }
      expect(isOver(c!)).toBe(true); expect(c!.mine).toEqual([]);
      expect(new Set(c!.entrants.map((e) => e.id)).size, id).toBe(COMPETITION_NUMBERS[id].riders);
      expect(c!.entrants.some((e) => e.house === RICH.house)).toBe(false);
      expect(rideWithout(offerOf(id, seed), HOUSES, RICH.house)).toEqual(c);
      if (COMPETITION_NUMBERS[id].shape === 'house') expect(new Set(c!.entrants.map((e) => e.house)).size).toBe(2);
    }
  });

  it('never has a rider who was somewhere else that week, and the best of the rest ride too', () => {
    for (const seed of seeds(20)) {
      const ridden = [rideOut(open('quarterday', seed))], busy = ridden[0]!.entrants.map((e) => e.id);
      const week = { seed, number: 3, offers: [offerOf('quarterday', seed), offerOf('cheese', seed)], ridden, rivals: rivalHouses(seed, 1, RICH.house), yours: RICH.house };
      const { circuit, missed } = finishWeek(newCircuit(1), week);
      expect(missed.map((c) => c.offer.competition)).toEqual(['cheese']);
      expect(missed[0]!.entrants.some((e) => busy.includes(e.id))).toBe(false);
      expect(circuit.counted).toHaveLength(3);
      expect(finishWeek(newCircuit(1), week).circuit).toEqual(circuit);
      expect(finishWeek(circuit, week).circuit).toEqual(circuit);
    }
  });
});

describe('the table', () => {
  it('puts the first seven through, gives you a tie, and never sends somebody with nothing', () => {
    const t = table({ ...level(10), a: 10, b: 9 });
    expect(t.map((r) => r.place)).toEqual(t.map((_, i) => i + 1));
    expect(t[0]).toMatchObject({ id: 'a', through: true }); expect(t.filter((r) => r.through)).toHaveLength(T.places);
    expect(t.find((r) => r.id === 'b')!.through).toBe(false);
    expect(pointsShort(t, 'b')).toBe(1); expect(pointsShort(t, 'a')).toBe(0);
    expect(table({}).some((r) => r.through)).toBe(false);
  });

  it('says truly how many points would do it', () => {
    for (const seed of seeds(15)) {
      const r = race(seed, 45, 'some');
      for (const { id, through } of r.table.filter((x) => !x.through)) {
        expect(through).toBe(false);
        const at = (extra: number): boolean => raceTable({ ...r.circuit, points: { ...r.circuit.points, [id]: (r.circuit.points[id] ?? 0) + extra } }, r.rivals, RICH.house, r.knights).find((x) => x.id === id)!.through;
        const short = pointsShort(r.table, id);
        expect(at(short + 1)).toBe(true);
        if (r.table.find((x) => x.id === id)!.yours) { expect(at(short)).toBe(true); if (short > 1) expect(at(short - 1)).toBe(false); }
      }
    }
  });

  it('counts properly', () => { expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 25].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '25th']); });
});

describe('a place in the Grand Tourney', () => {
  it('is earned, or is the one kept for a local hero', () => {
    const none = table(level(5)), one = table({ ...level(5), a: 9 });
    expect(uninvited(none, ['b'], ['a', 'b'])).toBeNull();
    expect(uninvited(none, ['a', 'b'], ['a', 'b'])).toMatch(/one place/);
    expect(uninvited(one, ['a'], ['a', 'b'])).toBeNull();
    expect(uninvited(one, ['b'], ['a', 'b'])).toMatch(/^b is \d+(st|nd|rd|th) in the race/);
    // The one who earned it is in the infirmary, so the hero's place is open to somebody else.
    expect(uninvited(one, ['b'], ['b', 'c'])).toBeNull();
  });

  it('goes down the table when somebody stays away, and leaves one for a stranger unless the hero is yours', () => {
    const t = table({ ...level(1), ...Object.fromEntries(NAMES.map((id, i) => [id, 100 - i])), a: 200, b: 199 });
    expect(invited(invite(HOUSES, t, ['a', 'b']))).toHaveLength(5);
    expect(invited(invite(HOUSES, t, ['a']))).toHaveLength(6);
    expect(invited(invite(HOUSES, t, []))).toHaveLength(7);
    const noneOfYours = table(level(5));
    expect(invited(invite(HOUSES, noneOfYours, ['a']))).toHaveLength(7);
    for (const seed of seeds(10)) {
      const entry = enter(offerOf('grand', seed), RICH, mine.slice(0, 2), invite(HOUSES, t, ['a', 'b']));
      const ids = entry.ok ? entry.competition.entrants.map((e) => e.id) : [];
      expect(ids).toHaveLength(8); expect(ids.filter((id) => id.startsWith('wanderer'))).toHaveLength(1);
      expect(ids).toEqual(expect.arrayContaining(['a', 'b', ...NAMES.slice(0, 5)]));
    }
  });
});

describe('is it a race?', () => {
  const share = (quality: number, habit: 'all' | 'some'): number => seeds(40).filter((s) => race(s, quality, habit).table.some((r) => r.yours && r.through)).length / 40;
  it('that good knights usually win a place in, weak ones sometimes, and it pays to turn up', { timeout: 30_000 }, () => {
    const weak = share(35, 'all'), fair = share(50, 'all'), good = share(62, 'all'), lazy = share(50, 'some');
    expect(weak).toBeLessThan(0.4); expect(fair).toBeGreaterThan(0.45); expect(fair).toBeLessThan(0.9);
    expect(good).toBeGreaterThan(0.85); expect(lazy).toBeLessThan(fair);
  });
  it('that nobody is shut out of the end of', () => {
    for (const seed of seeds(20)) for (const habit of ['all', 'none'] as const) {
      const r = race(seed, 35, habit), ids = going(r).map((k) => k.id);
      expect(uninvited(r.table, ids, r.knights.map((k) => k.id))).toBeNull();
      expect(enter(r.grand, RICH, going(r), invite(r.rivals, r.table, ids)).ok).toBe(true);
    }
  });
});
