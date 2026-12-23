// The Popinjay (src/knights/archery): the turns, the odds, the verdict, picking it up again after a
// reload, and whether choosing well pays.
import { describe, expect, it } from 'vitest';
import {
  ARCHERY_TUNING as T, asArcher, feathersLeft, feathersTaken, finish, hitChance, leanings, marksmanship, nextTurn, replay, shoot, skipTo, STAND_INFO, STANDS,
  startPopinjay, WINDS, wisest, type Popinjay, type Stand,
} from '../../src/knights/archery';
import { DOWN, LINES } from '../../src/knights/archery/content';
import { KNIGHTS } from '../../src/art/knights/roster';
import { COMPETITION_NUMBERS, isOver, playCall, rating, seasonCalendar, settle, suitability } from '../../src/knights/tourney';
import { open as enterPopinjay } from './tourneyBots';
import { archer, byClass, field, winRate } from './archeryBots';

const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const open = (seed = 1, archers = field()): Popinjay => startPopinjay({ seed, archers });
const inSave = <V>(v: V): V => JSON.parse(JSON.stringify(v)) as V;

describe('the turns', () => {
  it('go round in an order drawn from the seed, one arrow at a time', () => {
    const firsts = new Set<string>();
    for (const seed of seeds(60)) {
      const p = finish(open(seed)), order = p.archers.map((a) => a.id);
      expect([...order].sort()).toEqual(field().map((a) => a.id).sort());
      p.shots.forEach((s, i) => expect(s.archer).toBe(order[i % T.archers]));
      firsts.add(order[0]!);
    }
    expect(firsts.size).toBe(T.archers);
  });

  it('take feathers off one parrot, and whoever takes the last one wins', () => {
    for (const seed of seeds(200)) {
      const p = finish(open(seed)), v = p.verdict!, last = p.shots[p.shots.length - 1]!;
      expect(v.places.map((x) => x.place)).toEqual([1, 2, 3, 4, 5, 6]);
      expect(new Set(v.places.map((x) => x.id)).size).toBe(T.archers); expect(v.places[0]!.id).toBe(v.winner);
      const behind = v.places.slice(1).map((x) => feathersTaken(p, x.id));
      expect(behind).toEqual([...behind].sort((a, b) => b - a));
      if (v.by === 'parrot') { expect(feathersLeft(p)).toBe(0); expect(v.winner).toBe(last.archer); }
      expect(nextTurn(p)).toBeNull(); expect(() => shoot(p)).toThrow();
    }
  });

  it('stop at dusk if nobody can hit it, and count feathers', () => {
    const hopeless = field(-150);
    const p = finish(open(3, hopeless), Object.fromEntries(hopeless.map((a) => [a.id, () => 'far' as const])));
    expect(p.verdict!.by).toBe('dusk'); expect(p.shots).toHaveLength(T.archers * T.turns); expect(p.verdict!.places).toHaveLength(T.archers);
  });

  it('refuse a bad seed, the wrong number of archers, the same archer twice or a made-up stand', () => {
    expect(() => open(1.5)).toThrow(/seed/); expect(() => open(1, field().slice(1))).toThrow(/6 archers/);
    expect(() => open(1, [...field().slice(1), archer('r0')])).toThrow(/once/); expect(() => shoot(open(), 'sideways' as Stand)).toThrow(/Not a stand/);
  });
});

describe('the odds', () => {
  it('trade a surer hit for more feathers, for anyone, in any wind', () => {
    for (const level of [20, 50, 90]) for (const wind of [0, 1, 2, 3]) for (const last of [true, false]) {
      const [near, middle, far] = STANDS.map((s) => hitChance(archer('a', level).stats, s, wind, last));
      expect(near).toBeGreaterThan(middle!); expect(middle).toBeGreaterThan(far!); expect(far).toBeGreaterThan(0); expect(near).toBeLessThan(1);
    }
  });

  it('use Archery always, Strength only in wind, and Piety only when a hit could end it', () => {
    const with_ = (a: number, s: number, p: number, wind: number, last: boolean): number => hitChance({ archery: a, strength: s, piety: p }, 'middle', wind, last);
    expect(with_(70, 50, 50, 0, false)).toBeGreaterThan(with_(50, 50, 50, 0, false));
    expect(with_(50, 70, 50, 0, false)).toBe(with_(50, 50, 50, 0, false)); expect(with_(50, 70, 50, 2, false)).toBeGreaterThan(with_(50, 50, 50, 2, false));
    expect(with_(50, 50, 70, 0, false)).toBe(with_(50, 50, 50, 0, false)); expect(with_(50, 50, 70, 0, true)).toBeGreaterThan(with_(50, 50, 50, 0, true));
  });

  it('are the odds you are shown', () => {
    for (const stand of STANDS) {
      let expected = 0, hits = 0;
      for (const seed of seeds(6000)) { const p = open(seed); expected += nextTurn(p)!.chances[stand]; hits += shoot(p, stand).shots[0]!.hit ? 1 : 0; }
      expect(Math.abs(hits - expected) / 6000).toBeLessThan(0.025);
    }
  });

  it('blow the far stand about more than the near one', () => {
    const lost = (stand: Stand): number => 1 - hitChance(archer('a').stats, stand, 3, false) / hitChance(archer('a').stats, stand, 0, false);
    expect(lost('far')).toBeGreaterThan(lost('middle')); expect(lost('middle')).toBeGreaterThan(lost('near'));
  });

  it('never change because of what you choose: the same luck, wherever you stand', () => {
    for (const seed of seeds(300)) {
      const [near, middle, far] = STANDS.map((s) => shoot(open(seed), s).shots[0]!.hit);
      if (far) expect(middle).toBe(true);
      if (middle) expect(near).toBe(true);
    }
  });
});

