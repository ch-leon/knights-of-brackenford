// What bends a joust's rules: the hook in src/match/joust/effects.ts, the contest traits that use it, and
// a competition carrying what has been spent from one joust to the next.
import { describe, expect, it } from 'vitest';
import {
  allowedCalls, CALLS, counterTo, habitsOf, leanings, ridePass, SIDES, simulateJoust, startJoust, tellOf,
  type Call, type CallPlan, type Condition, type Effect, type Jouster, type JoustMatch, type Rule, type When,
} from '../../src/match/joust';
import { JOUST_TRAITS, joustEffects, SPRING_WEEKS, trait, TRAITS } from '../../src/knights/people';
import { asJouster } from '../../src/knights/tourney/sports';
import { enter, makeCall, nextJoust, rideNext, rideOut, rivalHouses, type Competition, type Entrant } from '../../src/knights/tourney';
import { flat, RICH } from './tourneyBots';

const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const rider = (id: string, level: number, effects: readonly Effect[] = [], start?: Partial<Condition>): Jouster =>
  ({ id, name: id, house: 'dragon', stats: { strength: level, speed: level, defense: level, melee: level, nerve: level }, effects, ...(start ? { start } : {}) });
const effect = (rules: Rule[], when?: When, uses?: number): Effect => ({ id: 'e', name: 'Test', line: '{name} v {rival}', rules, ...(when ? { when } : {}), ...(uses ? { uses } : {}) });
const ride = (seed: number, left: readonly Effect[], right: readonly Effect[] = [], plan?: CallPlan): JoustMatch =>
  simulateJoust({ seed, left: rider('Ann', 50, left), right: rider('Bo', 50, right) }, plan ? { left: plan } : {});
const mine = (m: JoustMatch, side: 'left' | 'right' = 'left') => m.passes.flatMap((p) => p.fired.filter((f) => f.side === side));

