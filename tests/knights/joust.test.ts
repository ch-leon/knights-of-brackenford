// The mounted joust (src/match/joust) and the film #joustlab makes of it.
import { describe, expect, it, vi } from 'vitest';
import {
  attack, BEATS, callEdge, CALLS, counterTo, habitsOf, honesty, jouster, JOUST_TUNING, leanings, other, OUTCOMES, passInfo, ridePass, simulateJoust, SIDES, SIGNS, startJoust, tellOf,
  type Call, type CallPlan, type Jouster, type JoustMatch, type JoustSetup, type Outcome, type Side,
} from '../../src/match/joust';
import { bareheaded, FALL_FRAMES, fallFrame, HELMET_SIZE, helmetFrame, helmetTurn, KNIGHTS, KNIGHT_IDS, knightFrame, spriteKey } from '../../src/art/knights';
import { joustLabRequested } from '../../src/labs/knights/route';
import { cameraAt, clipFrame, filmTime, motionTime, riderAt, scriptFor, shakeAt, START } from '../../src/knights/joust/script';
import { boutFromHash, hashFor, matchFor, seat, traitWords } from '../../src/labs/knights/joust/state';

const setup = (seed: number): JoustSetup => ({ seed, left: jouster('torra'), right: jouster('bram') });
const even = (seed: number): JoustSetup => ({ seed, left: jouster('hesper'), right: { ...jouster('hesper'), id: 'twin', name: 'Twin' } });
const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const always = (call: Call) => (): Call => call;

/** Every pass of a few hundred matches, enough to see each outcome many times. */
const sample = seeds(400).map((s) => simulateJoust(setup(s)));
const find = (test: (m: JoustMatch) => boolean): JoustMatch => {
  const m = sample.find(test);
  if (!m) throw new Error('No such match in the sample');
  return m;
};

