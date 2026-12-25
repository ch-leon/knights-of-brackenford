// src/knights/village/land.ts — who owns each tile, where each door is, and how to walk there.
import { building } from '../../art/knights/village/catalogue';
import { findPath, nearestWalkable, WalkGrid } from '../../world/path';
import { TRADES, VILLAGE } from './tuning';
import type { Cell, Land, Placed } from './types';

/** A road in the town. The lanes out in the country are drawn like one, but the town's rules don't use them. */
export const isRoad = (land: Land, x: number, y: number): boolean => { const c = land.rows[y]?.[x]; return c === '=' || c === '#'; };
/** On the town's own ground: its grass and its roads. Nothing is built or trodden outside it. */
export const onLand = (land: Land, x: number, y: number): boolean => { const c = land.rows[y]?.[x]; return c === '.' || c === '=' || c === '#'; };

/** The smallest box with all of the town's ground in it, so that nothing here has to look over the whole country. */
interface Box { x0: number; y0: number; x1: number; y1: number }
const boxes = new WeakMap<Land, Box>();
export function townBox(land: Land): Box {
  let b = boxes.get(land);
  if (!b) {
    b = { x0: land.w, y0: land.h, x1: 0, y1: 0 };
    for (let y = 0; y < land.h; y++) for (let x = 0; x < land.w; x++) if (onLand(land, x, y)) { b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x + 1); b.y1 = Math.max(b.y1, y + 1); }
    boxes.set(land, b);
  }
  return b;
}

export function footprint(p: Pick<Placed, 'id' | 'gx' | 'gy'>): Cell[] {
  const { w, h } = building(p.id), out: Cell[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.push({ x: p.gx + x, y: p.gy + y });
  return out;
}

/** Everything worked out from where the buildings stand. */
export interface Plan {
  /** Roads and footpaths: where people walk. */
  grid: WalkGrid;
  /** The tile someone stands on to go in, for each building that has a way in. */
  doors: ReadonlyMap<number, Cell>;
  /** Trodden grass between the road and a door. */
  footpaths: readonly Cell[];
  /** Buildings people should be able to visit but can't reach. */
  cutOff: readonly number[];
}

/** Tiles round a footprint, front first (doors are painted on the south side), the middle of each side first. */
function doorsteps(p: Placed): Cell[] {
  const { w, h } = building(p.id);
  const along = (n: number): number[] => Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2) || a - b);
  return [
    ...along(w).map((i) => ({ x: p.gx + i, y: p.gy + h })), ...along(h).map((i) => ({ x: p.gx + w, y: p.gy + i })),
    ...along(h).map((i) => ({ x: p.gx - 1, y: p.gy + i })), ...along(w).map((i) => ({ x: p.gx + i, y: p.gy - 1 })),
  ];
}

const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Only the keep and buildings with places need a way in; a statue can go behind the barracks. */
const needsDoor = (p: Placed): boolean => p.id === 'keep' || TRADES[p.id].places > 0;

const shutGrid = (w: number, h: number): WalkGrid => { const g = new WalkGrid(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g.setBlocked(x, y, true); return g; };

export function makePlan(land: Land, buildings: readonly Placed[]): Plan {
  const { w, h } = land, { x0, y0, x1, y1 } = townBox(land), at = (x: number, y: number): number => y * w + x;
  const built = new Set<number>();
  for (const p of buildings) for (const c of footprint(p)) built.add(at(c.x, c.y));
  // How many tiles of grass lie between each open tile and the nearest road, and the way back to it.
  const far = new Map<number, number>(), back = new Map<number, number>(), queue: number[] = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (isRoad(land, x, y) && !built.has(at(x, y))) { far.set(at(x, y), 0); queue.push(at(x, y)); }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], x = i % w, y = Math.floor(i / w), d = far.get(i)! + 1;
    if (d > VILLAGE.maxFootpath) continue;
    for (const [dx, dy] of STEPS) {
      const n = at(x + dx, y + dy);
      if (!onLand(land, x + dx, y + dy) || built.has(n) || far.has(n)) continue;
      far.set(n, d); back.set(n, i); queue.push(n);
    }
  }
  const grid = shutGrid(w, h);
  for (const [i, d] of far) if (d === 0) grid.setBlocked(i % w, Math.floor(i / w), false);
  const doors = new Map<number, Cell>(), footpaths: Cell[] = [], cutOff: number[] = [];
  for (const p of buildings) {
    let door: Cell | null = null, best = Infinity;
    for (const c of doorsteps(p)) {
      const d = onLand(land, c.x, c.y) ? far.get(at(c.x, c.y)) : undefined;
      if (d !== undefined && d < best) { door = c; best = d; }
    }
    if (!needsDoor(p)) continue;
    if (!door) { cutOff.push(p.uid); continue; }
    doors.set(p.uid, door);
    for (let i = at(door.x, door.y); far.get(i)! > 0; i = back.get(i)!) {
      const x = i % w, y = Math.floor(i / w);
      if (!grid.isWalkable(x, y)) { grid.setBlocked(x, y, false); footpaths.push({ x, y }); }
    }
  }
  return { grid, doors, footpaths, cutOff };
}

const plans = new WeakMap<readonly Placed[], { land: Land; plan: Plan }>();
/** The plan for a village as it stands, worked out once per layout. */
export function planOf(v: { land: Land; buildings: readonly Placed[] }): Plan {
  const kept = plans.get(v.buildings);
  if (kept && kept.land === v.land) return kept.plan;
  const plan = makePlan(v.land, v.buildings);
  plans.set(v.buildings, { land: v.land, plan });
  return plan;
}

/** Tiles to cross from a spot to a tile, both ends included, or null if there is no way. */
export function routeTo(plan: Plan, from: Cell, to: Cell): Cell[] | null {
  const start = nearestWalkable(plan.grid, { x: Math.round(from.x), y: Math.round(from.y) });
  if (!start) return null;
  if (start.x === to.x && start.y === to.y) return [start];
  const path = findPath(plan.grid, start, to);
  return path.length ? [start, ...path] : null;
}
