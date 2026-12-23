// src/knights/village/life.ts — a village's time passing: knights pick a building, walk to it, use
// it and leave with something. Same village and same number of steps, same result, every time.
import type { BuildingId } from '../../art/knights/village/catalogue';
import { STAT_IDS, type StatId } from '../../art/knights/roster';
import { makeRng, type Rng } from '../../utils/rng';
import { offerOf, type Offer } from './bonuses';
import { planOf, routeTo, type Plan } from './land';
import { CHOICE, VILLAGE } from './tuning';
import type { Cell, Gains, Land, Placed, Resident, Stats, Village, VillageEvent } from './types';

export interface Start {
  land: Land;
  buildings: readonly { id: BuildingId; gx: number; gy: number }[];
  residents: readonly { id: string; stats: Readonly<Stats> }[];
  seed: number;
  coins?: number;
}

const seconds = (s: number): number => Math.max(1, Math.round(s * VILLAGE.ticksPerSecond));

export function newVillage(s: Start): Village {
  const rng = makeRng(s.seed);
  const v: Village = {
    tick: 0, rng: 0, coins: s.coins ?? VILLAGE.startCoins, land: s.land,
    buildings: s.buildings.map((p, i): Placed => ({ uid: i + 1, id: p.id, gx: p.gx, gy: p.gy })), nextUid: s.buildings.length + 1,
    residents: [], today: { coins: 0, stats: 0 },
  };
  const { grid } = planOf(v), roads: Cell[] = [];
  for (let y = 0; y < s.land.h; y++) for (let x = 0; x < s.land.w; x++) if (grid.isWalkable(x, y)) roads.push({ x, y });
  v.residents = s.residents.map((r): Resident => ({
    id: r.id, ...(roads.length ? rng.pick(roads) : { x: 0, y: 0 }), stats: { ...r.stats }, practice: {}, lessons: 0, energy: rng.int(55, 100),
    doing: { kind: 'idle', left: rng.int(1, seconds(CHOICE.pause[1])) }, last: null,
  }));
  v.rng = rng.state();
  return v;
}

/** Steps in a day. */
export const DAY = VILLAGE.daySeconds * VILLAGE.ticksPerSecond;
/** The first day is day 1. */
export const dayOf = (v: Pick<Village, 'tick'>): number => Math.floor(v.tick / DAY) + 1;
/** How much of today has gone, from 0 to 1. */
export const dayPart = (v: Pick<Village, 'tick'>): number => (v.tick % DAY) / DAY;

/** Who is in a building, and who is on the way with a place held for them. */
export function visitorsOf(v: Village, uid: number): { inside: Resident[]; coming: Resident[] } {
  return {
    inside: v.residents.filter((r) => r.doing.kind === 'use' && r.doing.at === uid),
    coming: v.residents.filter((r) => r.doing.kind === 'walk' && r.doing.to === uid),
  };
}

const roomIn = (r: Resident, s: StatId): number => (r.ceilings?.[s] ?? VILLAGE.statCap) - r.stats[s];
/** How much more they can take in before dawn, in lessons. */
const appetite = (r: Resident): number => Math.max(0, VILLAGE.lessonsPerDay * (r.pace ?? 1) - r.lessons);

/** How likely this knight is to pick a building, before how busy or far away it is. */
function pull(r: Resident, o: Offer): number {
  const { rest, lessons } = o.gives, tired = Math.max(0, 1 - r.energy / CHOICE.tiredBelow);
  if (rest && !o.tires && 100 - r.energy < CHOICE.restLeast) return 0;
  if (rest && !o.tires) return o.appeal * (CHOICE.restWhenFresh + (CHOICE.restWhenTired - CHOICE.restWhenFresh) * tired) * Math.min(1, 0.4 + rest / 100) * Math.min(1, (100 - r.energy) / CHOICE.restRoom);
  if (r.energy < o.tires) return 0;
  const trains = Object.keys(lessons ?? {}) as StatId[], room = appetite(r) > 0 ? trains.filter((s) => roomIn(r, s) > 0) : [];
  if (trains.length && !room.length) return 0;
  const lean = room.length ? CHOICE.leanBase + Math.max(...room.map((s) => r.stats[s])) / CHOICE.leanPer : 1;
  return o.appeal * lean * (CHOICE.workWhenTired + (1 - CHOICE.workWhenTired) * (r.energy / 100));
}

/** Send somebody to a building by name, whatever they were doing. False if they can't get there or it is full. */
export function headTo(v: Village, id: string, uid: number): boolean {
  const r = v.residents.find((k) => k.id === id), plan = planOf(v), door = plan.doors.get(uid);
  if (!r || !door || r.doing.kind === 'use' && r.doing.at === uid) return false;
  const { inside, coming } = visitorsOf(v, uid), route = routeTo(plan, r, door);
  if (!route || inside.length + coming.filter((k) => k !== r).length >= offerOf(v, uid).places) return false;
  r.doing = { kind: 'walk', to: uid, route };
  return true;
}

