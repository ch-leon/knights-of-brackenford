// The melee rules (src/knights/melee): where people stand, who hits whom, the shouts, the three classes
// that bend the rules, and whether placing people is worth more than shouting at them.
import { describe, expect, it } from 'vitest';
import {
  bestPlacing, canShout, fightBeat, formOn, formWord, likelyShout, MELEE_TUNING as T, meleeInfo, rivalPlacing, rumour, SHAPES_OF_FOUR, shoutsLeft, SHOUTS, simulateMelee,
  standing, startMelee, whyItWent, type Fighter, type Man, type Melee, type Placing, type Shout,
} from '../../src/knights/melee';
import { ORDERS, type Order } from '../../src/knights/people';
import { fight, hired, mixed, plain, random, rivals, sensible, shapes, silent, usual } from './meleeBots';

const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const four = (tag: string, order: Order = 'Squire', level = 50): Fighter[] => [0, 1, 2, 3].map((i) => plain(`${tag}${i}`, level, {}, order));
const FRONT: Placing = ['front', 'front', 'front', 'front'], USUAL: Placing = ['front', 'front', 'flank', 'banner'];
const setup = (seed: number, left: Placing = USUAL, right: Placing = USUAL, l = four('l'), r = four('r')): Parameters<typeof startMelee>[0] =>
  ({ seed, left: { team: l, placing: left }, right: { team: r, placing: right } });
const quiet = { left: null, right: null };
const man = (m: Melee, id: string): Man => m.men.find((k) => k.who.id === id)!;
/** A melee with some of its people changed by hand, to look at one rule at a time. */
const alter = (m: Melee, to: Record<string, Partial<Man>>): Melee => ({ ...m, men: m.men.map((k) => ({ ...k, ...to[k.who.id] })) });
const FLOORED = { wind: 0, secondWind: true };

describe('a melee', () => {
  it('always ends, with a winner and a reason in words', () => {
    const ways = new Set<string>();
    for (const seed of seeds(300)) {
      const m = simulateMelee({ seed, left: usual(mixed('l', seed), seed), right: usual(mixed('r', seed), seed + 1) }), v = m.verdict!;
      ways.add(v.by);
      expect(m.beats.length).toBeLessThanOrEqual(T.beats); expect(v.text).toBeTruthy(); expect(m.beats.every((b) => b.headline.length > 0)).toBe(true);
      expect(whyItWent(m).length).toBeGreaterThan(0); expect(whyItWent(m).length).toBeLessThanOrEqual(3);
      if (v.by === 'banner') expect(m.pull[v.winner]).toBe(1);
      if (v.by === 'last standing') expect(Math.min(standing(m.men, 'left').length, standing(m.men, 'right').length)).toBe(0);
      expect(() => fightBeat(m)).toThrow(/over/);
    }
    expect([...ways].sort()).toEqual(['banner', 'judges', 'last standing']);
  });

  it('is the same for the same seed and shouts, even out of a save in the middle', () => {
    for (const seed of seeds(30)) {
      const all = simulateMelee(setup(seed));
      let m = startMelee(setup(seed));
      while (!m.verdict) m = JSON.parse(JSON.stringify(fightBeat(m, all.beats[m.beats.length]!.shouts))) as Melee;
      expect(m).toEqual(JSON.parse(JSON.stringify(all)));
    }
    expect(simulateMelee(setup(1))).not.toEqual(simulateMelee(setup(2)));
  });

  it('never changes the melee it was given', () => {
    const m = startMelee(setup(4)), copy = JSON.stringify(m);
    fightBeat(m, { left: 'charge' });
    expect(JSON.stringify(m)).toBe(copy);
  });

  it('is fair to both sides', () => {
    expect(fight(1500, (i) => usual(four('l'), i), (i) => usual(four('r'), i + 5000)).win).toBeCloseTo(0.5, 1);
  });

  it('turns away anything it cannot use', () => {
    expect(() => startMelee(setup(1.5))).toThrow(/whole-number/);
    expect(() => startMelee(setup(1, ['front']))).toThrow(/4 knights/);
    expect(() => startMelee(setup(1, ['front', 'front', 'front', 'pub' as 'front']))).toThrow(/Not a place/);
    expect(() => startMelee(setup(1, USUAL, USUAL, four('l'), four('l')))).toThrow(/twice/);
  });
});

