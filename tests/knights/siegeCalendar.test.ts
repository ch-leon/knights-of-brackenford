// The wooden castle on the season's calendar: jobs and then a call for every beat, against five from one
// other house, at most once a season, with the prize paid once. The rules are in siege.test.ts.
import { describe, expect, it } from 'vitest';
import { canShout, jobsCall, rumourAt, SHOUTS, siegecraft, STORM_CALLS, storm, stormCall, stormCalls, TEAM, WAIT, type Storm } from '../../src/knights/siege';
import {
  COMPETITION_NUMBERS, currentBout, currentContest, currentJoust, currentMelee, currentStorm, isOver, nextJoust, playCall, prizeFor, refusal, rideNext, rideOut, seasonCalendar, settle, skipToMine, type Competition,
} from '../../src/knights/tourney';
import { offerOf, open, RICH, seeds, team } from './tourneyBots';

const inSave = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const field = (c: Competition): Storm => { const b = currentBout(c)!; if (b.sport !== 'castle') throw new Error('Not a castle'); return b.match; };
const GIVE = jobsCall(['ram', 'ram', 'bow', 'aid', 'flag']);
/** Shout whatever can be shouted now and then, and otherwise wait. */
const callFor = (c: Competition, i: number): string => { const { siege } = field(c); return siege ? (i % 3 === 0 ? SHOUTS.find((s, n) => (n + i) % 2 === 0 && canShout(siege, s)) : undefined) ?? WAIT : GIVE; };

describe('the castle as a list of calls', () => {
  it('has a call for every way to give out the jobs, every shout, and saying nothing', () => {
    expect(STORM_CALLS).toHaveLength(4 ** TEAM + SHOUTS.length + 1); expect(new Set(STORM_CALLS).size).toBe(STORM_CALLS.length);
  });

  it('wants the jobs given out first, and only once', () => {
    const { yours, theirs, seed } = field(open('castle')), start = storm(seed, yours, theirs);
    expect(stormCalls(start)).toEqual([]);
    for (const call of [...SHOUTS, WAIT, 'lunch']) expect(() => stormCall(start, call)).toThrow(/not a way to do it/);
    const given = stormCall(start, GIVE);
    expect(given.jobs).toEqual(['ram', 'ram', 'bow', 'aid', 'flag']); expect(given.siege!.beats).toEqual([]);
    expect(() => stormCall(given, GIVE)).toThrow(/not a shout/);
  });

  it('gives the same siege when its calls are played again, whoever made them', () => {
    for (const seed of seeds(30)) {
      const { yours, theirs } = field(open('castle', seed));
      let s = storm(seed, yours, theirs);
      while (!s.siege?.verdict) s = stormCall(s);
      expect(stormCalls(s).reduce(stormCall, storm(seed, yours, theirs))).toEqual(s);
    }
  });

  it('is overheard telling the truth about where they will be', () => {
    for (const seed of seeds(20)) { const s = field(open('castle', seed)), r = rumourAt(s); expect(s.against.filter((p) => p === r.post)).toHaveLength(r.count); }
  });
});

describe('the castle on the calendar', () => {
  it('needs five knights, and is built once a season at most', () => {
    expect(refusal(offerOf('castle'), RICH, team('castle', 4))).toBe('Choose 5 knights'); expect(refusal(offerOf('castle'), RICH, team('castle'))).toBeNull();
    const times = seeds(60).flatMap((seed) => [1, 2, 3].map((season) => seasonCalendar(seed, season).filter((o) => o.competition === 'castle').length));
    expect(Math.max(...times)).toBe(1); expect(times.filter((n) => n === 1).length / times.length).toBeGreaterThan(0.9);
  });

  it('is yours against five from one other house, hired hands in their colours making up the numbers', () => {
    const houses = new Set<string>();
    for (const seed of seeds(40)) {
      const c = open('castle', seed), theirs = c.entrants.slice(TEAM);
      expect(c.entrants.slice(0, TEAM).map((e) => e.id)).toEqual(c.mine);
      expect(theirs).toHaveLength(TEAM); expect(new Set(theirs.map((e) => e.house)).size).toBe(1); expect(theirs[0]!.house).not.toBe(RICH.house);
      expect(theirs.map((e) => e.id.startsWith('wanderer'))).toEqual([false, false, false, true, true]);
      houses.add(theirs[0]!.house);
    }
    expect(houses.size).toBeGreaterThan(3);
  });

  it('plays the same after a reload, at every call, and never changes what came before', () => {
    for (const seed of seeds(12)) {
      let c = open('castle', seed);
      expect(nextJoust(c)).toBeNull(); expect(currentJoust(c)).toBeNull(); expect(currentContest(c)).toBeNull(); expect(currentMelee(c)).toBeNull(); expect(skipToMine(c)).toEqual(c);
      for (let i = 0; !isOver(c); i++) {
        const before = field(c), call = callFor(c, i), a = playCall(c, call);
        expect(playCall(inSave(c), call)).toEqual(a); expect(a.competition.calls).toHaveLength(i + 1);
        expect(field(a.competition)).toEqual(a.bout.match); expect(currentStorm(a.competition)).toEqual(a.bout.match);
        expect(field(a.competition).siege!.beats.slice(0, before.siege?.beats.length ?? 0)).toEqual(before.siege?.beats ?? []);
        c = inSave(a.competition);
      }
      expect(() => playCall(c, WAIT)).toThrow(); expect(rideNext(c)).toEqual(c);
    }
  });

  it('can be left part way through, keeping the jobs and your shouts', () => {
    const given = playCall(open('castle', 3), GIVE).competition, one = playCall(given, 'cover').competition, done = rideOut(one);
    expect(done.calls.slice(0, 2)).toEqual([GIVE, 'cover']); expect(isOver(done)).toBe(true); expect(rideOut(inSave(one))).toEqual(done);
  });

  it('pays the house once, teaches everyone who went, and hurts only those who were put out of it', () => {
    let out = 0, hurt = 0, won = 0;
    for (const seed of seeds(300)) {
      const c = rideOut(open('castle', seed, team('castle', 5, 52))), r = settle(c), { siege } = field(c), place = siege!.verdict!.winner === 'storm' ? 1 : 2, prize = prizeFor(c.offer, place)!;
      expect(r.finishes.map((f) => f.place)).toEqual([place, place, place, place, place]); expect({ crowns: r.crowns, renown: r.renown }).toEqual({ crowns: prize.crowns, renown: prize.renown });
      const fell = c.mine.map((id) => siege!.beats.flatMap((b) => b.blows).filter((b) => b.on === id && b.floored).length);
      c.mine.forEach((id, i) => {
        expect(r.xp[id]).toBeGreaterThan(0); expect(r.record[id]).toEqual({ ridden: 0, won: 0, unhorsings: 0 });
        if (!fell[i]) expect(r.hurts.map((h) => h.knightId)).not.toContain(id);
      });
      out += fell.reduce((a, b) => a + b, 0); hurt += r.hurts.length; won += place === 1 ? 1 : 0;
    }
    expect(hurt / out).toBeGreaterThan(0.04); expect(hurt / out).toBeLessThan(0.14);
    expect(won / 300).toBeGreaterThan(0.25); expect(won / 300).toBeLessThan(0.65);
  });

  it('finds rivals about as good at it as its level says', () => {
    const n = COMPETITION_NUMBERS.castle, all = seeds(40).flatMap((seed) => open('castle', seed).entrants.slice(TEAM)), mean = all.reduce((sum, e) => sum + siegecraft(e), 0) / all.length;
    expect(Math.abs(mean - n.level)).toBeLessThan(6);
  });
});