function choose(v: Village, plan: Plan, r: Resident, rng: Rng): void {
  const open: { uid: number; weight: number }[] = [];
  for (const p of v.buildings) {
    const door = plan.doors.get(p.uid), o = offerOf(v, p.uid);
    if (!door || !o.places) continue;
    const { inside, coming } = visitorsOf(v, p.uid);
    if (inside.length + coming.length >= o.places) continue;
    const far = Math.abs(door.x - r.x) + Math.abs(door.y - r.y);
    const weight = pull(r, o) * (CHOICE.halfAt / (CHOICE.halfAt + far)) * (r.last === p.uid ? CHOICE.again : 1);
    if (weight > 0) open.push({ uid: p.uid, weight });
  }
  while (open.length) {
    let at = rng.next() * open.reduce((n, o) => n + o.weight, 0), i = 0;
    while (i < open.length - 1 && (at -= open[i].weight) >= 0) i++;
    const [{ uid }] = open.splice(i, 1), route = routeTo(plan, r, plan.doors.get(uid)!);
    if (route) { r.doing = { kind: 'walk', to: uid, route }; return; }
  }
  // Nowhere to go: stretch the legs as far as some other door, or stay put.
  const doors = [...plan.doors.values()], route = doors.length ? routeTo(plan, r, rng.pick(doors)) : null;
  r.doing = route ? { kind: 'walk', to: null, route } : pause(rng);
}

const pause = (rng: Rng): Resident['doing'] => ({ kind: 'idle', left: rng.int(seconds(CHOICE.pause[0]), seconds(CHOICE.pause[1])) });

/** Hand over a visit's gains. Returns what was really gained: no lessons past a ceiling or the day's limit, and energy stops at 100. */
function collect(v: Village, r: Resident, o: Offer): Gains {
  const got: Gains = {}, stats: Partial<Stats> = {}, lessons: Partial<Stats> = {};
  for (const s of STAT_IDS) {
    const taken = roomIn(r, s) > 0 ? Math.min((o.gives.lessons?.[s] ?? 0) * (r.pace ?? 1), appetite(r)) : 0;
    if (taken <= 0) continue;
    const practice = (r.practice[s] ?? 0) + taken, points = Math.min(Math.floor(practice / VILLAGE.lessonsPerPoint + 1e-9), roomIn(r, s));
    lessons[s] = taken; r.lessons += taken;
    // At the ceiling there is nothing left to practise for.
    r.practice[s] = points === roomIn(r, s) ? 0 : Math.max(0, practice - points * VILLAGE.lessonsPerPoint);
    if (points) { stats[s] = points; r.stats[s] += points; v.today.stats += points; }
  }
  if (Object.keys(lessons).length) got.lessons = lessons;
  if (Object.keys(stats).length) got.stats = stats;
  if (o.gives.coins) { got.coins = o.gives.coins; v.coins += o.gives.coins; v.today.coins += o.gives.coins; }
  const energy = Math.max(0, Math.min(100, r.energy - o.tires + (o.gives.rest ?? 0)));
  if (o.gives.rest && energy > r.energy) got.rest = energy - r.energy;
  r.energy = energy;
  return got;
}

function walk(r: Resident, route: Cell[]): boolean {
  let left = (VILLAGE.walkBase + VILLAGE.walkPerSpeed * r.stats.speed) / VILLAGE.ticksPerSecond;
  while (route.length && left > 0) {
    const to = route[0], dx = to.x - r.x, dy = to.y - r.y, d = Math.hypot(dx, dy);
    if (d <= left) { r.x = to.x; r.y = to.y; left -= d; route.shift(); } else { r.x += (dx / d) * left; r.y += (dy / d) * left; left = 0; }
  }
  return route.length === 0;
}

/** One step: a tenth of a second at 1×. Changes the village and says what happened. */
export function tick(v: Village): VillageEvent[] {
  const events: VillageEvent[] = [], rng = makeRng(v.rng), plan = planOf(v);
  v.tick++;
  for (const r of v.residents) {
    const d = r.doing;
    if (d.kind === 'idle') {
      if (--d.left > 0) continue;
      r.energy = Math.min(100, r.energy + CHOICE.pauseRest);
      choose(v, plan, r, rng);
    } else if (d.kind === 'walk') {
      if (!walk(r, d.route)) continue;
      if (d.to === null) { r.doing = pause(rng); continue; }
      const o = offerOf(v, d.to);
      // A place was held for them, but a banner may have come down since.
      if (visitorsOf(v, d.to).inside.length >= o.places) { r.doing = pause(rng); events.push({ kind: 'full', resident: r.id, building: d.to }); continue; }
      const total = seconds(o.seconds);
      r.doing = { kind: 'use', at: d.to, left: total, total }; events.push({ kind: 'arrive', resident: r.id, building: d.to });
    } else if (--d.left <= 0) {
      events.push({ kind: 'leave', resident: r.id, building: d.at, gains: collect(v, r, offerOf(v, d.at)) });
      r.last = d.at; r.doing = pause(rng);
    }
  }
  if (v.tick % DAY === 0) {
    events.push({ kind: 'dawn', day: dayOf(v), coins: VILLAGE.dawnCoins, yesterday: v.today });
    v.coins += VILLAGE.dawnCoins; v.today = { coins: 0, stats: 0 };
    for (const r of v.residents) r.lessons = 0;
  }
  v.rng = rng.state();
  return events;
}

export function advance(v: Village, ticks: number): VillageEvent[] {
  const out: VillageEvent[] = [];
  for (let i = 0; i < ticks; i++) out.push(...tick(v));
  return out;
}