describe('where people go', () => {
  it('stands everyone where they were put for the first beat', () => {
    expect(startMelee(setup(1)).men.map((k) => k.at)).toEqual(['front', 'front', 'flank', 'left', 'front', 'front', 'flank', 'right']);
    expect(fightBeat(startMelee(setup(1)), quiet).beats[0]!.moves).toEqual([]);
  });

  it('sends the front on to the banner once nobody is in the way', () => {
    const m = fightBeat(fightBeat(startMelee(setup(3, FRONT, ['banner', 'banner', 'banner', 'banner'])), quiet), quiet);
    expect(standing(m.men, 'left').every((k) => k.at === 'right')).toBe(true);
  });

  it('pulls a banner up only while nobody is beside it', () => {
    const start = startMelee(setup(3, FRONT, ['front', 'front', 'front', 'banner'])), raid = alter(start, { l0: { at: 'right' } });
    expect(fightBeat(raid, quiet).pull.left).toBe(0);
    expect(fightBeat(alter(raid, { r3: FLOORED }), quiet).pull.left).toBeGreaterThan(0);
  });

  it('lets a guard shoot while it is quiet, and not while somebody is hitting them', () => {
    const start = startMelee(setup(2)), kind = (m: Melee): string | undefined => fightBeat(m, quiet).beats[0]!.blows.find((b) => b.by === 'l3')?.kind;
    expect(kind(start)).toBe('arrow');
    expect(kind(alter(start, { r0: { at: 'left' } }))).toBe('blow');
  });

  it('gets quick knights round the side sooner', () => {
    const arrives = (speed: number): number => seeds(300).filter((seed) => {
      const l = [plain('l0', 50, { speed }), ...four('l').slice(1)];
      return man(fightBeat(fightBeat(startMelee(setup(seed, ['flank', 'front', 'front', 'front'], FRONT, l)), quiet), quiet), 'l0').at === 'right';
    }).length;
    expect(arrives(75)).toBeGreaterThan(arrives(25) + 60);
  });
});

