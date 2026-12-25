// src/labs/knights/villageHabits.ts — what a knight's traits make them do about the village. For show only: the
// rules never ask, so nobody trains, earns or arrives any differently. Nothing here is saved.
//
// Most of it is one trick: a follower keeps to the path its leader took, so nothing cuts through a building.
import { inTown } from '../../art/knights/village/layout';
import type { Village } from '../../knights/village';
import type { Actor, Manner } from './villageCast';

/** Traits that do something here, and what to look for. */
export const HABITS = {
  geese: 'goes a long way round any goose', 'carrot-pockets': 'is followed by a horse', 'mother-hen': 'has three chicks in tow',
  'heavy-sleeper': 'nods off at training', sunny: 'whistles about the place', 'no-direction': 'sets off the wrong way',
} as const;
export type Habit = keyof typeof HABITS;

interface Point { gx: number; gy: number }
type Resident = Village['residents'][number];
/** What the village looks like just now. */
export interface Scene {
  ms: number; dt: number;
  geese: readonly Point[];
  /** Whether a point is on the map with no building on it. */
  clear(gx: number, gy: number): boolean;
}
export interface Follower extends Point { kind: 'horse' | 'chick'; /** Whose. */ of: string; right: boolean; moving: boolean; n: number }
/** A little sign over somebody's head, in pixels from their feet. */
export interface Mark extends Point { kind: 'bang' | 'query' | 'note' | 'z'; dx: number; up: number; alpha: number; n: number }

/** Tiles from a goose at which the worrying starts, and the closest they will go if there is room. */
export const FEAR = 1.8, BERTH = 1.15;
/** The road is this far across from its middle, so there is always at least this much room. */
const ROAD = 0.45;
/** Tiles a second. A knight walks at about one and a half. */
const EDGING = 3, HURRY = 3.4, SCAMPER = 3.6;
/** How much of a visit is slept through. */
export const NAP = 0.55;
/** The wrong way, then a look at the map, in milliseconds. */
const ASTRAY_MS = 750, PUZZLED_MS = 700;
/** Tiles still to go before it is worth getting lost. */
const LOST_FROM = 5;
/** Where the goose waits when there isn't one already: the crossroads, so everybody has to pass it. */
export const CROSSROADS: Point = inTown({ gx: 8.5, gy: 9.5 });
const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

/** The path somebody has taken, measured along the ground. */
export class Trail {
  private readonly points: (Point & { s: number })[] = [];
  constructor(...from: Point[]) { for (const p of from) this.add(p); }
  get start(): number { return this.points[0]?.s ?? 0; }
  get end(): number { return this.points[this.points.length - 1]?.s ?? 0; }
  get last(): Point | undefined { return this.points[this.points.length - 1]; }
  add({ gx, gy }: Point): void {
    const l = this.points[this.points.length - 1], d = l ? Math.hypot(gx - l.gx, gy - l.gy) : 0;
    if (l && d < 0.05) return;
    this.points.push({ gx, gy, s: (l?.s ?? 0) + d });
    if (this.points.length > 400) this.points.shift();
  }
  at(s: number): Point & { right: boolean } {
    const p = this.points;
    let i = p.length - 1;
    while (i > 1 && p[i - 1]!.s > s) i--;
    const b = p[Math.max(0, i)]!, a = p[Math.max(0, i - 1)]!, t = b.s > a.s ? Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))) : 1;
    return { gx: a.gx + (b.gx - a.gx) * t, gy: a.gy + (b.gy - a.gy) * t, right: b.gx - a.gx >= b.gy - a.gy };
  }
}

/** Somebody on a trail, a fixed way behind its end. */
class Tail {
  moving = false;
  constructor(readonly gap: number, public s: number) {}
  step(trail: Trail, dt: number, most: number): void {
    const goal = Math.max(trail.start, trail.end - this.gap), far = goal - this.s;
    // Wait until there is something to catch up, then close it completely, so nobody shuffles on the spot.
    this.moving = this.moving ? far > 0.03 : far > 0.2;
    if (this.moving) this.s += Math.min(far, (dt / 1000) * Math.min(most, 0.6 + far * 4));
    this.s = Math.max(this.s, trail.start);
  }
}

interface Train { trail: Trail; tails: { kind: Follower['kind']; tail: Tail; n: number }[] }
interface Fright { angle: number; turn: 1 | -1; since: number }
interface Astray { since: number; from: Point; wrong: Point; trail: Trail; tail: Tail }

