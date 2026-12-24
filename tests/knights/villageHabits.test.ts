// What traits make knights do about the village: seen, but never felt by the rules.
import { describe, expect, it } from 'vitest';
import { building, groundAt } from '../../src/art/knights';
import { trait } from '../../src/knights/people/traits';
import { advance, type Village } from '../../src/knights/village';
import { personOf } from '../../src/labs/knights/folk';
import { Cast, type Actor } from '../../src/labs/knights/villageCast';
import { CROSSROADS, FEAR, Habits, HABITS, NAP, Trail, type Follower, type Habit, type Mark } from '../../src/labs/knights/villageHabits';
import { startTown } from '../../src/labs/knights/villageStart';

const FRAME = 1000 / 60;
const covered = (v: Village, gx: number, gy: number): boolean => v.buildings.some((p) => { const { w, h } = building(p.id); return gx > p.gx && gy > p.gy && gx < p.gx + w && gy < p.gy + h; });
/** Coming out of a yard, everybody slides from their spot to the gate. That is not what these are about. */
function settled(): (a: Actor, ms: number) => boolean {
  const busy = new Map<string, number>();
  return (a, ms) => { if (a.at !== null || a.indoors) busy.set(a.id, ms); return ms - (busy.get(a.id) ?? -Infinity) > 700; };
}
interface Seen { v: Village; actors: readonly Actor[]; followers: Follower[]; marks: Mark[]; ms: number }

/** Two minutes of village at 60 frames a second, with everyone given the same traits. */
function watch(traits: readonly Habit[], look: (s: Seen) => void, { seconds = 120, goose = CROSSROADS, seed = 3 } = {}): Village {
  const v = startTown('full', seed), cast = new Cast(), habits = new Habits(() => traits);
  let steps = 0;
  for (let ms = 0; ms < seconds * 1000; ms += FRAME) {
    const due = Math.floor(ms / 100); if (due > steps) { advance(v, due - steps); steps = due; }
    habits.begin({ ms, dt: FRAME, geese: traits.includes('geese') ? [goose] : [], clear: (x, y) => x > 0 && y > 0 && x < v.land.w && y < v.land.h && !covered(v, x, y) });
    cast.follow(v, ms, FRAME, habits);
    look({ v, actors: cast.actors, followers: habits.followers(cast.actors), marks: habits.marks(cast.actors), ms });
  }
  return v;
}

describe('habits', () => {
  it('belong to real traits, and the lab has somebody with each', () => {
    const folk = startTown('small', 4, 'quirks').residents.map((r) => personOf(r.id)!);
    Object.keys(HABITS).forEach((h, i) => { expect(trait(h).id).toBe(h); expect(folk[i]!.traits).toContain(h); });
  });
  it('change nothing in the rules', () => {
    const plain = startTown('full', 3); advance(plain, 599);
    expect(watch(Object.keys(HABITS) as Habit[], () => {}, { seconds: 60 })).toEqual(plain);
  });
  it('leave everyone else exactly as they were', () => {
    const a: string[] = [], b: string[] = [], v = startTown('full', 3), cast = new Cast();
    watch([], ({ actors, followers, marks, ms }) => { expect(followers.length + marks.length).toBe(0); if (Math.round(ms) % 50 === 0) a.push(JSON.stringify(actors.map((k) => [k.gx, k.gy, k.state, k.frame]))); }, { seconds: 20 });
    let steps = 0;
    for (let ms = 0; ms < 20000; ms += FRAME) { const due = Math.floor(ms / 100); if (due > steps) { advance(v, due - steps); steps = due; } cast.follow(v, ms, FRAME); if (Math.round(ms) % 50 === 0) b.push(JSON.stringify(cast.actors.map((k) => [k.gx, k.gy, k.state, k.frame]))); }
    expect(a).toEqual(b);
  });
});

describe('Afraid of Geese', () => {
  it('goes round the goose, not past it, and through no walls', () => {
    let near = Infinity, close = 0, bangs = 0; const free = settled();
    watch(['geese'], ({ v, actors, marks, ms }) => {
      bangs += marks.filter((m) => m.kind === 'bang').length;
      for (const a of actors) if (free(a, ms)) {
        const d = Math.hypot(a.gx - CROSSROADS.gx, a.gy - CROSSROADS.gy); near = Math.min(near, d); if (d < FEAR) close++;
        if (d < FEAR) expect(covered(v, a.gx, a.gy)).toBe(false);
      }
    }, { seconds: 240 });
    expect(close).toBeGreaterThan(200); expect(bangs).toBeGreaterThan(20); expect(near).toBeGreaterThan(0.6);
  });
  it('never jumps while going round', () => {
    const last = new Map<string, Actor>(), free = settled(); let most = 0;
    watch(['geese'], ({ actors, ms }) => { for (const a of actors) { const l = last.get(a.id); if (free(a, ms) && l) most = Math.max(most, Math.hypot(a.gx - l.gx, a.gy - l.gy)); last.set(a.id, { ...a }); } }, { seconds: 240 });
    expect(most).toBeLessThan(0.35);
  });
  it('meets it on the road, where nothing can be built', () => { expect(groundAt(Math.floor(CROSSROADS.gx), Math.floor(CROSSROADS.gy))).not.toBe('grass'); });
});

