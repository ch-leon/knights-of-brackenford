// #siegelab's address, and the film the castle's screen plays each beat as. The screen itself is in siegeScreen.test.ts.
import { describe, expect, it } from 'vitest';
import { FALL_FRAMES, KNIGHT_IDS } from '../../src/art/knights';
import { jobsCall, rumourAt, stormBeat, stormCall, type Siege } from '../../src/knights/siege';
import { bowPose, DRAWN } from '../../src/art/knights/archer';
import { FRAMES, torsoAt } from '../../src/art/knights/body';
import { AIM, flight, kitchenHand, workPose } from '../../src/knights/siege/screen/poses';
import { CASTLE, climbing, FIELD, filmFor, flagAt, flyingAt, gateAt, KNOCK, ladderTilt, manAt, POLE, ramAt, releasedAt, rungAt, shoutoutsAt, spotFor, waitingAt, type Film } from '../../src/knights/siege/screen/film';
import { figuresFor, hashFor, HOUSE, raidFromHash, rivalsOf, stormFor, type Raid } from '../../src/labs/knights/siege/state';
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

describe('the Wooden Castle in close-up', () => {
  const raid = (jobs: string) => raidFromHash(`#siegelab?jobs=${jobs}&seed=12`, 1);
  const figures = figuresFor(raid('rrbaf'));
  const beatTwo = (jobs: string, shout: 'heave' | 'duck' | null = null) => {
    const s = stormBeat(siegeFor(raid(jobs)), null);
    return filmFor(s, stormBeat(s, shout));
  };

  it('keeps hands on the ram through the backswing and brace, and only opens on the final knock', () => {
    const f = beatTwo('rrrrr', 'heave');
    expect(f.knocks).toHaveLength(2);
    for (const t of [f.swingFrom + KNOCK.back, f.knocks[0]!, f.knocks[1]!]) {
      const shift = ramAt(f, t);
      expect(t < f.knocks[0]! ? shift < 0 : shift > 0).toBe(true);
      f.mid.slice(0, 5).forEach((man, i) => {
        const k = manAt(f, i, t), figure = figures[man.who.id]!;
        if (f.hits.some((h) => h.blow.on === man.who.id && h.blow.floored && h.at <= t)) {
          expect(k.down).not.toBeNull();
          return;
        }
        if (k.work?.kind !== 'ram') throw Error(man.who.name);
        expect(k.work.brace).toBe(f.knocks.includes(t));
        const pose = workPose(figure, k.work), body = torsoAt(FRAMES[figure.look.build], pose);
        const grip = spotFor(f.mid, man).x + shift;
        expect(k.x + body.nearShoulder[0] + pose.near[0]).toBeCloseTo(grip - 4);
        expect(k.x + body.farShoulder[0] + pose.far[0]).toBeCloseTo(grip + 8);
      });
    }
    const breach = filmFor(f.after, stormBeat(f.after, null)), [first, last] = breach.knocks;
    expect(gateAt(breach, first! - 1)).toBe(f.after.gate);
    expect(gateAt(breach, first!)).toBeGreaterThan(f.after.gate);
    expect(gateAt(breach, last! - 1)).toBeLessThan(1);
    expect(gateAt(breach, last!)).toBe(1);
    const idle = beatTwo('aaaaa');
    expect(idle.knocks).toHaveLength(0);
    expect(ramAt(idle, idle.swingFrom + KNOCK.back)).toBe(0);
  });

  it('alternates a planted hand and opposite boot, and only pitches a ladder without a successful crest', () => {
    const figure = figures.torra!;
    for (const rung of [2.25, 2.75, 3.25, 3.75]) {
      const step = Math.floor(rung), feet = climbing(rung), pose = workPose(figure, { kind: 'climb', rung });
      const body = torsoAt(FRAMES[figure.look.build], pose);
      const hand = step % 2 ? body.nearShoulder[1] + pose.near[1] : body.farShoulder[1] + pose.far[1];
      const boot = step % 2 ? pose.farFoot : pose.nearFoot;
      expect(feet.y - feet.h + hand).toBeCloseTo(rungAt(step + 4).y);
      expect(feet.y - feet.h + boot.y).toBeCloseTo(rungAt(step).y);
    }
    const f = beatTwo('bbfff'), push = f.hits.find((x) => x.blow.kind === 'shove')!;
    const i = f.mid.findIndex((k) => k.who.id === push.blow.on);
    expect(manAt(f, i, push.at - 1).work?.kind).toBe('climb');
    expect(manAt(f, i, push.at).down).not.toBeNull();
    expect(ladderTilt(f, push.at)).toBeCloseTo(0);
    expect(ladderTilt(f, push.at + 420)).toBeLessThan(0);
    expect(manAt(f, i, f.swingFrom).x).toBeLessThan(CASTLE.left);
    const next = filmFor(f.after, stormBeat(f.after, null));
    const over = next.beat.moves.find((m) => m.from === 'ladder' && m.to === 'yard')!;
    expect(ladderTilt(next, push.at + 420)).toBe(0);
    expect(manAt(next, next.mid.findIndex((k) => k.who.id === over.id), next.swingFrom).x).toBeGreaterThan(CASTLE.right);
    const open = { ...f.after, gate: 1 }, through = filmFor(open, stormBeat(open, null));
    const walk = through.beat.moves.find((m) => m.from === 'ladder')!;
    expect(manAt(through, through.mid.findIndex((k) => k.who.id === walk.id), (through.runFrom + through.swingFrom) / 2).h).toBe(0);
  });

  it('hands the missile from the full draw or throwing hand straight to the flight', () => {
    const start = siegeFor(raid('rrbaf')), f = filmFor(start, stormBeat(start, null));
    for (const kind of ['arrow', 'thrown']) {
      const hit = f.hits.find((x) => x.blow.kind === kind)!, at = releasedAt(hit);
      const i = f.mid.findIndex((k) => k.who.id === hit.blow.by), k = manAt(f, i, at - 0.01);
      const figure = figures[k.man.who.id]!, house = HOUSE[k.man.camp];
      const [x, y] = flight(f, hit, figure, house)(0);
      if (hit.missile) expect(k.work).toMatchObject({ kind: 'throw', frame: 3, held: hit.missile });
      else expect(k.bow).toEqual({ draw: DRAWN, nocked: true });
      const [dx, dy] = hit.missile ? kitchenHand(3) : bowPose(figure, { house, draw: DRAWN, aim: AIM, action: 'draw', nocked: true }).tip;
      expect([x, y]).toEqual([k.x + k.dir * dx, k.y - k.h + dy]);
      expect(flyingAt(f, at)).toContainEqual({ hit, p: 0 });
      expect(flyingAt(f, hit.at).some((m) => m.hit === hit)).toBe(false);
    }
  });

  it('shows every thrower and archer at the point of release', () => {
    for (const f of all) for (const hit of f.hits) {
      if (hit.blow.kind !== 'arrow' && !hit.missile) continue;
      const i = f.mid.findIndex((k) => k.who.id === hit.blow.by), k = manAt(f, i, releasedAt(hit) - 0.01);
      if (hit.missile) expect(k.work).toMatchObject({ kind: 'throw', frame: 3, held: hit.missile });
      else expect(k.bow).toEqual({ draw: DRAWN, nocked: true });
    }
  });

  it('distracts the wall without a throw, and never reacts to a late hit twice', () => {
    const f = beatTwo('rrbaf', 'duck');
    expect(f.hits.some((x) => x.missile || x.blow.kind === 'shove')).toBe(false);
    expect(manAt(f, f.mid.findIndex((k) => k.at === 'wall'), f.swingFrom).work?.kind).toBe('duck');
    const battle = all.find((x) => x.hits.some((h) => h.late))!, late = battle.hits.find((h) => h.late)!;
    const i = battle.mid.findIndex((k) => k.who.id === late.blow.on);
    const without = { ...battle, hits: battle.hits.filter((x) => x !== late) };
    expect(manAt(battle, i, late.at + 10)).toEqual(manAt(without, i, late.at + 10));
    expect(shoutoutsAt(battle, late.at + 10)).toEqual(shoutoutsAt(without, late.at + 10));
  });
});