describe('an effect', () => {
  const saved = effect([{ kind: 'turn', lance: 'rival', from: 'unhorse', to: 'shatter' }], undefined, 1);

  it('changes nothing for riders who have none, down to the last pass', () => {
    for (const seed of seeds(60)) {
      const { effects: _none, ...plain } = rider('Ann', 50), m = simulateJoust({ seed, left: plain, right: rider('Bo', 50) });
      expect(ride(seed, []).passes).toEqual(m.passes);
      expect(m.passes.every((p) => p.fired.length === 0)).toBe(true);
      expect(m.condition.left).not.toHaveProperty('used');
    }
  });

  it('leaves the dice alone', () => {
    for (const seed of seeds(60)) {
      const a = ride(seed, []), b = ride(seed, joustEffects(['iron-seat', 'hothead', 'lucky-socks']));
      for (let i = 0; i < Math.min(a.passes.length, b.passes.length); i++) for (const side of SIDES) expect(b.passes[i]!.strikes[side].roll).toBe(a.passes[i]!.strikes[side].roll);
    }
  });

  it('is spent when it matters, once, and names itself with both riders', () => {
    const falls = seeds(500).filter((s) => ride(s, []).passes[0]!.fallen === 'left');
    expect(falls.length).toBeGreaterThan(20);
    for (const seed of falls) {
      const m = ride(seed, [saved]), first = m.passes[0]!;
      expect(first.fallen).toBeNull();
      expect(first.fired).toEqual([{ side: 'left', id: 'e', name: 'Test', text: 'Ann v Bo' }]);
      expect(mine(m)).toHaveLength(1);
      expect(m.condition.left.used).toEqual(['e']);
      // Spent already, it saves nobody.
      expect(simulateJoust({ seed, left: rider('Ann', 50, [saved], { used: ['e'] }), right: rider('Bo', 50) }).passes[0]!.fallen).toBe('left');
    }
  });

  it('spends only one of two that would do the same job', () => {
    const seed = seeds(500).find((s) => ride(s, []).passes[0]!.fallen === 'left')!, m = ride(seed, [saved, { ...saved, id: 'spare' }]);
    expect(m.passes[0]!.fired.map((f) => f.id)).toEqual(['e']);
  });

  it('never has both riders fall, or claims a hit that a double fall took back', () => {
    const wild = [effect([{ kind: 'turn', lance: 'own', from: 'shatter', to: 'unhorse' }, { kind: 'turn', lance: 'rival', from: 'crack', to: 'unhorse' }])];
    let doubles = 0;
    for (const seed of seeds(500)) for (const p of ride(seed, wild, wild).passes) {
      expect(SIDES.filter((s) => p.strikes[s].outcome === 'unhorse').length).toBeLessThanOrEqual(1);
      if (p.fallen && p.strikes[p.fallen].outcome === 'shatter' && p.fired.length === 1) doubles++;
    }
    expect(doubles).toBeGreaterThan(0);
  });

  it('is only on when it says', () => {
    const on = (when: When): JoustMatch[] => seeds(300).map((s) => ride(s, [effect([{ kind: 'turn', lance: 'own', from: 'glance', to: 'shatter' }], when)]));
    const passes = (when: When): { m: JoustMatch; i: number }[] => on(when).flatMap((m) => m.passes.flatMap((p, i) => (p.fired.length ? [{ m, i }] : [])));
    const before = ({ m, i }: { m: JoustMatch; i: number }): number => (i ? m.passes[i - 1]!.score.left - m.passes[i - 1]!.score.right : 0);
    const first = passes({ pass: 'first' }), late = passes({ pass: 'late' }), behind = passes({ score: 'behind' }), ahead = passes({ score: 'ahead' }), spur = passes({ calls: ['spur'] });
    for (const some of [first, late, behind, ahead, spur]) expect(some.length).toBeGreaterThan(10);
    expect(first.every((x) => x.i === 0)).toBe(true);
    expect(late.every((x) => x.i >= 2)).toBe(true);
    expect(behind.every((x) => before(x) < 0)).toBe(true);
    expect(ahead.every((x) => before(x) > 0)).toBe(true);
    expect(spur.every(({ m, i }) => m.passes[i]!.calls.left === 'spur')).toBe(true);
    expect(passes({ rival: 'better' })).toHaveLength(0);
    expect(passes({ rival: 'weaker' })).toHaveLength(0);
  });

  it('can bar a call: nobody makes it, nobody leans to it, and being told to is answered back', () => {
    const cross = [effect([{ kind: 'bar', call: 'brace' }])], start = startJoust({ seed: 5, left: rider('Ann', 50, cross), right: rider('Bo', 50, cross) });
    expect(allowedCalls(start, 'left')).toEqual(['high', 'spur']);
    expect(leanings(start, 'right').brace).toBe(0);
    expect(Object.values(leanings(start, 'right')).reduce((a, b) => a + b)).toBeCloseTo(1);
    for (const seed of seeds(200)) for (const p of ride(seed, cross, cross, () => 'brace').passes) {
      expect(p.calls.left).not.toBe('brace'); expect(p.calls.right).not.toBe('brace');
      expect(p.fired.map((f) => f.side)).toEqual(['left']);
    }
    const stuck = CALLS.map((call): Rule => ({ kind: 'bar', call }));
    expect(allowedCalls(startJoust({ seed: 5, left: rider('Ann', 50, [effect(stuck)]), right: rider('Bo', 50) }), 'left')).toEqual([...CALLS]);
  });

  it('can change what a hit scores, what the call is worth, and how a horse tires', () => {
    const crack = seeds(400).flatMap((s) => ride(s, [effect([{ kind: 'worth', outcome: 'crack', points: 4 }])]).passes).filter((p) => p.strikes.left.outcome === 'crack');
    expect(crack.length).toBeGreaterThan(20);
    for (const p of crack) { expect(p.strikes.left.points).toBe(4); expect(p.fired).toHaveLength(1); }

    const lose = (rules: Rule[]): JoustMatch => ridePass(startJoust({ seed: 3, left: rider('Ann', 50, [effect(rules)]), right: rider('Bo', 50) }), { left: 'high', right: 'spur' });
    const odds = (m: JoustMatch): number => m.passes[0]!.strikes.left.odds.miss;
    expect(odds(lose([{ kind: 'edge', lost: 0 }]))).toBeLessThan(odds(lose([])));
    expect(odds(lose([{ kind: 'edge', won: 0 }]))).toBeCloseTo(odds(lose([])));

    const spurred = (times: number): number => ridePass(startJoust({ seed: 3, left: rider('Ann', 50, [effect([{ kind: 'tire', times }])]), right: rider('Bo', 50) }), { left: 'spur' }).condition.left.spurs;
    expect([spurred(0), spurred(1), spurred(2)]).toEqual([0, 1, 2]);
  });

  it('can narrow a gap, but only one that is against them', () => {
    const near = [effect([{ kind: 'gap', share: 0.5 }])];
    const odds = (left: Jouster, right: Jouster) => { const s = ridePass(startJoust({ seed: 1, left, right }), { left: 'high', right: 'high' }).passes[0]!.strikes; return [s.left.odds, s.right.odds]; };
    expect(odds(rider('Ann', 40, near), rider('Bo', 60))).toEqual(odds(rider('Ann', 40), rider('Bo', 50)));
    expect(odds(rider('Ann', 60, near), rider('Bo', 40))).toEqual(odds(rider('Ann', 60), rider('Bo', 40)));
  });

  it('can give a rider away', () => {
    const open = [effect([{ kind: 'tell', honest: 1 }])];
    for (const seed of seeds(200)) {
      const m = startJoust({ seed, left: rider('Ann', 50), right: rider('Bo', 90, open) });
      expect(tellOf(m, 'right')!.suggests).toBe(ridePass(m, { left: 'high' }).passes[0]!.calls.right);
    }
  });

  it('starts a rider in the state they arrive in, without changing what they are known for', () => {
    const worn = rider('Ann', 50, [], { cracks: 2 }), m = startJoust({ seed: 1, left: worn, right: rider('Bo', 50) });
    expect(m.condition.left).toEqual({ cracks: 2, spurs: 0 });
    expect(ridePass(m, { left: 'high', right: 'high' }).passes[0]!.strikes.right.odds.unhorse).toBeGreaterThan(ridePass(startJoust({ seed: 1, left: rider('Ann', 50), right: rider('Bo', 50) }), { left: 'high', right: 'high' }).passes[0]!.strikes.right.odds.unhorse);
    expect(habitsOf(worn)).toEqual(habitsOf(rider('Ann', 50)));
  });

  it('survives a save, and replays the same', () => {
    const traits = joustEffects(['iron-seat', 'hothead'], 1), start = startJoust({ seed: 8, left: rider('Ann', 45, traits), right: rider('Bo', 55, joustEffects(['lucky-socks'])) });
    let live = start, back = JSON.parse(JSON.stringify(start)) as JoustMatch;
    while (!live.verdict) { live = ridePass(live, { left: 'brace' }); back = JSON.parse(JSON.stringify(ridePass(back, { left: 'brace' }))) as JoustMatch; }
    expect(back).toEqual(JSON.parse(JSON.stringify(live)));
  });
});