export class Habits implements Manner {
  private scene: Scene = { ms: 0, dt: 0, geese: [], clear: () => true };
  private readonly trains = new Map<string, Train>();
  private readonly frights = new Map<string, Fright>();
  private readonly strays = new Map<string, Astray>();
  /** Who was walking last time, to notice them setting off. */
  private readonly walking = new Map<string, boolean>();
  /** `traits` says what each resident is like. */
  constructor(private readonly traits: (id: string) => readonly string[]) {}

  has(id: string, h: Habit): boolean { return this.traits(id).includes(h); }
  /** A new moment. */
  begin(scene: Scene): void { this.scene = scene; }
  /** Another village: nobody was anywhere. */
  forget(): void { for (const m of [this.trains, this.frights, this.strays, this.walking]) m.clear(); }

  // ── Where they really go ─────────────────────────────────────────────────
  /** Fast asleep, for the first part of a visit. */
  asleep(r: Resident): boolean { return r.doing.kind === 'use' && this.has(r.id, 'heavy-sleeper') && r.doing.left > r.doing.total * (1 - NAP); }

  /** Where someone between buildings is seen, given where the rules have them. */
  walk(r: Resident, to: Point): Point & { halt: boolean } {
    const lost = this.has(r.id, 'no-direction') ? this.astray(r, to) : null, at = lost ?? to;
    return { ...(this.has(r.id, 'geese') ? this.berth(r.id, at) : at), halt: lost?.halt ?? false };
  }

  /** Off the wrong way, a look at the map, then back along their own footsteps at a run. */
  private astray(r: Resident, to: Point): (Point & { halt: boolean }) | null {
    const { ms, dt, clear } = this.scene, set = r.doing.kind === 'walk' && this.walking.get(r.id) === false;
    this.walking.set(r.id, r.doing.kind === 'walk');
    if (r.doing.kind !== 'walk') { this.strays.delete(r.id); return null; }
    if (set && r.doing.route.length >= LOST_FROM) {
      const ahead = r.doing.route.find((c) => Math.hypot(c.x - r.x, c.y - r.y) > 0.4)!, dx = ahead.x - r.x, dy = ahead.y - r.y;
      // As wrong as there is room to be.
      const [way] = SIDES.filter(([x, y]) => x * dx + y * dy < 0.1 && clear(to.gx + x, to.gy + y)).sort((a, b) => a[0] * dx + a[1] * dy - b[0] * dx - b[1] * dy);
      if (way) { const wrong = { gx: to.gx + way[0], gy: to.gy + way[1] }; this.strays.set(r.id, { since: ms, from: to, wrong, trail: new Trail(wrong, to), tail: new Tail(0, 0) }); }
    }
    const s = this.strays.get(r.id);
    if (!s) return null;
    s.trail.add(to);
    const t = ms - s.since;
    if (t < ASTRAY_MS) { const k = t / ASTRAY_MS; return { gx: s.from.gx + (s.wrong.gx - s.from.gx) * k, gy: s.from.gy + (s.wrong.gy - s.from.gy) * k, halt: false }; }
    if (t < ASTRAY_MS + PUZZLED_MS) return { ...s.wrong, halt: true };
    s.tail.step(s.trail, dt, HURRY);
    if (s.trail.end - s.tail.s < 0.1) { this.strays.delete(r.id); return null; }
    return { ...s.trail.at(s.tail.s), halt: false };
  }

  /** Round the goose, never past it: kept at arm's length, and walked about it no faster than they could go. */
  private berth(id: string, to: Point): Point {
    const { geese, ms, dt, clear } = this.scene, far = (g: Point): number => Math.hypot(to.gx - g.gx, to.gy - g.gy);
    const goose = [...geese].sort((a, b) => far(a) - far(b))[0], d = goose ? far(goose) : Infinity, was = this.frights.get(id);
    if (!goose || (d >= FEAR && !was)) return to;
    const real = Math.atan2(to.gy - goose.gy, to.gx - goose.gx), f = was ?? { angle: real, turn: 1, since: ms };
    if (!was) this.frights.set(id, f);
    const radius = d < FEAR ? BERTH + d * (1 - BERTH / FEAR) : d;
    const off = Math.atan2(Math.sin(real - f.angle), Math.cos(real - f.angle));
    // Straight across is as far one way as the other, so carry on the way they were going.
    if (Math.abs(off) < 2.6) f.turn = off < 0 ? -1 : 1;
    const step = Math.min(Math.abs(off), ((dt / 1000) * EDGING) / radius);
    f.angle += step * f.turn;
    if (d >= FEAR && Math.abs(off) - step < 0.05) { this.frights.delete(id); return to; }
    const on = (r: number, by = 0): Point => ({ gx: goose.gx + Math.cos(f.angle + by) * r, gy: goose.gy + Math.sin(f.angle + by) * r });
    // Close in where there are walls, a little before and after them, so no corner is cut.
    let r = radius;
    while (r > ROAD && ![-0.4, -0.2, 0, 0.2, 0.4].every((by) => { const p = on(r + 0.05, by); return clear(p.gx, p.gy); })) r -= 0.05;
    return on(Math.max(ROAD, r));
  }