describe('hangers-on', () => {
  it('keep up on their leader’s own path, out of every building', () => {
    let inside = 0, seen = 0, lagging = 0;
    watch(['carrot-pockets', 'mother-hen'], ({ v, actors, followers, ms }) => {
      for (const f of followers) {
        const a = actors.find((k) => k.id === f.of)!; seen++;
        if (covered(v, f.gx, f.gy)) inside++;
        if (ms > 3000 && a.at === null && Math.hypot(f.gx - a.gx, f.gy - a.gy) > 3.2) lagging++;
      }
    });
    expect(seen).toBeGreaterThan(10000); expect(inside / seen).toBeLessThan(0.01); expect(lagging / seen).toBeLessThan(0.01);
  });
  it('are three chicks for a Mother Hen, and a horse until it is wanted for the tilt', () => {
    watch(['mother-hen'], ({ actors, followers }) => expect(followers.length).toBe(actors.length * 3), { seconds: 5 });
    let ridden = 0;
    watch(['carrot-pockets'], ({ actors, followers }) => { const riding = actors.filter((a) => a.mode === 'mounted').length; ridden += riding; expect(followers.length).toBe(actors.length - riding); });
    expect(ridden).toBeGreaterThan(0);
  });
  it('stay out of the way of a parade', () => {
    const v = startTown('full', 3), cast = new Cast(), habits = new Habits(() => ['mother-hen', 'sunny']);
    cast.follow(v, 0, FRAME, habits); const away = new Set([cast.actors[0]!.id]);
    expect(habits.followers(cast.actors, away).some((f) => away.has(f.of))).toBe(false);
    expect(habits.marks(cast.actors, away).length).toBeLessThan(habits.marks(cast.actors).length);
  });
});

describe('the rest of them', () => {
  it('Heavy Sleeper sleeps through the first part of a visit, then gets on with it', () => {
    let naps = 0, work = 0;
    watch(['heavy-sleeper'], ({ v, actors, marks }) => {
      for (const a of actors) {
        const d = v.residents.find((r) => r.id === a.id)!.doing;
        if (a.indoors || d.kind !== 'use') { expect(a.asleep).toBeFalsy(); continue; }
        const done = 1 - d.left / d.total; if (a.state !== 'walk' && Math.abs(done - NAP) > 1e-6) expect(a.asleep).toBe(done < NAP);
        if (a.asleep) { naps++; expect(a.state).toBe('idle'); } else if (a.state !== 'idle') work++;
      }
      expect(marks.every((m) => m.kind === 'z')).toBe(true);
    });
    expect(naps).toBeGreaterThan(500); expect(work).toBeGreaterThan(200);
  });
  it('Holds the Map Upside Down sets off wrong, thinks about it, and still gets there', () => {
    const lost = new Set<string>(); let arrived = 0, puzzled = 0, jump = 0; const last = new Map<string, Actor>(), free = settled();
    watch(['no-direction'], ({ v, actors, marks, ms }) => {
      for (const m of marks) { expect(m.kind).toBe('query'); puzzled++; }
      for (const a of actors) {
        const r = v.residents.find((k) => k.id === a.id)!, off = Math.hypot(a.gx - r.x - 0.5, a.gy - r.y - 0.5);
        if (r.doing.kind === 'walk' && off > 1.5) lost.add(a.id);
        if (lost.has(a.id) && r.doing.kind === 'walk' && off < 0.4) arrived++;
        const l = last.get(a.id); if (free(a, ms) && l) jump = Math.max(jump, Math.hypot(a.gx - l.gx, a.gy - l.gy)); last.set(a.id, { ...a });
      }
    });
    expect(lost.size).toBeGreaterThan(4); expect(puzzled).toBeGreaterThan(100); expect(arrived).toBeGreaterThan(100); expect(jump).toBeLessThan(0.5);
  });
  it('Always Whistling whistles, but not in their sleep', () => {
    watch(['sunny', 'heavy-sleeper'], ({ actors, marks }) => { const awake = actors.filter((a) => !a.indoors && !a.asleep).length; expect(marks.filter((m) => m.kind === 'note').length).toBe(awake * 2); }, { seconds: 30 });
  });
  it('a trail gives back the path it was given', () => {
    const t = new Trail({ gx: 0, gy: 0 }, { gx: 2, gy: 0 }, { gx: 2, gy: 1 });
    expect(t.end).toBe(3); expect(t.at(1)).toEqual({ gx: 1, gy: 0, right: true }); expect(t.at(2.5)).toEqual({ gx: 2, gy: 0.5, right: false });
  });
});
