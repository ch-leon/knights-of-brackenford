// The melee on the season's calendar: a placing and then a call for every beat, against four from one
// other house, with the prize paid once. The rules of the fight itself are in melee.test.ts.
import { describe, expect, it } from 'vitest';
import { canShout, muster, MUSTER_CALLS, musterCall, musterCalls, placingCall, rumourAt, SHOUTS, TEAM, WAIT, type Muster } from '../../src/knights/melee';
import {
  COMPETITION_NUMBERS, currentBout, currentContest, currentJoust, isOver, nextJoust, playCall, prizeFor, refusal, rideNext, rideOut, seasonCalendar, settle, skipToMine, type Competition,
} from '../../src/knights/tourney';
import { offerOf, open, RICH, seeds, team } from './tourneyBots';

const inSave = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const field = (c: Competition): Muster => { const b = currentBout(c)!; if (b.sport !== 'melee') throw new Error('Not a melee'); return b.match; };
const PLACE = placingCall(['front', 'front', 'flank', 'banner']);
/** Shout whatever can be shouted, a different one each time, and otherwise wait. */
const callFor = (c: Competition, i: number): string => { const { melee } = field(c); return melee ? (i % 3 === 0 ? SHOUTS.find((s, n) => (n + i) % 2 === 0 && canShout(melee, 'left', s)) : undefined) ?? WAIT : PLACE; };

describe('the melee as a list of calls', () => {
  it('has a call for every way to stand, every shout, and saying nothing', () => {
    expect(MUSTER_CALLS).toHaveLength(3 ** TEAM + SHOUTS.length + 1); expect(new Set(MUSTER_CALLS).size).toBe(MUSTER_CALLS.length);
  });

  it('wants everyone placed first, and only once', () => {
    const { yours, theirs, seed } = field(open('melee')), start = muster(seed, yours, theirs);
    expect(musterCalls(start)).toEqual([]);
    for (const call of [...SHOUTS, WAIT, 'lunch']) expect(() => musterCall(start, call)).toThrow(/not a way to stand/);
    const placed = musterCall(start, PLACE);
    expect(placed.placing).toEqual(['front', 'front', 'flank', 'banner']); expect(placed.melee!.beats).toEqual([]);
    expect(() => musterCall(placed, PLACE)).toThrow(/not a shout/); expect(() => musterCall(placed, 'up')).toThrow();
  });

  it('gives the same melee when its calls are played again, whoever made them', () => {
    for (const seed of seeds(30)) {
      const { yours, theirs } = field(open('melee', seed));
      let m = muster(seed, yours, theirs);
      while (!m.melee?.verdict) m = musterCall(m);
      expect(musterCalls(m).reduce(musterCall, muster(seed, yours, theirs))).toEqual(m);
    }
  });

  it('is overheard telling the truth about where they stand', () => {
    for (const seed of seeds(20)) { const m = field(open('melee', seed)), r = rumourAt(m); expect(m.against.filter((p) => p === r.post)).toHaveLength(r.count); }
  });
});

describe('the melee on the calendar', () => {
  it('needs four knights, and turns up in nearly every season', () => {
    expect(refusal(offerOf('melee'), RICH, team('melee', 3))).toBe('Choose 4 knights'); expect(refusal(offerOf('melee'), RICH, team('melee'))).toBeNull();
    expect(seeds(100).filter((seed) => seasonCalendar(seed, 1).some((o) => o.competition === 'melee')).length).toBeGreaterThan(85);
  });

  it('is yours against four from one other house, a hired hand in their colours among them', () => {
    const houses = new Set<string>();
    for (const seed of seeds(40)) {
      const c = open('melee', seed), theirs = c.entrants.slice(TEAM);
      expect(c.entrants.slice(0, TEAM).map((e) => e.id)).toEqual(c.mine);
      expect(theirs).toHaveLength(TEAM); expect(new Set(theirs.map((e) => e.house)).size).toBe(1); expect(theirs[0]!.house).not.toBe(RICH.house);
      expect(theirs.map((e) => e.id.startsWith('wanderer'))).toEqual([false, false, false, true]);
      houses.add(theirs[0]!.house);
    }
    expect(houses.size).toBeGreaterThan(3);
  });

  it('plays the same after a reload, at every call, and never changes what came before', () => {
    for (const seed of seeds(12)) {
      let c = open('melee', seed);
      expect(nextJoust(c)).toBeNull(); expect(currentJoust(c)).toBeNull(); expect(currentContest(c)).toBeNull(); expect(skipToMine(c)).toEqual(c);
      for (let i = 0; !isOver(c); i++) {
        const before = field(c), call = callFor(c, i), a = playCall(c, call);
        expect(playCall(inSave(c), call)).toEqual(a); expect(a.competition.calls).toHaveLength(i + 1);
        expect(field(a.competition)).toEqual(a.bout.match);
        expect(field(a.competition).melee!.beats.slice(0, before.melee?.beats.length ?? 0)).toEqual(before.melee?.beats ?? []);
        c = inSave(a.competition);
      }
      expect(() => playCall(c, WAIT)).toThrow(); expect(rideNext(c)).toEqual(c);
    }
  });

  it('can be left part way through, keeping your placing and your shouts', () => {
    const placed = playCall(open('melee', 3), PLACE).competition, one = playCall(placed, 'charge').competition, done = rideOut(one);
    expect(done.calls.slice(0, 2)).toEqual([PLACE, 'charge']); expect(isOver(done)).toBe(true); expect(rideOut(inSave(one))).toEqual(done);
  });

  it('pays the house once, teaches everyone who went, and hurts only those who were floored', () => {
    let floored = 0, hurt = 0, won = 0;
    for (const seed of seeds(300)) {
      const c = rideOut(open('melee', seed, team('melee', 4, 50))), r = settle(c), { melee } = field(c), place = melee!.verdict!.winner === 'left' ? 1 : 2, prize = prizeFor(c.offer, place)!;
      expect(r.finishes.map((f) => f.place)).toEqual([place, place, place, place]); expect({ crowns: r.crowns, renown: r.renown }).toEqual({ crowns: prize.crowns, renown: prize.renown });
      const fell = c.mine.map((id) => melee!.beats.flatMap((b) => b.blows).filter((b) => b.on === id && b.floored).length);
      c.mine.forEach((id, i) => {
        expect(r.xp[id]).toBeGreaterThan(0); expect(r.record[id]).toEqual({ ridden: 0, won: 0, unhorsings: 0 });
        if (!fell[i]) expect(r.hurts.map((h) => h.knightId)).not.toContain(id);
      });
      floored += fell.reduce((a, b) => a + b, 0); hurt += r.hurts.length; won += place === 1 ? 1 : 0;
    }
    expect(hurt / floored).toBeGreaterThan(0.05); expect(hurt / floored).toBeLessThan(0.15);
    expect(won / 300).toBeGreaterThan(0.2); expect(won / 300).toBeLessThan(0.6);
  });

  it('finds rivals near its level', () => {
    const n = COMPETITION_NUMBERS.melee, all = seeds(40).flatMap((seed) => open('melee', seed).entrants.slice(TEAM)), mean = all.reduce((sum, e) => sum + Object.values(e.stats).reduce((a, b) => a + b, 0) / 6, 0) / all.length;
    expect(Math.abs(mean - n.level)).toBeLessThan(6);
  });
});