describe('a seeded joust', () => {
  it('plays out identically for the same seed and calls', () => {
    const plan: Call[] = ['high', 'brace', 'spur', 'high', 'brace', 'spur', 'high', 'brace'];
    for (const seed of seeds(40)) expect(simulateJoust(setup(seed), { left: plan })).toEqual(simulateJoust(setup(seed), { left: plan }));
    expect(new Set(sample.slice(0, 40).map((m) => JSON.stringify(m.passes))).size).toBeGreaterThan(30);
  });

  it('never touches Math.random', () => {
    const spy = vi.spyOn(Math, 'random');
    simulateJoust(setup(9));
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('gives the same match a pass at a time as all at once, and leaves earlier states alone', () => {
    const whole = simulateJoust(setup(21), { left: always('brace') });
    let live = startJoust(setup(21));
    const opening = JSON.stringify(live);
    const first = live;
    while (!live.verdict) live = ridePass(live, { left: 'brace' });
    expect(live).toEqual(whole);
    expect(JSON.stringify(first)).toBe(opening);
  });

  it('throws the same dice whatever is called, in every pass', () => {
    for (const seed of seeds(30)) {
      const a = simulateJoust(setup(seed), { left: always('high') }), b = simulateJoust(setup(seed), { left: always('brace') });
      for (let i = 0; i < Math.min(a.passes.length, b.passes.length); i++) {
        for (const side of SIDES) expect(a.passes[i]!.strikes[side].roll).toBe(b.passes[i]!.strikes[side].roll);
      }
    }
  });

  it('refuses a bad call, a bad seed, and a pass after the verdict', () => {
    expect(() => ridePass(startJoust(setup(1)), { left: 'duck' as Call })).toThrow();
    expect(() => startJoust(setup(1.5))).toThrow();
    expect(() => ridePass(simulateJoust(setup(1)))).toThrow();
  });
});

describe('scoring and the verdict', () => {
  it('adds up each pass and runs to three unless someone falls', () => {
    for (const m of sample) {
      let left = 0, right = 0;
      m.passes.forEach((p, i) => {
        left += p.strikes.left.points; right += p.strikes.right.points;
        expect(p.number).toBe(i + 1);
        expect(p.score).toEqual({ left, right });
        for (const side of SIDES) expect(p.strikes[side].points).toBe(JOUST_TUNING.points[p.strikes[side].outcome]);
      });
      expect(m.score).toEqual({ left, right });
      expect(m.verdict).not.toBeNull();
      if (m.verdict!.by !== 'unhorsing') expect(m.passes.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('gives a match decided on points to the higher score after exactly three passes', () => {
    const onPoints = sample.filter((m) => m.verdict!.by === 'points');
    expect(onPoints.length).toBeGreaterThan(100);
    for (const m of onPoints) {
      expect(m.passes).toHaveLength(3);
      expect(m.score[m.verdict!.winner]).toBeGreaterThan(m.score[other(m.verdict!.winner)]);
    }
  });

  it('ends at once when a rider falls, whatever the score', () => {
    const falls = sample.filter((m) => m.passes.some((p) => p.fallen));
    expect(falls.length).toBeGreaterThan(40);
    for (const m of falls) {
      const p = m.passes[m.passes.length - 1]!, up = other(p.fallen!);
      expect(m.passes.filter((q) => q.fallen)).toHaveLength(1);
      expect(m.verdict).toMatchObject({ winner: up, by: 'unhorsing' });
      expect(p.outcome).toBe('unhorse');
      expect(p.strikes[up].outcome).toBe('unhorse');
      expect(p.strikes[p.fallen!].outcome).not.toBe('unhorse');
    }
    expect(falls.some((m) => m.passes.length < 3)).toBe(true);
  });

  it('goes to sudden death when level after three, and stops at the first pass that splits them', () => {
    const extra = seeds(1500).map((s) => simulateJoust(even(s))).filter((m) => m.passes.length > 3);
    expect(extra.length).toBeGreaterThan(50);
    for (const m of extra) {
      expect(m.passes[2]!.score.left).toBe(m.passes[2]!.score.right);
      for (const p of m.passes) expect(p.suddenDeath).toBe(p.number > 3);
      for (const p of m.passes.slice(3, -1)) expect(p.edge).toBeNull();
      expect(m.passes.length).toBeLessThanOrEqual(3 + JOUST_TUNING.suddenDeathCap);
      const last = m.passes[m.passes.length - 1]!;
      if (m.verdict!.by !== 'judges') expect(last.edge).toBe(m.verdict!.winner);
    }
    const level = extra[0]!, afterThree = level.passes.slice(0, 3).reduce((m, p) => ridePass(m, p.calls), startJoust(even(level.seed)));
    expect(afterThree.verdict).toBeNull();
    expect(passInfo(afterThree)).toEqual({ number: 4, suddenDeath: true, label: 'Sudden death' });
  });
});

describe('the live call', () => {
  const N = 1500;
  const winRate = (left: Call, right: Call): number => seeds(N).filter((s) => simulateJoust(even(s), { left: always(left), right: always(right) }).verdict!.winner === 'left').length / N;
  const count = (left: Call, right: Call, test: (m: JoustMatch) => boolean): number => seeds(N).filter((s) => test(ridePass(startJoust(even(s)), { left, right }))).length;

  it('makes a ring: each call beats one and loses to another', () => {
    for (const c of CALLS) {
      expect(callEdge(c, c)).toBe(0);
      expect(callEdge(c, BEATS[c])).toBe(1);
      expect(callEdge(BEATS[c], c)).toBe(-1);
      expect(winRate(c, BEATS[c]), `${c} v ${BEATS[c]}`).toBeGreaterThan(0.58);
      expect(winRate(c, BEATS[c]), `${c} v ${BEATS[c]}`).toBeLessThan(0.85);
    }
  });

  it('has no call that is simply best', () => {
    for (const c of CALLS) {
      const mean = CALLS.reduce((sum, d) => sum + winRate(c, d), 0) / 3;
      expect(mean, c).toBeGreaterThan(0.4);
      expect(mean, c).toBeLessThan(0.6);
    }
  });

  it('trades what it says it trades', () => {
    const rider = (call: Call) => ({ who: jouster('hesper'), call, condition: { cracks: 0, spurs: 0 } });
    const odds = (mine: Call, theirs: Call) => attack(rider(mine), rider(theirs), false).odds;
    // Against the same call, so the ring doesn't come into it.
    expect(odds('high', 'high').miss).toBeGreaterThan(odds('spur', 'spur').miss);
    expect(count('high', 'high', (m) => m.passes[0]!.fallen !== null)).toBeGreaterThan(count('brace', 'brace', (m) => m.passes[0]!.fallen !== null) * 3);
    expect(attack(rider('spur'), rider('spur'), false).heft).toBeGreaterThan(attack(rider('brace'), rider('brace'), false).heft);
    // A set shield is harder to knock off the horse than an open seat.
    expect(odds('spur', 'brace').unhorse).toBeLessThan(odds('spur', 'spur').unhorse / 2);
  });

  it('changes what happens on the same dice', () => {
    const changed = seeds(300).filter((s) => new Set(CALLS.map((left) => ridePass(startJoust(setup(s)), { left, right: 'brace' }).passes[0]!.strikes.left.outcome)).size > 1);
    expect(changed.length).toBeGreaterThan(75);
  });

  it('wears riders down: a tired horse gives less and a cracked shield guards less', () => {
    const me = { who: jouster('torra'), call: 'spur' as const, condition: { cracks: 0, spurs: 0 } }, them = { who: jouster('bram'), call: 'spur' as const, condition: { cracks: 0, spurs: 0 } };
    const fresh = attack(me, them, false).heft;
    expect(attack({ ...me, condition: { cracks: 0, spurs: 2 } }, them, false).heft).toBeLessThan(fresh);
    expect(attack(me, { ...them, condition: { cracks: 1, spurs: 0 } }, false).heft).toBeGreaterThan(fresh);
    const cracked = find((m) => m.passes.length > 1 && m.passes[0]!.strikes.left.outcome === 'crack');
    expect(ridePass(startJoust(setup(cracked.seed)), cracked.passes[0]!.calls).condition.right.cracks).toBe(1);
  });

  it('lets the rival choose from leanings that add up and follow the last call', () => {
    const start = startJoust(even(3)), sum = Object.values(leanings(start, 'right')).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1);
    // After seeing a set shield, aiming over it looks better.
    const seen = seeds(50).map((s) => ridePass(startJoust(even(s)), { left: 'brace', right: 'brace' })).find((m) => !m.verdict)!;
    expect(leanings(seen, 'right').high).toBeGreaterThan(leanings(start, 'right').high);
    expect(new Set(sample.map((m) => m.passes[0]!.calls.right)).size).toBe(3);
  });
});

/** Ride on from `m`, asking about every state before a pass. */
const beforeEachPass = (n: number, right: Parameters<typeof jouster>[0] = 'bram'): JoustMatch[] => seeds(n).flatMap((seed) => {
  const states: JoustMatch[] = [];
  for (let m = startJoust({ seed, left: jouster('torra'), right: jouster(right) }); !m.verdict; m = ridePass(m, { left: CALLS[(seed + m.passes.length) % 3]! })) states.push(m);
  return states;
});
/** What the rival does next, left to themselves. */
const next = (m: JoustMatch): Call => ridePass(m, { left: 'high' }).passes[m.passes.length]!.calls.right;

describe('the tell', () => {
  it('is the same on a reload, and so is the pass that follows', () => {
    for (const m of beforeEachPass(60)) {
      const again = m.passes.reduce((n, p) => ridePass(n, { left: p.calls.left }), startJoust({ seed: m.seed, left: m.riders.left, right: m.riders.right }));
      expect(tellOf(again, 'right')).toEqual(tellOf(m, 'right'));
      expect(tellOf(JSON.parse(JSON.stringify(m)) as JoustMatch, 'right')).toEqual(tellOf(m, 'right'));
      expect(ridePass(again, { left: 'brace' })).toEqual(ridePass(m, { left: 'brace' }));
    }
  });

  it('never lets the rival see the call being made now', () => {
    for (const m of beforeEachPass(60)) expect(new Set(CALLS.map((left) => ridePass(m, { left }).passes[m.passes.length]!.calls.right)).size).toBe(1);
  });

  it('says only what can be seen, and nothing about whether it is true', () => {
    for (const m of beforeEachPass(60)) {
      const t = tellOf(m, 'right')!;
      expect(Object.keys(t).sort()).toEqual(['line', 'sign', 'suggests']);
      expect(t.sign).toBe(SIGNS[t.suggests]);
      expect(t.line).toContain('Bram');
    }
    expect(tellOf(sample[0]!, 'right')).toBeNull();
    expect(new Set(CALLS.map((c) => SIGNS[c])).size).toBe(3);
  });

  it('is usually right, less so from a cool head, and a bluff is always bait', () => {
    for (const id of ['bram', 'aldous', 'osric'] as const) {
      const states = beforeEachPass(500, id), wrong = states.filter((m) => tellOf(m, 'right')!.suggests !== next(m));
      expect(1 - wrong.length / states.length, id).toBeCloseTo(honesty(jouster(id)), 1);
      expect(wrong.length, id).toBeGreaterThan(0);
      for (const m of wrong) expect(BEATS[next(m)]).toBe(counterTo(tellOf(m, 'right')!.suggests));
    }
    expect(honesty(jouster('bram'))).toBeGreaterThan(honesty(jouster('osric')));
  });

  it('gives riders habits that suit them, whatever their level', () => {
    expect(habitsOf(jouster('bram'))).toEqual({ favourite: 'high', face: 'open' });
    expect(habitsOf(jouster('osric'))).toEqual({ favourite: 'brace', face: 'poker' });
    expect(habitsOf(jouster('pip')).favourite).toBe('spur');
    const osric = jouster('osric'), better = { ...osric, stats: { ...osric.stats, strength: 65, speed: 70, defense: 80, melee: 60 } };
    expect(habitsOf(better).favourite).toBe('brace');
  });
});

describe('what the calls are worth', () => {
  /** Every knight against their own double, so only the calls can tell them apart. */
  const twins = KNIGHT_IDS.map((id) => jouster(id));
  const wins = (left: CallPlan | undefined, riders: readonly Jouster[] = twins, n = 900): number => {
    let won = 0;
    riders.forEach((r, i) => { for (const s of seeds(n)) if (simulateJoust({ seed: s * 7919 + i * 1000003, left: r, right: r }, left ? { left } : {}).verdict!.winner === 'left') won++; });
    return won / (riders.length * n);
  };
  const read: CallPlan = (m) => counterTo(tellOf(m, 'right')!.suggests);
  /** Someone who also knows the rival: a tell that doesn't suit a rider who bluffs a lot is not believed. */
  const know: CallPlan = (m) => {
    const { favourite, face } = habitsOf(m.riders.right), { suggests } = tellOf(m, 'right')!;
    return counterTo(face === 'poker' && suggests === counterTo(favourite) ? favourite : suggests);
  };

  it('pays someone who reads tells about 60%, and someone who calls at random about 50%', () => {
    const reader = wins(read), random = wins((m) => CALLS[(Math.imul(m.seed + m.passes.length * 7, 0x9e3779b1) >>> 8) % 3]);
    expect(reader).toBeGreaterThan(0.58); expect(reader).toBeLessThan(0.63);
    expect(random).toBeGreaterThan(0.48); expect(random).toBeLessThan(0.52);
  });

  it('pays no one for making the same call every time', () => {
    for (const c of CALLS) expect(wins(always(c)), c).toBeLessThan(0.52);
  });

  it('answers each tell best with the call that beats it', () => {
    for (const told of CALLS) {
      const [best, ...rest] = [counterTo(told), ...CALLS.filter((c) => c !== counterTo(told))].map((answer) => wins((m) => { const t = tellOf(m, 'right')!.suggests; return t === told ? answer : counterTo(t); }, twins, 500));
      for (const r of rest) expect(best, told).toBeGreaterThan(r - 0.01);
    }
  });

  it('pays for knowing a rival who bluffs', () => {
    const osric = [jouster('osric')];
    expect(wins(know, osric, 3000)).toBeGreaterThan(wins(read, osric, 3000) + 0.025);
  });

  it('leaves a better knight worth what the plan says', () => {
    const flat = (v: number): Jouster => ({ id: `r${v}`, name: 'Rider', house: 'dragon', stats: { strength: v, speed: v, defense: v, melee: v, nerve: v } });
    for (const [gap, worth] of [[10, 0.63], [20, 0.75], [30, 0.84]] as const) {
      const won = seeds(4000).filter((seed) => simulateJoust({ seed, left: flat(50 + gap / 2), right: flat(50 - gap / 2) }).verdict!.winner === 'left').length / 4000;
      expect(Math.abs(won - worth), `${gap} better won ${won}`).toBeLessThan(0.025);
    }
  });
});

describe('the five outcomes', () => {
  it.each([...OUTCOMES])('%s can happen, and is well formed when it does', (outcome: Outcome) => {
    const passes = sample.flatMap((m) => m.passes).filter((p) => p.outcome === outcome);
    expect(passes.length).toBeGreaterThan(5);
    for (const p of passes) {
      expect(p.headline.length).toBeGreaterThan(10);
      expect(p.reasons.length).toBeGreaterThan(0);
      expect(p.reasons.length).toBeLessThanOrEqual(3);
      expect(p.reasons[0]!.kind).toBe('call');
      for (const r of p.reasons) expect(r.text).toMatch(/\.$/);
      expect(p.fallen !== null).toBe(outcome === 'unhorse');
      const best = Math.max(...SIDES.map((s) => OUTCOMES.indexOf(p.strikes[s].outcome)));
      expect(OUTCOMES[best]).toBe(outcome);
      for (const side of SIDES) {
        expect(p.strikes[side].call).toBe(p.calls[side]);
        expect(Object.values(p.strikes[side].odds).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
        for (const v of Object.values(p.strikes[side].odds)) expect(v).toBeGreaterThan(0);
      }
    }
  });

  it('credits the call to the rider whose call won', () => {
    for (const p of sample.flatMap((m) => m.passes)) {
      const edge = callEdge(p.calls.left, p.calls.right), side: Side | null = edge > 0 ? 'left' : edge < 0 ? 'right' : null;
      expect(p.reasons[0]!.favours).toBe(side);
    }
  });
});

describe('the film of a pass', () => {
  it('brings both riders from their own ends to a meeting, without a jump', () => {
    for (const m of [find((x) => x.passes.length === 1), find((x) => x.verdict!.by === 'points')]) {
      const s = scriptFor(m, false);
      expect(riderAt(s, 'left', 0).x).toBeCloseTo(-START);
      expect(riderAt(s, 'right', 0).x).toBeCloseTo(START);
      let was = { left: riderAt(s, 'left', 0).x, right: riderAt(s, 'right', 0).x, cam: cameraAt(s, 0).x };
      for (let t = 16; t < s.length + 2000; t += 16) {
        const now = { left: riderAt(s, 'left', t).x, right: riderAt(s, 'right', t).x, cam: cameraAt(s, t).x };
        expect(now.left - was.left).toBeGreaterThanOrEqual(-1e-6);
        expect(now.right - was.right).toBeLessThanOrEqual(1e-6);
        for (const k of ['left', 'right', 'cam'] as const) expect(Math.abs(now[k] - was[k]), `${k} at ${t}`).toBeLessThan(24);
        was = now;
      }
      const gap = riderAt(s, 'right', s.contact - 1).x - riderAt(s, 'left', s.contact - 1).x;
      expect(gap).toBeGreaterThan(50); expect(gap).toBeLessThan(75);
    }
  });

  it('drops only the fallen rider, and has the winner cheer', () => {
    const m = find((x) => x.passes.some((p) => p.fallen === 'right')), s = scriptFor(m, false);
    expect(riderAt(s, 'right', s.contact - 1).fall).toBeNull();
    expect(riderAt(s, 'right', s.contact + s.stop + 200).fall!.landed).toBe(false);
    expect(riderAt(s, 'right', s.length).fall!.landed).toBe(true);
    expect(riderAt(s, 'left', s.length).fall).toBeNull();
    expect(riderAt(s, 'left', s.length).state).toBe('cheer');
  });

  it('holds and shakes on a hit, and does neither under reduced motion', () => {
    const m = find((x) => x.passes[x.passes.length - 1]!.outcome === 'unhorse'), moving = scriptFor(m, false), still = scriptFor(m, true);
    expect(moving.stop).toBeGreaterThan(0);
    expect(still.stop).toBe(0);
    const shaken = (s: typeof moving): boolean => [20, 60, 100].some((ms) => { const k = shakeAt(s, s.contact + ms); return Math.abs(k.x) + Math.abs(k.y) > 0; });
    expect(shaken(moving)).toBe(true);
    expect(shaken(still)).toBe(false);
    expect(cameraAt(still, 0)).toEqual(cameraAt(still, still.length));
  });

  it('plays a fall slowly, comes back to speed without a jump, and never does either under reduced motion', () => {
    const fell = find((x) => x.passes[x.passes.length - 1]!.fallen !== null), stood = find((x) => x.verdict!.by === 'points');
    const s = scriptFor(fell, false), from = s.contact + s.stop, rate = (f: typeof s, t: number): number => (motionTime(f, t + 1) - motionTime(f, t - 1)) / 2;
    expect(rate(s, from + 400)).toBeLessThan(0.5);
    expect(rate(s, s.length)).toBeCloseTo(1);
    for (let t = 0; t < s.length; t += 10) { const step = motionTime(s, t + 10) - motionTime(s, t); expect(step).toBeGreaterThanOrEqual(0); expect(step).toBeLessThanOrEqual(10 + 1e-6); }
    for (const other of [scriptFor(stood, false), scriptFor(fell, true)]) expect(rate(other, other.contact + other.stop + 400)).toBeCloseTo(1);
    expect(s.length).toBeGreaterThan(scriptFor(fell, true).length);
    // A sound asks the other way round.
    for (const f of [s, scriptFor(stood, false), scriptFor(fell, true)]) for (let t = f.contact + f.stop + 1; t < f.length; t += 37) expect(filmTime(f, motionTime(f, t))).toBeCloseTo(t, 4);
  });

  it('keeps whoever is up and whoever is down in the picture, apart, from the hit to the cheer', () => {
    for (const side of ['left', 'right'] as const) {
      const s = scriptFor(find((x) => x.passes.some((p) => p.fallen === side)), false);
      for (let t = s.contact; t < s.length + 1000; t += 50) {
        const cam = cameraAt(s, t), down = riderAt(s, side, t).fall!, up = riderAt(s, other(side), t);
        // The narrowest picture there is: a phone held upright.
        for (const x of [down.x, down.helmet.x, up.x]) expect(Math.abs(x - cam.x), `${side} at ${t}`).toBeLessThan(cam.tall * 1.5 - 20);
      }
      const down = riderAt(s, side, s.length).fall!, up = riderAt(s, other(side), s.length);
      expect(Math.abs(down.x - up.x)).toBeGreaterThan(80);
    }
  });

  it('knocks the helmet off, which rolls to a stop and stays put', () => {
    const s = scriptFor(find((x) => x.passes.some((p) => p.fallen === 'right')), false), at = (t: number) => riderAt(s, 'right', t).fall!.helmet;
    let was = at(s.contact);
    expect(was.height).toBeGreaterThan(70);
    for (let t = s.contact + 16; t < s.length; t += 16) { const now = at(t); expect(Math.abs(now.x - was.x) + Math.abs(now.height - was.height), `at ${t}`).toBeLessThan(12); was = now; }
    expect(at(s.length + 3000)).toEqual(at(s.length));
    expect(at(s.length).height).toBeLessThan(15);
  });

  it('plays a clip through its intro once, then loops', () => {
    expect(clipFrame('lanceCharge', 0)).toBe(0);
    expect(clipFrame('lanceCharge', 220)).toBe(2);
    expect(clipFrame('lanceCharge', 220 + 8 * 65)).toBe(2);
  });
});

describe('the fall and the broken lance, drawn', () => {
  const opaque = (d: Uint8ClampedArray): number => { let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; };
  it('draws every knight in every frame of the fall', () => {
    for (const id of KNIGHT_IDS) for (let f = 0; f < FALL_FRAMES; f++) expect(opaque(fallFrame(id, 'emerald', f).data), `${id} ${f}`).toBeGreaterThan(500);
  });
  it('takes the hat off everyone who has one, and off nobody whose hat is tied on', () => {
    for (const id of KNIGHT_IDS) {
      const tied = id === 'cael' || id === 'osric', art = helmetFrame(id, 'emerald', 0);
      expect(bareheaded(id) === KNIGHTS[id], id).toBe(tied);
      expect(opaque(art.data) > 100, id).toBe(!tied);
      if (!tied) expect(fallFrame(bareheaded(id), 'emerald', 6).data.join() === fallFrame(id, 'emerald', 6).data.join(), id).toBe(false);
    }
  });
  it('turns a helmet right round, whole and in frame', () => {
    const { w, h } = HELMET_SIZE;
    expect(helmetTurn(360)).toBe(0); expect(helmetTurn(-90)).toBe(helmetTurn(270));
    for (const id of KNIGHT_IDS) for (let step = 0; step < 16; step++) {
      const { data } = helmetFrame(id, 'emerald', step);
      for (let i = 0; i < w; i++) for (const p of [i, (h - 1) * w + i, i * w, i * w + w - 1]) expect(data[p * 4 + 3], `${id} ${step}`).toBe(0);
    }
  });
  it('gives a snapped lance and a jolted rider their own pictures and keys', () => {
    const base = { knight: 'torra', house: 'emerald', state: 'lanceCharge', frame: 4, mode: 'mounted' } as const;
    const all = [base, { ...base, snapped: true }, { ...base, jolted: true }, { ...base, snapped: true, jolted: true }];
    expect(new Set(all.map(spriteKey)).size).toBe(4);
    expect(new Set(all.map((s) => knightFrame(s).data.join())).size).toBe(4);
  });
});

describe('#joustlab', () => {
  it('opens on its own address, and never in a release build', () => {
    expect(joustLabRequested('#joustlab')).toBe(true);
    expect(joustLabRequested('#joustlab?seed=4')).toBe(true);
    expect(joustLabRequested('#joustlabs')).toBe(false);
    expect(joustLabRequested('#knightslab')).toBe(false);
    vi.stubEnv('VITE_RELEASE', '1');
    try { expect(joustLabRequested('#joustlab')).toBe(false); } finally { vi.unstubAllEnvs(); }
  });

  it('reads a bout from the address, writes it back, and ignores nonsense', () => {
    const read = boutFromHash('#joustlab?left=iri&right=osric&seed=12&speed=2', 5);
    expect(read).toEqual({ bout: { left: 'iri', right: 'osric', seed: 12 }, speed: 2, view: 'iso', field: 'quarterday', words: false });
    expect(boutFromHash(hashFor(read.bout, read.speed), 5)).toEqual(read);
    expect(boutFromHash('#joustlab?left=nobody&right=torra&seed=-1&speed=9', 5)).toEqual({ bout: { left: 'torra', right: 'cael', seed: 5 }, speed: 1, view: 'iso', field: 'quarterday', words: false });
  });

  it('never seats a knight against themselves', () => {
    expect(seat({ left: 'torra', right: 'bram', seed: 1 }, 'left', 'bram')).toEqual({ left: 'bram', right: 'torra', seed: 1 });
    expect(seat({ left: 'torra', right: 'bram', seed: 1 }, 'right', 'iri')).toEqual({ left: 'torra', right: 'iri', seed: 1 });
  });
});

describe('traits in the joust lab', () => {
  const effectsFor = (left: string, right: string): string[][] => { const { riders } = matchFor({ left, right, seed: 3 }); return [riders.left, riders.right].map((r) => (r.effects ?? []).map((e) => e.name)); };
  it('gives the named knights the ones they join the house with, and says so', () => {
    expect(effectsFor('torra', 'pip')).toEqual([['Iron Seat'], ['Giant Killer']]);
    expect(effectsFor('aldous', 'iri')).toEqual([[], []]);
    expect(traitWords(KNIGHTS.torra)).toMatch(/^ Iron Seat: /); expect(traitWords(KNIGHTS.aldous)).toBe('');
  });
});