describe('the contest traits', () => {
  const N = 2500, plain = new Map<string, boolean>();
  /** Wins in a hundred, more or less, than the same rider without the trait, on the same dice. */
  const worth = (id: string, me = 50, them = 50, read = false): { change: number; seen: number } => {
    let change = 0, seen = 0;
    const plan: { left?: CallPlan } = read ? { left: (m) => counterTo(tellOf(m, 'right')!.suggests) } : {};
    for (const s of seeds(N)) {
      const run = (effects: readonly Effect[]): JoustMatch => simulateJoust({ seed: s * 7919, left: rider('Ann', me, effects), right: rider('Bo', them) }, plan), m = run(joustEffects([id], 1));
      const key = `${me} ${them} ${read} ${s}`;
      if (!plain.has(key)) plain.set(key, run([]).verdict!.winner === 'left');
      change += Number(m.verdict!.winner === 'left') - Number(plain.get(key)); seen += mine(m).length ? 1 : 0;
    }
    return { change: (100 * change) / N, seen: (100 * seen) / N };
  };

  it('are real traits, with a line in the caller\'s voice for every row', () => {
    for (const id of JOUST_TRAITS) {
      const rows = joustEffects([id], 1);
      expect(rows.length, id).toBeGreaterThan(0);
      expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
      for (const r of rows) { expect(r.name).toBe(trait(id).name); expect(r.line).toMatch(/\{name\}.*\.$/); expect(r.line).not.toMatch(/\b(he|she|him|his|her|hers)\b/i); }
    }
    expect(joustEffects(TRAITS.map((t) => t.id).filter((id) => !JOUST_TRAITS.includes(id)), 1)).toEqual([]);
  });

  it('each show up often enough to notice, and help or hurt as their card says', () => {
    for (const id of JOUST_TRAITS) {
      const { kind } = trait(id), even = worth(id), up = worth(id, 40, 55), down = worth(id, 55, 40);
      expect(Math.max(even.seen, up.seen, down.seen), `${id} is seen`).toBeGreaterThan(12);
      const best = Math.max(even.change, up.change, down.change), worst = Math.min(even.change, up.change, down.change);
      if (kind === 'good') expect(best, id).toBeGreaterThan(1.5);
      if (kind === 'bad') expect(worst, id).toBeLessThan(-1.5);
      // Big enough to feel, and never the whole story.
      expect(best, id).toBeLessThan(14); expect(worst, id).toBeGreaterThan(-14);
    }
  });

  it('keep reading the rival worth more than any of them', () => {
    const read = (id: string): number => worth(id, 50, 50, true).change;
    for (const id of ['lone-wolf', 'iron-seat', 'lucky-socks']) expect(read(id), id).toBeLessThan(10);
  });

  it('give hay fever to spring alone', () => {
    expect(joustEffects(['hay-fever'], SPRING_WEEKS)).toHaveLength(1);
    expect(joustEffects(['hay-fever'], SPRING_WEEKS + 1)).toEqual([]);
    expect(joustEffects(['hay-fever'])).toEqual([]);
  });

  it('make Hothead refuse the shield only when behind', () => {
    for (const seed of seeds(200)) {
      let m = startJoust({ seed, left: rider('Ann', 50, joustEffects(['hothead'])), right: rider('Bo', 50) });
      while (!m.verdict) {
        const behind = m.score.left < m.score.right, was = m.passes.length;
        expect(allowedCalls(m, 'left').includes('brace')).toBe(!behind);
        m = ridePass(m, { left: 'brace' });
        expect(m.passes[was]!.calls.left === 'brace').toBe(!behind);
      }
    }
  });
});

