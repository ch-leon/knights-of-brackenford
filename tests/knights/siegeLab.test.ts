// #siegelab's address, and the film the castle's screen plays each beat as. The screen itself is in siegeScreen.test.ts.
import { describe, expect, it } from 'vitest';
import { FALL_FRAMES, KNIGHT_IDS } from '../../src/art/knights';
import { jobsCall, rumourAt, stormBeat, stormCall, type Siege } from '../../src/knights/siege';
import { FIELD, filmFor, flagAt, gateAt, manAt, POLE, ramAt, shoutoutsAt, waitingAt, type Film } from '../../src/knights/siege/screen/film';
import { figuresFor, hashFor, raidFromHash, rivalsOf, stormFor, type Raid } from '../../src/labs/knights/siege/state';
import { siegeLabRequested } from '../../src/labs/knights/route';

const siegeFor = (r: Raid): Siege => stormCall(stormFor(r), jobsCall(r.jobs)).siege!;
const JOBS = ['rbfra', 'rrbbf', 'ffrab', 'rrraa', 'bbaff'];
/** Every beat of a few sieges, as films. */
const all: Film[] = Array.from({ length: 15 }, (_, i) => {
  const out: Film[] = [];
  for (let s = siegeFor(raidFromHash(`#siegelab?jobs=${JOBS[i % JOBS.length]}`, i + 1)); !s.verdict;) { const next = stormBeat(s); out.push(filmFor(s, next)); s = next; }
  return out;
}).flat();

describe('the address', () => {
  it('opens the lab and nothing else', () => {
    expect(siegeLabRequested('#siegelab')).toBe(true); expect(siegeLabRequested('#siegelab?seed=4')).toBe(true); expect(siegeLabRequested('#siegelabs')).toBe(false);
  });
  it('carries the five, what they do and the seed', () => {
    const r = raidFromHash('#siegelab?team=bram,pip,osric,aldous,cael&jobs=rfaab&seed=77', 1);
    expect(r).toEqual({ team: ['bram', 'pip', 'osric', 'aldous', 'cael'], jobs: ['ram', 'flag', 'aid', 'aid', 'bow'], seed: 77 });
    expect(raidFromHash(hashFor(r), 1)).toEqual(r);
  });
  it('ignores bad values', () => {
    for (const hash of ['', '#siegelab?team=bram,bram,pip,osric,cael&jobs=rx&seed=-2', '#siegelab?team=bram,pip&seed=lots']) {
      const r = raidFromHash(hash, 9); expect(new Set(r.team).size).toBe(5); expect(r.jobs).toHaveLength(5); expect(r.seed).toBe(9);
    }
  });
  it('puts everyone you leave out inside, with two hired hands, and does not lie about them', () => {
    const r = raidFromHash('', 5), s = stormFor(r), said = rumourAt(s);
    expect([...r.team, ...rivalsOf(r.team)].sort()).toEqual([...KNIGHT_IDS].sort()); expect(s.theirs).toHaveLength(5);
    expect(s.against.filter((p) => p === said.post)).toHaveLength(said.count);
    for (const { id } of [...s.yours, ...s.theirs]) expect(figuresFor(r)[id]).toBeDefined();
  });
});

describe('the film', () => {
  it('starts each beat where the last one ended, and shows who is really out of it', () => {
    for (const f of all) f.after.men.forEach((man, i) => {
      const end = manAt(f, i, f.length);
      expect(end.down !== null, man.who.name).toBe(man.wind <= 0); expect(end.wind).toBeCloseTo(man.wind / man.full, 5);
      if (f.after.verdict) return;
      const next = manAt(filmFor(f.after, stormBeat(f.after)), i, 0);
      expect(Math.hypot(next.x - end.x, next.y - end.y, next.h - end.h), `${man.who.name} at ${man.at}`).toBeLessThan(5);
    });
  });

  it('never jumps anybody across the field', () => {
    for (const f of all) f.after.men.forEach((_, i) => {
      let was = manAt(f, i, 0);
      for (let t = 16; t <= f.length; t += 16) { const now = manAt(f, i, t); expect(Math.hypot(now.x - was.x, now.y - was.y, now.h - was.h), `${now.man.who.name} at ${t}`).toBeLessThan(30); was = now; }
    });
  });

  it('keeps everyone on the field, on a frame that exists', () => {
    for (const f of all) for (let t = 0; t <= f.length; t += 90) f.after.men.forEach((_, i) => {
      const k = manAt(f, i, t);
      expect(Math.abs(k.x)).toBeLessThan(FIELD.half); expect(k.y).toBeGreaterThanOrEqual(FIELD.back); expect(k.y).toBeLessThanOrEqual(FIELD.front); expect(k.h).toBeGreaterThanOrEqual(0);
      expect(k.frame).toBeLessThan(8); expect(k.frame).toBeGreaterThanOrEqual(0); expect(k.wind).toBeGreaterThanOrEqual(0); expect(k.wind).toBeLessThanOrEqual(1);
      if (k.down) { expect(Number.isInteger(k.down.frame)).toBe(true); expect(k.down.frame).toBeLessThan(FALL_FRAMES); }
    });
    expect(POLE.x).toBeLessThan(FIELD.half);
  });

  it('gets through a beat in about two seconds, and saves the headline for after it has happened', () => {
    for (const f of all) {
      expect(f.length).toBeGreaterThan(400); expect(f.length).toBeLessThan(6000); expect(f.toldAt).toBeLessThan(f.length);
      for (const x of f.hits) expect(f.toldAt).toBeGreaterThan(x.at);
    }
    expect(all.reduce((n, f) => n + f.length, 0) / all.length).toBeLessThan(3000);
  });

  it('breaks the gate and lowers the flag as far as the rules did, and puts the ram back', () => {
    expect(all.some((f) => f.beat.broke)).toBe(true);
    for (const f of all) {
      expect(gateAt(f, 0)).toBeCloseTo(f.before.gate); expect(gateAt(f, f.length)).toBeCloseTo(f.after.gate);
      expect(flagAt(f, 0)).toBeCloseTo(f.before.flag); expect(flagAt(f, f.length)).toBeCloseTo(f.after.flag);
      expect(ramAt(f, 0)).toBe(0); expect(ramAt(f, f.length)).toBeCloseTo(0);
    }
  });

  it('says so when somebody is out of it, or back up', () => {
    const f = all.find((x) => x.hits.some((h) => h.blow.floored && !h.late))!, hit = f.hits.find((h) => h.blow.floored)!, back = all.find((x) => x.beat.mends.some((m) => m.up))!;
    expect(shoutoutsAt(f, hit.at + 10).map((s) => s.text)).toContain('Out!');
    expect(Array.from({ length: 20 }, (_, i) => shoutoutsAt(back, i * 60).map((s) => s.text)).flat()).toContain('Up!');
  });

  it('has everyone breathing while they wait', () => {
    const s = siegeFor(raidFromHash('', 3)); s.men.forEach((_, i) => expect(waitingAt(s, i, 0)).toMatchObject({ state: 'idle', down: null, wind: 1 }));
  });
});