describe('picking it up again', () => {
  it('is the same contest from its seed and your stands, at every point', () => {
    for (const seed of seeds(40)) {
      const setup = { seed, archers: field() }, stands: Stand[] = [];
      let p = skipTo(startPopinjay(setup), 'me');
      while (!p.verdict) {
        expect(nextTurn(p)!.archer.id).toBe('me'); expect(replay(inSave(setup), 'me', inSave(stands))).toEqual(p); expect(shoot(inSave(p), 'far')).toEqual(shoot(p, 'far'));
        const stand = STANDS[(seed + stands.length) % 3]!;
        stands.push(stand); p = skipTo(shoot(p, stand), 'me');
      }
      expect(replay(setup, 'me', stands)).toEqual(p); expect(inSave(p)).toEqual(p);
    }
  });
});

describe('the words', () => {
  it('name the archer, fill every blank and give at most two reasons', () => {
    for (const seed of seeds(100)) for (const s of finish(open(seed)).shots) {
      expect(s.headline).not.toMatch(/[{}]|undefined/); expect(s.headline).toContain(s.archer); expect(s.reasons.length).toBeLessThanOrEqual(2);
    }
    for (const line of [...DOWN, ...Object.values(LINES).flatMap((l) => [...l.hit, ...l.miss])]) { expect(line).toContain('{name}'); expect(line.length).toBeLessThanOrEqual(90); }
    expect(WINDS).toHaveLength(T.wind.length); expect(Object.keys(STAND_INFO)).toEqual([...STANDS]);
  });
});

describe('the balance', () => {
  it('beats always standing in the middle by about 10 in 100, and every other habit too', () => {
    const wise = winRate('sensible', 6000);
    expect(wise - winRate('middle', 6000)).toBeGreaterThan(0.08);
    for (const habit of ['near', 'far', 'guessing'] as const) expect(wise - winRate(habit, 6000), habit).toBeGreaterThan(0.04);
  }, 30_000);

  it('asks for all three stands', () => {
    const chosen: Record<Stand, number> = { near: 0, middle: 0, far: 0 };
    for (const seed of seeds(400)) for (let p = open(seed); !p.verdict; p = shoot(p)) chosen[wisest(nextTurn(p)!)]++;
    const all = chosen.near + chosen.middle + chosen.far;
    for (const stand of STANDS) expect(chosen[stand] / all, stand).toBeGreaterThan(0.1);
  });

  it('rewards a better archer, and never makes one a certainty', () => {
    const wins = [30, 50, 70, 90].map((level) => winRate('themselves', 2000, field(50, archer('me', level))));
    wins.forEach((w, i) => { if (i) expect(w).toBeGreaterThan(wins[i - 1]!); expect(w).toBeLessThan(0.6); });
  });

  it('is the place to send an Archer, who wins more than a Crusader or a Berserker', () => {
    const best = byClass('Archer', 1500).win;
    expect(best).toBeGreaterThan(1.2 / T.archers);
    for (const order of ['Crusader', 'Berserker', 'Templar'] as const) expect(best).toBeGreaterThan(byClass(order, 1500).win * 1.5);
    const all = Object.values(KNIGHTS).map((k) => ({ id: k.id, mark: marksmanship(asArcher(k).stats) }));
    expect(all.reduce((a, b) => (b.mark > a.mark ? b : a)).id).toBe('cael');
  }, 30_000);

  it('leaves archers left to themselves leaning the wise way', () => {
    for (const seed of seeds(50)) { const turn = nextTurn(open(seed))!, lean = leanings(turn); expect(lean[wisest(turn)]).toBe(Math.max(...Object.values(lean))); }
  });
});

describe('on the calendar', () => {
  const cael = { id: 'cael', name: 'Cael', house: 'lastlight-teal', order: 'Archer', stats: KNIGHTS.cael.stats } as const;

  it('always gives your knight an arrow, and plays the same after a reload', () => {
    for (const seed of seeds(40)) {
      let c = enterPopinjay('popinjay', seed, [cael]);
      expect(isOver(c)).toBe(false);
      for (let i = seed; !isOver(c); i++) { const a = playCall(c, STANDS[i % 3]!); expect(playCall(inSave(c), STANDS[i % 3]!)).toEqual(a); c = inSave(a.competition); }
      const r = settle(c);
      expect(r.finishes).toHaveLength(1); expect(r.hurts).toEqual([]); expect(r.xp['cael']).toBeGreaterThan(0);
    }
  });

  it('comes round, and is matched on how people shoot rather than how they joust', () => {
    expect(seeds(20).some((seed) => seasonCalendar(seed, 1).some((o) => o.competition === 'popinjay'))).toBe(true);
    expect(suitability(COMPETITION_NUMBERS.popinjay, cael)).toBe(marksmanship(cael.stats)); expect(suitability(COMPETITION_NUMBERS.popinjay, cael)).toBeGreaterThan(rating(cael));
    const { level } = COMPETITION_NUMBERS.popinjay;
    for (const seed of seeds(10)) for (const e of enterPopinjay('popinjay', seed, [cael]).entrants.slice(1)) expect(Math.abs(marksmanship(asArcher(e).stats) - level)).toBeLessThanOrEqual(15);
  });
});
