// #meleelab's address, and the film the melee screen plays each beat as. The screen itself is in meleeScreen.test.ts.
import { describe, expect, it } from 'vitest';
import { FALL_FRAMES, KNIGHT_IDS } from '../../src/art/knights';
import { fightBeat, musterCall, placingCall, rumourAt, type Melee } from '../../src/knights/melee';
import { FIELD, filmFor, manAt, POLE, pullAt, shoutoutsAt, waitingAt, type Film } from '../../src/knights/melee/screen/film';
import { boutFromHash, hashFor, musterFor, rivalsOf, type Bout } from '../../src/labs/knights/melee/state';
import { meleeLabRequested } from '../../src/labs/knights/route';

const meleeFor = (b: Bout): Melee => musterCall(musterFor(b), placingCall(b.placing)).melee!;

/** Every beat of a few melees, as films. */
const films = (seeds: number): Film[] => Array.from({ length: seeds }, (_, i) => {
  const out: Film[] = [];
  for (let m: Melee = meleeFor(boutFromHash('', i + 1)); !m.verdict;) { const next = fightBeat(m); out.push(filmFor(m, next)); m = next; }
  return out;
}).flat();
const all = films(15);

describe('the address', () => {
  it('opens the lab and nothing else', () => {
    expect(meleeLabRequested('#meleelab')).toBe(true); expect(meleeLabRequested('#meleelab?seed=4')).toBe(true); expect(meleeLabRequested('#meleelabs')).toBe(false);
  });
  it('carries the teams, where they stand and the seed', () => {
    const b = boutFromHash('#meleelab?team=bram,pip,osric,aldous&place=fsbb&seed=77', 1);
    expect(b).toEqual({ team: ['bram', 'pip', 'osric', 'aldous'], placing: ['front', 'flank', 'banner', 'banner'], seed: 77 });
    expect(boutFromHash(hashFor(b), 1)).toEqual(b);
  });
  it('ignores bad values', () => {
    for (const hash of ['', '#meleelab?team=bram,bram,pip,osric&place=fx&seed=-2', '#meleelab?team=bram,pip&seed=lots']) {
      const b = boutFromHash(hash, 9);
      expect(new Set(b.team).size).toBe(4); expect(b.placing).toHaveLength(4); expect(b.seed).toBe(9);
    }
  });
  it('puts everyone you leave out on the other side, and does not lie about them', () => {
    const b = boutFromHash('', 5), m = meleeFor(b), r = rumourAt(musterFor(b));
    expect([...b.team, ...rivalsOf(b.team)].sort()).toEqual([...KNIGHT_IDS].sort());
    expect(m.men.filter((k) => k.side === 'right' && k.post === r.post)).toHaveLength(r.count);
  });
});

describe('the film', () => {
  it('starts each beat where the last one ended, and shows who is really down', () => {
    for (const f of all) f.after.men.forEach((man, i) => {
      const end = manAt(f, i, f.length);
      expect(end.down !== null, man.who.name).toBe(man.wind <= 0); expect(end.wind).toBeCloseTo(man.wind / man.full, 5);
      if (f.after.verdict) return;
      const next = manAt(filmFor(f.after, fightBeat(f.after)), i, 0);
      // Raiders step up to the pole when the last guard falls, which is the next beat's first move.
      if (man.wind > 0) expect(Math.abs(next.x - end.x)).toBeLessThan(75);
      else { expect(next.x).toBeCloseTo(end.x, 0); expect(next.y).toBeCloseTo(end.y, 0); }
    });
  });

  it('never jumps anybody across the field', () => {
    for (const f of all) f.after.men.forEach((_, i) => {
      let was = manAt(f, i, 0);
      for (let t = 16; t <= f.length; t += 16) { const now = manAt(f, i, t); expect(Math.hypot(now.x - was.x, now.y - was.y)).toBeLessThan(22); was = now; }
    });
  });

  it('keeps everyone on the field, on a frame that exists', () => {
    for (const f of all) for (let t = 0; t <= f.length; t += 90) f.after.men.forEach((_, i) => {
      const k = manAt(f, i, t);
      expect(Math.abs(k.x)).toBeLessThan(FIELD.half); expect(k.y).toBeGreaterThanOrEqual(FIELD.back); expect(k.y).toBeLessThanOrEqual(FIELD.front);
      expect(k.frame).toBeLessThan(8); expect(k.frame).toBeGreaterThanOrEqual(0); expect(k.wind).toBeGreaterThanOrEqual(0); expect(k.wind).toBeLessThanOrEqual(1);
      if (k.down) { expect(Number.isInteger(k.down.frame)).toBe(true); expect(k.down.frame).toBeLessThan(FALL_FRAMES); }
    });
  });

  it('gets through a beat in about two seconds, and saves the headline for after it has happened', () => {
    for (const f of all) {
      expect(f.length).toBeGreaterThan(400); expect(f.length).toBeLessThan(5000);
      for (const x of f.hits) expect(f.toldAt).toBeGreaterThan(x.at);
      expect(f.toldAt).toBeLessThan(f.length);
    }
    expect(all.reduce((n, f) => n + f.length, 0) / all.length).toBeLessThan(2600);
  });

  it('pulls the banner as far as the rules did', () => {
    for (const f of all) for (const side of ['left', 'right'] as const) { expect(pullAt(f, side, 0)).toBeCloseTo(f.before.pull[side]); expect(pullAt(f, side, f.length)).toBeCloseTo(f.after.pull[side]); }
    expect(POLE.x).toBeLessThan(FIELD.half);
  });

  it('says so when somebody goes down', () => {
    const f = all.find((x) => x.hits.some((h) => h.blow.floored))!, hit = f.hits.find((h) => h.blow.floored)!;
    expect(shoutoutsAt(f, hit.at + 10).map((s) => s.text)).toContain('Down!');
  });

  it('has everyone breathing while they wait', () => {
    const m = meleeFor(boutFromHash('', 3));
    m.men.forEach((_, i) => expect(waitingAt(m, i, 0)).toMatchObject({ state: 'idle', down: null, wind: 1 }));
  });
});
