// Sports (src/knights/tourney/sports.ts): the competitions run whatever is played in them. Two sports that
// exist only here, one for pairs and one for everybody at once, take the place of the real ones and go
// through every shape, the entry desk, reloading and the prize-giving.
import { describe, expect, it, vi } from 'vitest';
import { branch } from '../../src/knights/people/roll';
import type { CompetitionNumbers, Entrant, FieldSport, PairSport } from '../../src/knights/tourney';

interface Coins { seed: number; names: string[]; calls: string[]; left: number; right: number }
/** First to three coins. Your call wins the toss when it matches. It goes by Archery alone, and `lose` gives the bout away. */
const coins: PairSport<Coins> = {
  kind: 'pair', noun: 'toss', calls: ['heads', 'tails', 'lose'], rating: ({ stats }) => stats.archery,
  start: (seed, riders) => ({ seed, names: riders.map((r) => r.id), calls: [], left: 0, right: 0 }),
  play(m, call) {
    const dice = branch(m.seed, `toss ${m.calls.length}`), own = dice.pick(['heads', 'tails']), side = dice.pick(['heads', 'tails']), called = call ?? own;
    return called === 'lose' ? { ...m, calls: [...m.calls, called], right: 3 } : { ...m, calls: [...m.calls, called], left: m.left + (called === side ? 1 : 0), right: m.right + (called === side ? 0 : 1) };
  },
  callsOf: (m) => m.calls,
  result: ({ left, right }) => (left < 3 && right < 3 ? null : { winner: left === 3 ? 'left' : 'right', by: 'coins', score: { left, right }, fallen: null }),
};

interface Queue { seed: number; names: string[]; turn: number; calls: string[]; scores: number[] }
const TURNS = 3;
/** Everyone rolls in turn, three times each, so you only choose when it comes round to you. */
const queue: FieldSport<Queue> = {
  kind: 'field', noun: 'roll', calls: ['high', 'low'], rating: ({ stats }) => stats.archery,
  start: (seed, riders) => ({ seed, names: riders.map((r) => r.id), turn: 0, calls: [], scores: riders.map(() => 0) }),
  play(m, call) {
    let at = m;
    do {
      const dice = branch(at.seed, `roll ${at.turn}`), own = dice.pick(['high', 'low']), who = at.turn % at.names.length, made = who === 0 ? (call ?? own) : own, got = dice.int(1, made === 'high' ? 6 : 3);
      at = { ...at, turn: at.turn + 1, calls: who === 0 ? [...at.calls, made] : at.calls, scores: at.scores.map((s, i) => (i === who ? s + got : s)) };
    } while (at.turn % at.names.length !== 0);
    return at;
  },
  callsOf: (m) => m.calls,
  result: (m) => (m.turn < m.names.length * TURNS ? null
    : { places: m.names.map((id, i) => ({ id, score: m.scores[i]! })).sort((a, b) => b.score - a.score).map(({ id }, i) => ({ id, place: i + 1 })), did: Object.fromEntries(m.names.map((id) => [id, { turns: TURNS, mishaps: id === 'k1' ? 1 : 0 }])), hurt: 1 }),
};

vi.mock('../../src/knights/tourney/sports', async (original) => {
  const real = await original<typeof import('../../src/knights/tourney/sports')>(), all: Record<string, unknown> = { ...real.SPORTS, coins, queue };
  const sportOf = (row: { sport?: string }): PairSport | FieldSport => all[row.sport ?? 'joust'] as PairSport;
  return { ...real, SPORTS: all, sportOf, suitability: (row: { sport?: string }, rider: Entrant) => sportOf(row).rating(rider) };
});
vi.mock('../../src/knights/tourney/tuning', async (original) => {
  const real = await original<typeof import('../../src/knights/tourney/tuning')>();
  return { ...real, COMPETITION_NUMBERS: Object.fromEntries(Object.entries<CompetitionNumbers>(real.COMPETITION_NUMBERS).map(([id, n]) => [id, { ...n, sport: n.shape === 'contest' ? 'queue' : 'coins', ...(id === 'pies' ? { enter: [1, 2] } : {}) }])) };
});

const { barred, COMPETITION_IDS, COMPETITION_NUMBERS, currentBout, currentContest, currentJoust, isOver, makeCall, nextJoust, outlook, playCall, rating, rideNext, rideOut, settle, SHAPES, skipToMine, suitability } = await import('../../src/knights/tourney');
const { flat, open, seeds, team } = await import('./tourneyBots');
const inSave = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
/** In the queue, a second knight of yours always gets hurt. */
const hurts = (mine: readonly string[], shape: string): { knightId: string; weeks: number }[] => (shape === 'contest' && mine.includes('k1') ? [{ knightId: 'k1', weeks: 1 }] : []);
const PAIRS = COMPETITION_IDS.filter((id) => COMPETITION_NUMBERS[id].shape !== 'contest'), FIELDS = COMPETITION_IDS.filter((id) => COMPETITION_NUMBERS[id].shape === 'contest');

