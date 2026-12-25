// #meleelab's address, and the film the melee screen plays each beat as. The screen itself is in meleeScreen.test.ts.
import { describe, expect, it } from 'vitest';
import { DRAWN, FALL_FRAMES, KNIGHT_IDS, KNIGHTS } from '../../src/art/knights';
import { bowPose, SHAFT } from '../../src/art/knights/archer';
import { fightBeat, musterCall, placingCall, rumourAt, type Melee } from '../../src/knights/melee';
import { arrowAt, FIELD, filmFor, FLIGHT, manAt, POLE, pullAt, shoutoutsAt, waitingAt, type Film } from '../../src/knights/melee/screen/film';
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

  it('hands each shaft from the drawn guard to its flight, facing the target on either side', () => {
    const sides = new Set<string>();
    for (const f of all) for (const hit of f.hits) {
      if (hit.blow.kind !== 'arrow') continue;
      const { by, on } = hit.blow, i = f.mid.findIndex((k) => k.who.id === by), loose = hit.at - FLIGHT;
      const held = manAt(f, i, loose - 1), target = manAt(f, f.mid.findIndex((k) => k.who.id === on), hit.at);
      sides.add(held.man.side);
      expect(held.bow).toMatchObject({ nocked: true, draw: DRAWN });
      expect(held.dir).toBe(Math.sign(target.x - held.x));
      const { tip } = bowPose(KNIGHTS.cael, { ...held.bow!, house: 'emerald' });
      expect(arrowAt(f, hit, loose - 1, tip)).toBeNull();
      for (const ms of [0, 16, 32, 48]) {
        const shooter = manAt(f, i, loose + ms), arrow = arrowAt(f, hit, loose + ms, tip)!;
        expect(shooter.bow?.nocked).toBe(false);
        const { nock } = bowPose(KNIGHTS.cael, { ...shooter.bow!, house: 'emerald' });
        expect(arrow.x - shooter.dir * SHAFT * Math.cos(arrow.angle)).toBeCloseTo(shooter.x + shooter.dir * nock[0]);
        expect(arrow.y - SHAFT * Math.sin(arrow.angle)).toBeCloseTo(shooter.y + nock[1]);
      }
      const end = arrowAt(f, hit, hit.at - 1, tip)!;
      if (hit.blow.landed && !hit.late) {
        expect(Math.abs(end.x - target.x)).toBeLessThan(12);
        expect(Math.abs(end.y - target.y + 30)).toBeLessThan(2);
      } else expect(end.y).toBeLessThan(target.y - 70);
      expect(arrowAt(f, hit, hit.at, tip)).toBeNull();
    }
    expect([...sides].sort()).toEqual(['left', 'right']);
  });

  it('holds an effective strike briefly, never repeating a fall for a late blow', () => {
    let late = 0, contacts = 0;
    for (const f of all) for (const hit of f.hits) {
      const { by, on, landed, kind } = hit.blow;
      const i = f.mid.findIndex((k) => k.who.id === by), j = f.mid.findIndex((k) => k.who.id === on);
      const target = manAt(f, j, hit.at), byNow = manAt(f, i, hit.at);
      if (hit.late) {
        late++;
        expect(target.wind).toBe(0); expect(target.down).not.toBeNull();
        expect(target.jolted).toBeFalsy();
        continue;
      }
      if (kind !== 'blow' || byNow.down) continue;
      expect(byNow.bow).toBeUndefined();
      expect(byNow.state).toBe('slash'); expect(byNow.frame).toBe(4);
      const after = manAt(f, i, hit.at + 65);
      if (!after.down) expect(after.frame).toBe(landed ? 4 : 5);
      if (landed) {
        contacts++;
        expect(Math.abs(byNow.x - target.x)).toBeLessThan(55);
        expect(Math.abs(byNow.y - target.y)).toBeLessThan(1);
      }
    }
    expect(late).toBeGreaterThan(0); expect(contacts).toBeGreaterThan(0);
  });

  it('keeps all four front fighters on separate marks at contact', () => {
    const before = meleeFor(boutFromHash('#meleelab?place=ffff&seed=12', 1));
    const f = filmFor(before, fightBeat(before, { left: null }));
    for (const hit of f.hits) {
      const positions = [0, 1, 2, 3].map((i) => manAt(f, i, hit.at)).filter((k) => !k.down);
      expect(new Set(positions.map((k) => k.x)).size).toBe(positions.length);
    }
  });

  it('has everyone breathing while they wait', () => {
    const m = meleeFor(boutFromHash('', 3));
    m.men.forEach((_, i) => expect(waitingAt(m, i, 0)).toMatchObject({ state: 'idle', down: null, wind: 1 }));
  });
});