describe('the shouts', () => {
  it('gives two, and a third only while a Commander is on their feet', () => {
    const led = startMelee(setup(1, USUAL, USUAL, [plain('l0', 50, {}, 'Commander'), ...four('l').slice(1)]));
    expect(shoutsLeft(led, 'left')).toBe(3); expect(shoutsLeft(led, 'right')).toBe(2);
    expect(shoutsLeft(alter(led, { l0: FLOORED }), 'left')).toBe(2);
    let m = startMelee(setup(1));
    m = fightBeat(m, { left: 'charge', right: null }); m = fightBeat(m, { left: 'shields', right: null });
    expect(meleeInfo(m).shouts).toEqual({ left: 0, right: 2 });
    expect(() => fightBeat(m, { left: 'charge' })).toThrow(/Can't shout/);
  });

  it('will not spend one on nothing', () => {
    const m = startMelee(setup(1));
    expect(canShout(m, 'left', 'up')).toBe(false); expect(canShout(alter(m, { l2: FLOORED }), 'left', 'up')).toBe(true);
    expect(canShout(startMelee(setup(1, ['banner', 'banner', 'banner', 'banner'])), 'left', 'grab')).toBe(false);
  });

  it('does what each one says', () => {
    const m = startMelee(setup(5));
    expect(standing(fightBeat(m, { left: 'shields', right: null }).men, 'left').every((k) => k.at === 'left')).toBe(true);
    expect(standing(fightBeat(m, { left: 'grab', right: null }).men, 'left').map((k) => k.at)).toEqual(['right', 'right', 'right', 'left']);
    const up = fightBeat(alter(m, { l0: FLOORED, l1: { ...FLOORED, who: plain('l1', 50, { piety: 80 }) } }), { left: 'up', right: null });
    expect(up.beats[0]!.rises.map((r) => r.id)).toContain('l1');
    const landed = (shout: Shout | null): number => seeds(300).reduce((n, seed) => n + fightBeat(startMelee(setup(seed)), { left: shout, right: null }).beats[0]!.blows.filter((b) => b.by.startsWith('l') && b.kind === 'blow').reduce((h, b) => h + b.hurt, 0), 0);
    expect(landed('charge')).toBeGreaterThan(landed(null) * 1.2);
  });

  it('has a good moment for every one of them', () => {
    // The same moment fought many ways, with each shout and without any.
    const best = new Map<Shout, number>(), tries = 40;
    for (const seed of seeds(120)) {
      let m = startMelee({ seed, left: usual(mixed('l', seed), seed + 77), right: usual(mixed('r', seed), seed) });
      while (!m.verdict && m.beats.length < 1 + (seed % 7)) m = fightBeat(m, quiet);
      if (m.verdict) continue;
      const won = (shout: Shout | null): number => seeds(tries).filter((n) => {
        let x = fightBeat({ ...m, seed: n * 991 + seed }, { left: shout, right: null });
        while (!x.verdict) x = fightBeat(x, quiet);
        return x.verdict.winner === 'left';
      }).length;
      const without = won(null), open = SHOUTS.filter((s) => canShout(m, 'left', s)).map((s) => ({ s, n: won(s) })), top = open.reduce((a, b) => (b.n > a.n ? b : a));
      if (top.n > without + tries * 0.05) best.set(top.s, (best.get(top.s) ?? 0) + 1);
    }
    for (const s of SHOUTS) expect(best.get(s) ?? 0, s).toBeGreaterThanOrEqual(4);
  });
});

describe('the classes that bend the rules', () => {
  const risen = (order: Order): number => seeds(300).filter((seed) => {
    const l = [plain('l0', 50, {}, order), ...four('l').slice(1)];
    return fightBeat(alter(startMelee(setup(seed, USUAL, USUAL, l)), { l1: FLOORED }), quiet).beats[0]!.rises.some((r) => r.why === 'cleric');
  }).length;
  it('lets a Cleric pick people up, twice at most', () => {
    expect(risen('Cleric')).toBeGreaterThan(50); expect(risen('Squire')).toBe(0);
    for (const seed of seeds(200)) expect(Math.max(...simulateMelee(setup(seed, USUAL, USUAL, four('l', 'Cleric'))).men.map((k) => k.tended))).toBeLessThanOrEqual(T.cleric.times);
  });

  it('sends a Berserker too far once they have floored somebody, unless called back', () => {
    const seed = seeds(500).find((s) => fightBeat(alter(startMelee(setup(s, USUAL, USUAL, four('l', 'Berserker'))), { r0: { at: 'left', wind: 0.1, secondWind: true } }), quiet).beats[0]!.wild.includes('l3'))!;
    const m = fightBeat(alter(startMelee(setup(seed, USUAL, USUAL, four('l', 'Berserker'))), { r0: { at: 'left', wind: 0.1, secondWind: true } }), quiet);
    // They were told to guard the banner.
    expect(man(m, 'l3').post).toBe('banner'); expect(man(fightBeat(m, quiet), 'l3').at).toBe('right');
    expect(man(fightBeat(m, { left: 'shields', right: null }), 'l3').at).toBe('left');
  });
});

describe('before it starts', () => {
  it('shows what sort of day everyone is having', () => {
    const m = startMelee(setup(9));
    for (const k of m.men) { expect(k.form).toBe(formOn(9, k.who.id)); expect(Math.abs(k.form)).toBeLessThanOrEqual(1); }
    expect([formWord(0.9), formWord(0), formWord(-0.9)]).toEqual(['Full of beans', null, 'Slept badly']);
  });

  it('only ever overhears the truth, and hears about every post', () => {
    const posts = new Set<string>();
    for (const seed of seeds(60)) {
      const placing = rivalPlacing(mixed('r', seed), seed), r = rumour(placing, seed);
      posts.add(r.post); expect(placing.filter((p) => p === r.post)).toHaveLength(r.count);
    }
    expect(posts.size).toBe(3);
  });

  it('puts people where they suit', () => {
    const team = [plain('archer', 40, { archery: 80 }), plain('runner', 40, { speed: 80 }), plain('brute', 40, { strength: 80 }), plain('duellist', 40, { melee: 80 })];
    expect(bestPlacing(team, { front: 2, flank: 1, banner: 1 })).toEqual(['banner', 'flank', 'front', 'front']);
  });
});

describe('the balance', () => {
  it('has no one right way to stand, and several good ones', () => {
    const grid = shapes(250);
    // Whatever you choose, something at least holds its own against it.
    for (const row of grid) expect(Math.min(...row)).toBeLessThan(0.58);
    expect(grid.filter((row) => row.reduce((a, b) => a + b) / row.length > 0.5).length).toBeGreaterThanOrEqual(4);
  });

  it('makes the line-up matter more than the shouts, and both matter', () => {
    const n = 1200, mine = (plan: typeof silent) => (i: number) => ({ ...usual(mixed('l', i), i + 999_983), plan });
    const none = fight(n, mine(silent), rivals).win, good = fight(n, mine(sensible), rivals).win, daft = fight(n, (i) => mine(random(i))(i), rivals).win;
    const placed = SHAPES_OF_FOUR.map((s) => fight(n / 2, (i) => { const team = mixed('l', i); return { team, placing: bestPlacing(team, s) }; }, rivals).win);
    expect(good).toBeGreaterThan(daft + 0.08); expect(daft).toBeGreaterThan(none);
    expect(Math.max(...placed) - Math.min(...placed)).toBeGreaterThan(good - none);
  });

  it('rewards better knights, and still lets the other lot win', () => {
    const win = (up: number): number => fight(800, (i) => usual(four('l', 'Squire', 45 + up), i + 9), (i) => usual(four('r', 'Squire', 45), i)).win;
    expect(win(10)).toBeGreaterThan(0.65); expect(win(10)).toBeLessThan(0.85); expect(win(20)).toBeGreaterThan(win(10));
  });

  it('uses all six stats', () => {
    for (const stat of ['strength', 'speed', 'defense', 'melee', 'archery', 'piety'] as const) {
      const { win } = fight(1500, (i) => usual([0, 1, 2, 3].map((k) => plain(`l${k}`, 50, { [stat]: 75 })), i + 9), (i) => usual(four('r'), i));
      expect(win, stat).toBeGreaterThan(0.53); expect(win, stat).toBeLessThan(0.75);
    }
  });

  it('has a use for every class', () => {
    for (const order of ORDERS) {
      const { win } = fight(1500, (i) => usual([hired('l0', i * 17, order), ...mixed('l', i).slice(1)], i + 9), rivals);
      expect(win, order).toBeGreaterThan(0.41); expect(win, order).toBeLessThan(0.6);
    }
  });

  it('gives a rival captain nothing to shout when they have none left', () => {
    let m = startMelee(setup(1));
    m = fightBeat(m, { left: 'charge', right: null }); m = fightBeat(m, { left: 'shields', right: null });
    expect(likelyShout(m, 'left')).toBeNull();
  });
});