describe('a sport that is not a joust', () => {
  it('runs in every shape, and pays, teaches and hurts by its own rules', () => {
    const seen = new Set<string>();
    for (const id of COMPETITION_IDS) for (const seed of seeds(12)) {
      const n = COMPETITION_NUMBERS[id], c = rideOut(open(id, seed)), r = settle(c);
      expect(isOver(c), id).toBe(true); expect(r.finishes, id).toHaveLength(c.mine.length); expect(r.hurts, id).toEqual(hurts(c.mine, n.shape));
      for (const f of r.finishes) { expect(f.place).toBeGreaterThanOrEqual(1); expect(f.place).toBeLessThanOrEqual(n.riders); }
      for (const mine of c.mine) { expect(r.record[mine]).toEqual({ ridden: 0, won: 0, unhorsings: 0 }); expect(r.xp[mine]).toBeGreaterThan(0); }
      expect(c.bouts.every((b) => b.by === 'coins')).toBe(true);
      seen.add(n.shape);
    }
    expect([...seen].sort()).toEqual([...SHAPES].sort());
  });

  it('is told what it is called', () => {
    expect(nextJoust(open('cheese'))!.label).toBe('Toss 1 of 6'); expect(nextJoust(open('goose'))!.label).toBe('The toss'); expect(nextJoust(open('neighbours'))!.label).toBe('First toss');
  });

  it('takes its own calls and refuses anyone else\'s', () => {
    const c = skipToMine(open('goose'));
    expect(playCall(c, 'lose').competition.bouts[0]!.winner).not.toBe('k0');
    expect(() => playCall(c, 'spur')).toThrow(/not a call/); expect(() => makeCall(c, 'spur')).toThrow(/not a joust/);
    expect(currentJoust(c)).toBeNull(); expect(currentContest(c)).toBeNull(); expect(currentBout(c)!.sport).toBe('coins');
  });

  it('plays the same after a reload, at every call', () => {
    for (const id of COMPETITION_IDS) for (const seed of seeds(4)) {
      let c = skipToMine(open(id, seed));
      for (let i = seed; !isOver(c); i++) {
        const call = (COMPETITION_NUMBERS[id].shape === 'contest' ? ['high', 'low'] : ['heads', 'tails'])[i % 2]!, a = playCall(c, call), b = playCall(inSave(c), call);
        expect(b).toEqual(a);
        if (a.competition.bouts.length === c.bouts.length) expect(currentBout(a.competition)).toEqual(a.bout);
        c = inSave(skipToMine(a.competition));
      }
      expect(() => playCall(c, 'heads')).toThrow(); expect(rideNext(c)).toEqual(c);
    }
  });

  it('can be left half way, and keeps the choices a knight made alone', () => {
    for (const id of FIELDS) {
      const one = rideNext(open(id)), done = rideOut(one);
      expect(one.calls).toHaveLength(1); expect(done.calls).toHaveLength(TURNS); expect(done.calls[0]).toBe(one.calls[0]);
      expect(settle(inSave(done))).toEqual(settle(rideNext(rideNext(one))));
    }
  });

  it('picks the field, the entry rules and the order of the bridge by its own rating', () => {
    const archer = { ...flat('a', 20), stats: { ...flat('a', 20).stats, archery: 90 } };
    expect(suitability(COMPETITION_NUMBERS.novices, archer)).toBe(90); expect(rating(archer)).toBe(20);
    expect(barred(COMPETITION_NUMBERS.novices, archer)).toMatch(/too good/);
    for (const seed of seeds(8)) {
      const [, ...comers] = open('bridge', seed).entrants.map((e) => e.stats.archery);
      expect(comers).toEqual([...comers].sort((a, b) => a - b));
    }
  });

  it('can have several of your knights in the one bout, each learning and hurt on their own', () => {
    for (const seed of seeds(8)) {
      const c = rideOut(open('pies', seed, team('pies', 2))), r = settle(c);
      expect(c.entrants.slice(0, 2).map((e) => e.id)).toEqual(['k0', 'k1']); expect(r.finishes).toHaveLength(2);
      expect(Object.keys(r.xp).sort()).toEqual(['k0', 'k1']); expect(r.hurts).toEqual([{ knightId: 'k1', weeks: 1 }]);
    }
  });

  it('can be weighed up before you enter', () => {
    for (const id of [...PAIRS, ...FIELDS]) { const c = open(id, 3, team(id)), o = outlook(c, 20); expect(o.win).toBeGreaterThanOrEqual(0); expect(o.win).toBeLessThanOrEqual(1); expect(o.hurt).toBe(hurts(c.mine, COMPETITION_NUMBERS[id].shape).length); }
  });
});
