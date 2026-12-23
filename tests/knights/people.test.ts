// Knights for hire (src/knights/people), how they are drawn, and the #recruitlab route.
import { describe, expect, it, vi } from 'vitest';
import { figureFrame, HOUSE_IDS, KNIGHT_IDS, KNIGHTS, portraitArt, STAT_IDS } from '../../src/art/knights';
import { drawFace } from '../../src/art/knights/people/head';
import { BEARDS, EXPRESSIONS, HAIR_COLOURS, HAIR_STYLES, HEADGEAR, MARKS, SKINS, type Face } from '../../src/art/knights/people/face';
import { Brush } from '../../src/art/knights/brush';
import { livery } from '../../src/art/knights/palette';
import {
  alike, BOARD, boardAt, CLASSES, confusable, HOUSE_SIZE, hiringFee, keyStats, makeHousehold, makeRecruit, nextWeek, openBoard, ORDERS, overallAs, TIERS, trait, TRAITS, weeklyWage,
  type Recruit, type Tier,
} from '../../src/knights/people';
import { BACKGROUNDS } from '../../src/knights/people/backgrounds';
import { BYNAMES, GIVEN, HORSES, PLACES, SURNAMES } from '../../src/knights/people/names';
import { HEADROOM, LOOK_AGES, PAY, STAT_LIMITS, TIER_RULES } from '../../src/knights/people/tuning';
import { recruitLabRequested } from '../../src/labs/knights/route';
import { cast, hashFor, stateFromHash } from '../../src/labs/knights/recruits/state';
import { makeRng } from '../../src/utils/rng';

const many = (n: number, opts = {}): Recruit[] => Array.from({ length: n }, (_, i) => makeRecruit(i * 7919 + 3, opts));
const mean = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0) / all.length;
const crowd = many(3000);
const pairs = <T>(all: readonly T[]): [T, T][] => all.flatMap((a, i) => all.slice(i + 1).map((b): [T, T] => [a, b]));