describe('a day at a competition', () => {
  const knight = (id: string, traits: readonly string[]): Entrant => ({ ...flat(id, 45), traits });
  const open = (seed: number, traits: readonly string[], week = 1): Competition => {
    const entry = enter({ id: `d${seed}`, competition: 'cheese', season: 1, week, seed }, RICH, [knight('k0', traits)], rivalHouses(seed, 1, RICH.house));
    if (!entry.ok) throw new Error(entry.message);
    return entry.competition;
  };

  it('gives everyone their traits, rivals too', () => {
    const { entrants } = open(1, ['iron-seat']);
    expect(entrants.every((e) => (e.traits?.length ?? 0) > 0)).toBe(true);
    expect(asJouster(knight('a', ['iron-seat'])).effects!.map((e) => e.id)).toEqual(['iron-seat']);
    expect(asJouster(knight('a', ['takes-notes']))).not.toHaveProperty('effects');
    expect(asJouster(flat('a', 45))).not.toHaveProperty('effects');
  });

  it('saves Iron Seat from one fall a day, not one a joust', () => {
    let spent = 0, fellAfter = 0;
    for (const seed of seeds(150)) {
      const c = rideOut(open(seed, ['iron-seat'])), rode = c.bouts.filter((b) => [b.left, b.right].includes('k0')), from = rode.findIndex((b) => b.used?.['k0']);
      if (from < 0) { expect(rode.some((b) => b.fallen === 'k0')).toBe(false); continue; }
      spent++;
      for (const b of rode.slice(from)) expect(b.used!['k0']).toEqual(['iron-seat']);
      expect(rode.slice(0, from).some((b) => b.fallen === 'k0')).toBe(false);
      if (rode.slice(from).some((b) => b.fallen === 'k0')) fellAfter++;
    }
    expect(spent).toBeGreaterThan(20); expect(fellAfter).toBeGreaterThan(3);
  });

  it('plays the same after a reload at every call', () => {
    for (const seed of seeds(12)) {
      const ridden = (reload: boolean): Competition => {
        let c = open(seed, ['iron-seat', 'hothead']);
        for (let next = nextJoust(c), i = 0; next; next = nextJoust(c), i++) {
          c = next.yours ? makeCall(c, (['brace', 'high', 'spur'] as Call[])[i % 3]!).competition : rideNext(c);
          if (reload) c = JSON.parse(JSON.stringify(c)) as Competition;
        }
        return c;
      };
      expect(ridden(true)).toEqual(ridden(false));
    }
  });
});