  // ── Who goes with them ───────────────────────────────────────────────────
  /** Somewhere to have come from, so nobody starts off standing on anybody. */
  private behind(a: Point): Point[] {
    const reach = ([x, y]: (typeof SIDES)[number]): number => { let n = 0; while (n < 4 && this.scene.clear(a.gx + x * (n + 1) * 0.5, a.gy + y * (n + 1) * 0.5)) n++; return n; };
    const way = [...SIDES].sort((p, q) => reach(q) - reach(p))[0]!, n = reach(way) * 0.5;
    return [{ gx: a.gx + way[0] * n, gy: a.gy + way[1] * n }, a];
  }

  /** Everyone's hangers-on, brought up to date. Leaves out whoever `away` has taken off for a parade. */
  followers(actors: readonly Actor[], away: ReadonlySet<string> = new Set()): Follower[] {
    const out: Follower[] = [];
    for (const a of actors) {
      const horse = this.has(a.id, 'carrot-pockets'), chicks = this.has(a.id, 'mother-hen');
      // They wait outside. A yard is no place for a chick.
      const outside = a.at === null && this.scene.clear(a.gx, a.gy);
      if (!horse && !chicks) { this.trains.delete(a.id); continue; }
      let t = this.trains.get(a.id);
      const leap = t?.trail.last && Math.hypot(a.gx - t.trail.last.gx, a.gy - t.trail.last.gy) > 2.5;
      if (!t || (leap && outside)) {
        const trail = new Trail(...this.behind(a)), tail = (gap: number): Tail => new Tail(gap, Math.max(0, trail.end - gap));
        this.trains.set(a.id, t = { trail, tails: [...(chicks ? [0, 1, 2].map((n) => ({ kind: 'chick' as const, tail: tail(0.5 + n * 0.27), n })) : []), ...(horse ? [{ kind: 'horse' as const, tail: tail(chicks ? 1.8 : 1.1), n: 0 }] : [])] });
      }
      if (outside) t.trail.add(a);
      for (const { kind, tail, n } of t.tails) {
        tail.step(t.trail, this.scene.dt, SCAMPER);
        // In the lists they are riding it.
        if (away.has(a.id) || (kind === 'horse' && a.mode === 'mounted')) continue;
        out.push({ kind, of: a.id, n, moving: tail.moving, ...t.trail.at(tail.s) });
      }
    }
    return out;
  }

  /** Whether anybody here minds geese. If so there had better be one. */
  wantsGoose(actors: readonly Actor[]): boolean { return actors.some((a) => this.has(a.id, 'geese')); }

  marks(actors: readonly Actor[], away: ReadonlySet<string> = new Set()): Mark[] {
    const { ms } = this.scene, out: Mark[] = [];
    actors.forEach((a, i) => {
      if (a.indoors || away.has(a.id)) return;
      const at = { gx: a.gx, gy: a.gy }, top = a.mode === 'mounted' ? 42 : 28, fright = this.frights.get(a.id), lost = this.strays.get(a.id);
      const rise = (kind: 'note' | 'z', every: number, count: number): void => {
        for (let n = 0; n < count; n++) {
          const beat = ms / every + i * 0.31 + n / count, t = beat % 1;
          out.push({ ...at, kind, n: Math.floor(beat) + n, dx: 9 + t * 9 + Math.sin(t * 9 + n) * 2, up: top - 6 + t * 18, alpha: Math.min(1, t * 6, (1 - t) * 3) });
        }
      };
      if (a.asleep) rise('z', 2200, 3);
      else if (fright && a.at === null && ms - fright.since < 1100) out.push({ ...at, kind: 'bang', n: 0, dx: 0, up: top + 2, alpha: 1 });
      else if (lost && ms - lost.since > ASTRAY_MS * 0.6 && ms - lost.since < ASTRAY_MS + PUZZLED_MS) out.push({ ...at, kind: 'query', n: 0, dx: 0, up: top + 2, alpha: 1 });
      else if (this.has(a.id, 'sunny')) rise('note', 1900, 2);
    });
    return out;
  }
}