describe('one knight for hire', () => {
  it('is the same person every time for the same seed, and a different one for the next', () => {
    for (let seed = 0; seed < 300; seed++) expect(makeRecruit(seed)).toEqual(makeRecruit(seed));
    expect(new Set(crowd.map((r) => `${r.title} ${r.byname}`)).size).toBeGreaterThan(2950);
  });

  it('never touches Math.random', () => {
    const spy = vi.spyOn(Math, 'random');
    makeRecruit(5); boardAt(5, 4);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('keeps every stat, ceiling, age and overall inside its range', () => {
    for (const r of crowd) {
      const rules = TIER_RULES[r.tier], room = HEADROOM.find((b) => r.age <= b.to)!;
      expect(Object.keys(r.stats)).toEqual([...STAT_IDS]);
      for (const s of STAT_IDS) {
        expect(Number.isInteger(r.stats[s])).toBe(true);
        expect(r.stats[s]).toBeGreaterThanOrEqual(STAT_LIMITS[0]);
        expect(r.ceilings[s]).toBeGreaterThanOrEqual(r.stats[s]);
        expect(r.ceilings[s]).toBeLessThanOrEqual(STAT_LIMITS[1]);
      }
      expect(r.overall).toBe(overallAs(r.stats, r.order));
      expect(r.potential).toBe(overallAs(r.ceilings, r.order));
      expect(r.overall, r.id).toBeGreaterThanOrEqual(rules.overall[0]); expect(r.overall, r.id).toBeLessThanOrEqual(rules.overall[1]);
      expect(r.age).toBeGreaterThanOrEqual(rules.age[0]); expect(r.age).toBeLessThanOrEqual(rules.age[1]);
      expect(r.potential - r.overall).toBeLessThanOrEqual(room.points[1] + 5);
    }
  });

  it('gives the young more room to grow than the old', () => {
    const room = (from: number, to: number): number => mean(crowd.filter((r) => r.age >= from && r.age <= to).map((r) => r.potential - r.overall));
    expect(room(16, 21)).toBeGreaterThan(room(22, 27) + 5);
    expect(room(22, 27)).toBeGreaterThan(room(28, 34) + 3);
    expect(room(28, 34)).toBeGreaterThan(room(35, 60));
  });

  it('has one or two traits that fit, never two about the same thing and never two bad ones', () => {
    for (const r of crowd) {
      const got = r.traits.map(trait);
      expect([1, 2]).toContain(got.length);
      expect(new Set(got.map((t) => t.about)).size).toBe(got.length);
      expect(got.filter((t) => t.kind === 'bad').length).toBeLessThan(2);
      if (r.tier === 'star') expect(got[0]!.kind).not.toBe('bad');
      for (const { needs } of got) {
        if (needs?.stat) expect(r.stats[needs.stat[0]]).toBeGreaterThanOrEqual(needs.stat[1]);
        if (needs?.under) expect(r.stats[needs.under[0]]).toBeLessThan(needs.under[1]);
        if (needs?.from) expect(r.age).toBeGreaterThanOrEqual(needs.from);
      }
    }
    expect(new Set(crowd.flatMap((r) => r.traits)).size).toBe(TRAITS.length);
  });

  it('tells a story with nothing left to fill in, and no beard on a Dame, a Sister or a child', () => {
    for (const r of crowd) {
      expect(r.background).not.toMatch(/[{}]/);
      if (/^(Dame|Sister) /.test(r.title) || r.age < LOOK_AGES.beard) expect(r.look.face.beard, r.title).toBe('none');
    }
  });
});

describe('classes', () => {
  it('weighs all six stats, adding up to one, with four that matter most', () => {
    for (const order of ORDERS) {
      expect(STAT_IDS.reduce((n, s) => n + CLASSES[order].weight[s], 0)).toBeCloseTo(1, 6);
      expect(new Set(keyStats(order)).size).toBe(4);
    }
  });

  it('shapes each class to its job, at the same overall', () => {
    const of = Object.fromEntries(ORDERS.map((order) => {
      const all = many(300, { order, tier: 'solid' });
      return [order, { overall: mean(all.map((r) => r.overall)), ...Object.fromEntries(STAT_IDS.map((s) => [s, mean(all.map((r) => r.stats[s]))])) }];
    })) as Record<string, Record<string, number>>;
    const best = (stat: string): string => [...ORDERS].sort((a, b) => of[b]![stat]! - of[a]![stat]!)[0]!;
    expect(best('archery')).toBe('Archer'); expect(best('piety')).toBe('Cleric'); expect(best('strength')).toBe('Berserker');
    expect(best('melee')).toBe('Berserker'); expect(best('defense')).toBe('Templar'); expect(best('speed')).toBe('Squire');
    for (const order of ORDERS) expect(Math.abs(of[order]!.overall! - of.Paladin!.overall!)).toBeLessThan(2);
  });

  it('still leaves two of a class looking different on paper', () => {
    for (const order of ORDERS) {
      const all = many(200, { order, tier: 'solid' });
      for (const s of keyStats(order)) {
        const v = all.map((r) => r.stats[s] - r.overall), m = mean(v);
        expect(Math.sqrt(mean(v.map((x) => (x - m) ** 2))), `${order} ${s}`).toBeGreaterThan(1.9);
      }
    }
  });

  it('knows the eight named knights by class, and rates them among the solid hands and prospects', () => {
    for (const id of KNIGHT_IDS) {
      const order = ORDERS.find((o) => o === KNIGHTS[id].order);
      expect(order, id).toBeTruthy();
      const overall = overallAs(KNIGHTS[id].stats, order!);
      expect(overall).toBeGreaterThan(30); expect(overall).toBeLessThan(TIER_RULES.star.overall[0]);
    }
  });
});

describe('fees and wages', () => {
  it('asks a whole number of crowns, more for the better knight', () => {
    for (const r of crowd) {
      expect(Number.isInteger(r.wage)).toBe(true); expect(r.wage).toBeGreaterThanOrEqual(PAY.least);
      expect(r.fee % PAY.feeStep).toBe(0); expect(r.fee).toBeGreaterThanOrEqual(PAY.feeStep);
    }
    for (let o = 20; o < 95; o++) expect(weeklyWage(o + 1)).toBeGreaterThanOrEqual(weeklyWage(o));
    const typical = (t: Tier): number => mean(crowd.filter((r) => r.tier === t).map((r) => r.fee));
    expect(typical('solid')).toBeGreaterThan(typical('prospect') * 1.4);
    expect(typical('star')).toBeGreaterThan(typical('solid') * 3);
  });

  it('charges for room to grow and good traits, and takes off for bad ones and for age', () => {
    const plain = { overall: 55, potential: 60, age: 26, traits: ['hothead'] };
    const fee = hiringFee(plain);
    expect(hiringFee({ ...plain, potential: 80 })).toBeGreaterThan(fee);
    expect(hiringFee({ ...plain, traits: ['iron-seat'] })).toBeGreaterThan(fee);
    expect(hiringFee({ ...plain, traits: ['glass-jaw'] })).toBeLessThan(fee);
    expect(hiringFee({ ...plain, age: 45 })).toBeLessThan(fee);
    expect(weeklyWage(55, ['works-for-pie'])).toBeLessThan(weeklyWage(55));
    expect(weeklyWage(55, ['expensive-tastes'])).toBeGreaterThan(weeklyWage(55));
  });
});

describe('the hiring board', () => {
  it('has five people nobody could mix up, whatever the seed or week', () => {
    let stars = 0, boards = 0;
    for (let seed = 0; seed < 120; seed++) {
      let board = openBoard(seed);
      for (let week = 1; week <= 12; week++, board = nextWeek(board)) {
        const people = board.candidates.map((c) => c.recruit), count = (t: Tier): number => people.filter((r) => r.tier === t).length;
        expect(board.week).toBe(week); expect(people).toHaveLength(BOARD.size);
        for (const [a, b] of pairs(people)) expect(alike(a, b), `seed ${seed} week ${week}: ${a.title} and ${b.title}`).toBe(false);
        for (const t of TIERS) expect(count(t)).toBeGreaterThanOrEqual(BOARD.atLeast[t]);
        expect(count('star')).toBeLessThanOrEqual(1);
        stars += count('star'); boards++;
      }
    }
    // The odd star: often enough to hope for, not every week.
    expect(stars / boards).toBeGreaterThan(0.12); expect(stars / boards).toBeLessThan(0.35);
  });

  it('counts people down, lets them go and brings in someone new', () => {
    let board = openBoard(7);
    for (let i = 0; i < 20; i++) {
      const next = nextWeek(board);
      for (const c of board.candidates) {
        const still = next.candidates.find((d) => d.recruit.id === c.recruit.id);
        if (c.weeksLeft === 1) expect(still).toBeUndefined(); else expect(still).toMatchObject({ weeksLeft: c.weeksLeft - 1, since: c.since });
      }
      board = next;
    }
    expect(boardAt(7, 21)).toEqual(board);
  });

  it('refills a place left by a hire', () => {
    const board = openBoard(3), [hired, ...rest] = board.candidates;
    const next = nextWeek({ ...board, candidates: rest });
    expect(next.candidates).toHaveLength(BOARD.size);
    expect(next.candidates.some((c) => c.recruit.id === hired!.recruit.id)).toBe(false);
  });

  it('fills a house of twelve with twelve different people', () => {
    for (let seed = 0; seed < 100; seed++) {
      for (const [a, b] of pairs(makeHousehold(makeRng(seed), HOUSE_SIZE))) { expect(confusable(a, b), `${a.title}, ${b.title}`).toBe(false); expect(a.tale).not.toBe(b.tale); }
    }
  });
});

describe('names', () => {
  const given = [...GIVEN.sir, ...GIVEN.dame, ...GIVEN.any];
  it('come from long lists with nothing twice', () => {
    for (const list of [given, SURNAMES, BYNAMES, HORSES, PLACES, BACKGROUNDS.map((b) => b.text), TRAITS.map((t) => t.id), TRAITS.map((t) => t.name)]) expect(new Set(list).size).toBe(list.length);
    expect(given.length * SURNAMES.length).toBeGreaterThan(20000);
  });
  it('leave the eight named knights theirs', () => {
    for (const id of KNIGHT_IDS) {
      const k = KNIGHTS[id], words = k.title.split(' ');
      expect(given).not.toContain(k.name);
      expect(SURNAMES).not.toContain(words[words.length - 1]);
      if (k.mount.name) expect(HORSES).not.toContain(k.mount.name);
      expect(TRAITS.map((t) => t.name)).not.toContain(k.trait);
    }
  });
  it('never calls anyone he or she', () => {
    for (const text of [...BACKGROUNDS.map((b) => b.text), ...TRAITS.map((t) => t.effect), ...BYNAMES]) expect(text).not.toMatch(/\b(he|she|him|his|her|hers|himself|herself)\b/i);
  });
});

const opaque = (buf: { data: Uint8ClampedArray }): number => { let n = 0; for (let i = 3; i < buf.data.length; i += 4) if (buf.data[i]) n++; return n; };
const print = (buf: { data: Uint8ClampedArray }): string => { let h = 2166136261; for (const v of buf.data) h = Math.imul(h ^ v, 16777619) >>> 0; return String(h); };

describe('drawing them', () => {
  it('draws every recruit on foot, mounted and as a portrait, no two the same', () => {
    const seen = { foot: new Set<string>(), mounted: new Set<string>(), face: new Set<string>() }, people = many(160);
    for (const r of people) {
      for (const mode of ['foot', 'mounted'] as const) {
        const f = figureFrame(r, { house: r.house, mode, state: 'idle', frame: 0 });
        expect(opaque(f), `${r.id} ${mode}`).toBeGreaterThan(mode === 'foot' ? 900 : 3000); seen[mode].add(print(f));
      }
      const face = portraitArt(r.look, r.house);
      expect([face.w, face.h]).toEqual([72, 72]); expect(opaque(face)).toBe(72 * 72); seen.face.add(print(face));
    }
    for (const set of Object.values(seen)) expect(set.size).toBe(people.length);
  });

  it('draws every part there is, each differently', () => {
    const base: Face = { skin: 'fair', hair: 'shaggy', hairColour: 'brown', beard: 'none', expression: 'bright', iris: 'green', mark: 'none', headgear: 'none' };
    const { look } = makeRecruit(1, { order: 'Crusader' });
    const parts: [keyof Face, readonly string[]][] = [['skin', SKINS], ['hair', HAIR_STYLES], ['hairColour', HAIR_COLOURS], ['beard', BEARDS], ['expression', EXPRESSIONS], ['mark', MARKS], ['headgear', HEADGEAR]];
    for (const [part, all] of parts) {
      const small = new Set<string>(), large = new Set<string>();
      for (const v of all) {
        const face = { ...base, [part]: v } as Face, b = new Brush(64, 64, 32, 36);
        drawFace(b, face, 'steel', livery('emerald'), { blink: false, shout: false, sway: 0 });
        small.add(print(b.out)); large.add(print(portraitArt({ ...look, face }, 'emerald')));
      }
      expect(small.size, part).toBe(all.length); expect(large.size, part).toBe(all.length);
    }
  });

  it('wears any house', () => {
    const r = makeRecruit(11, { order: 'Archer' });
    expect(new Set(HOUSE_IDS.map((h) => print(portraitArt(r.look, h)))).size).toBe(HOUSE_IDS.length);
  });
});

describe('#recruitlab', () => {
  it('opens with or without options, and never in a release build', () => {
    expect(recruitLabRequested('#recruitlab')).toBe(true); expect(recruitLabRequested('#recruitlab?seed=3')).toBe(true);
    expect(recruitLabRequested('#recruitlabs')).toBe(false); expect(recruitLabRequested('#knightslab')).toBe(false);
    vi.stubEnv('VITE_RELEASE', '1');
    try { expect(recruitLabRequested('#recruitlab')).toBe(false); } finally { vi.unstubAllEnvs(); }
  });

  it('carries what is on screen in the address, and shrugs off nonsense', () => {
    for (const hash of ['#recruitlab?view=board&seed=12&week=5&open=2&mode=mounted&action=cheer', '#recruitlab?view=gallery&seed=9&crowd=house&picture=mounted&order=Cleric&matching=1&open=11&mode=foot&action=idle', '#recruitlab?view=gallery&seed=9&crowd=house&picture=face&temper=smug']) expect(hashFor(stateFromHash(hash))).toBe(hash);
    expect(stateFromHash('#recruitlab?view=attic&seed=-4&week=zero&open=99&order=Baker')).toMatchObject({ view: 'board', seed: 0, week: 1, open: null, order: 'all' });
  });

  it('fills the gallery, one class at a time if asked', () => {
    // The tightest squeeze: 48 of one class with no doubles, over a run of seeds.
    for (const order of ORDERS) for (let seed = 0; seed < 12; seed++) expect(cast(stateFromHash(`#recruitlab?view=gallery&seed=${seed}&order=${order}`))).toHaveLength(48);
    expect(cast(stateFromHash('#recruitlab?view=gallery&seed=4'))).toHaveLength(48);
    for (const order of ORDERS) expect(cast(stateFromHash(`#recruitlab?view=gallery&seed=4&order=${order}`)).every((r) => r.order === order)).toBe(true);
    expect(cast(stateFromHash('#recruitlab?view=gallery&crowd=eight'))).toHaveLength(0);
  });
});
