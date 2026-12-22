// src/art/knights/village/layout.ts — the map: what stands where, what the ground is, and the
// order to draw it in. A set piece for the lab, not a save format.
//
// Projection is the inherited one (src/world/iso.ts gridToScreen). Only the grid's size differs.
import { TILE_H, TILE_W } from '../../../config';
import { noise2 } from '../../pixel';
import { gridToScreen, type Point } from '../../../world/iso';
import { SIDES, type Side } from '../../grounds/tiles';
import { building, type BuildingId } from './catalogue';
import type { DecorId } from './decor';

export const VILLAGE_W = 18;
export const VILLAGE_H = 16;

export type Ground = 'grass' | 'dirt' | 'cobble';

// '=' dirt road, '#' cobbles, '.' grass. One character a tile; gx across, gy down.
const GROUND = [
  '..................',
  '..................',
  '..................',
  '..................',
  '=======####=======',
  '.......####.......',
  '........==........',
  '........=.........',
  '........=.........',
  '==================',
  '........=.........',
  '........=.........',
  '........=.........',
  '........=.........',
  '........=.........',
  '........=.........',
] as const;

export interface Placement { id: BuildingId; gx: number; gy: number }
export const PLACEMENTS: readonly Placement[] = [
  { id: 'keep', gx: 7, gy: 0 },
  { id: 'infirmary', gx: 1, gy: 2 }, { id: 'chapel', gx: 4, gy: 1 },
  { id: 'barracks', gx: 12, gy: 2 }, { id: 'armoury', gx: 15, gy: 2 },
  { id: 'field', gx: 1, gy: 5 }, { id: 'garden', gx: 5, gy: 5 }, { id: 'banner', gx: 7, gy: 6 }, { id: 'statue', gx: 10, gy: 6 },
  { id: 'pellYard', gx: 11, gy: 5 }, { id: 'archeryButts', gx: 14, gy: 5 },
  { id: 'tavern', gx: 1, gy: 7 }, { id: 'messHall', gx: 3, gy: 7 }, { id: 'market', gx: 6, gy: 7 },
  { id: 'smithy', gx: 9, gy: 7 }, { id: 'stables', gx: 12, gy: 7 }, { id: 'fletcher', gx: 15, gy: 7 },
  { id: 'tiltyard', gx: 10, gy: 11 }, { id: 'mill', gx: 1, gy: 11 }, { id: 'field', gx: 4, gy: 11 }, { id: 'sparringRing', gx: 5, gy: 13 },
];

export interface DecorPlacement { id: DecorId; gx: number; gy: number; variant: number }
const spot = (id: DecorId, gx: number, gy: number, variant = 0): DecorPlacement => ({ id, gx, gy, variant });
/** Hand-placed scenery, in tile coordinates; fractions sit things off the grid. */
export const DECOR_PLACEMENTS: readonly DecorPlacement[] = [
  spot('tent', 11.5, 10.6), spot('tentCream', 13.5, 10.6), spot('tent', 15.5, 10.6),
  spot('tentCream', 11.5, 14.9), spot('tent', 14.5, 14.9),
  spot('well', 3.6, 5.8), spot('cart', 3.6, 10.6), spot('cart', 9.5, 10.5), spot('signpost', 7.6, 10.4), spot('signpost', 8.7, 3.99 + 3.3),
  spot('lamp', 6.8, 5.9), spot('lamp', 11.2, 4.95), spot('lamp', 7.7, 8.8), spot('lamp', 0.8, 9.98), spot('lamp', 14.9, 9.98), spot('lamp', 9.3, 12.5),
  spot('oak', 0.5, 0.6, 1), spot('pine', 2.4, 0.5, 2), spot('oak', 3.4, 1.4, 3), spot('bush', 6.4, 1.6, 1), spot('pine', 11.6, 0.6, 1), spot('oak', 13.4, 0.8, 4), spot('oak', 15.6, 0.7, 5), spot('pine', 17.3, 1.4, 6), spot('oak', 17.4, 3.2, 7),
  spot('oak', 0.5, 6.4, 4), spot('bush', 3.5, 6.6, 2), spot('pine', 17.4, 5.6, 3), spot('oak', 17.4, 7.6, 1), spot('bush', 11.5, 8.4, 1), spot('rock', 9.4, 9.0 - 0.3),
  spot('oak', 0.4, 10.6, 7), spot('oak', 0.5, 13.5, 1), spot('pine', 1.5, 14.6, 2), spot('oak', 2.8, 13.8, 3), spot('oak', 3.6, 15.4, 4), spot('pine', 7.4, 12.5, 5), spot('bush', 7.4, 15.3, 3), spot('oak', 9.6, 15.3, 7), spot('pine', 12.9, 15.4, 1), spot('oak', 16.6, 15.2, 5), spot('oak', 17.4, 10.5, 2), spot('rock', 5.4, 15.5), spot('bush', 16.6, 14.5, 2),
];

export function groundAt(gx: number, gy: number): Ground {
  const c = GROUND[gy]?.[gx];
  return c === '=' ? 'dirt' : c === '#' ? 'cobble' : 'grass';
}

const STEP: Readonly<Record<Side, readonly [number, number]>> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
/** Sides of a paved tile that meet something else, and so need a curb or a grass fringe. */
export function groundEdges(gx: number, gy: number): Side[] {
  const here = groundAt(gx, gy);
  if (here === 'grass') return [];
  return SIDES.filter((s) => {
    const next = groundAt(gx + STEP[s][0], gy + STEP[s][1]);
    // Roads run on past the edge of the map, and dirt runs straight up to the cobbles' curb.
    if (gx + STEP[s][0] < 0 || gx + STEP[s][0] >= VILLAGE_W || gy + STEP[s][1] >= VILLAGE_H) return false;
    return here === 'cobble' ? next !== 'cobble' : next === 'grass';
  });
}

/** What covers a tile, if anything is built there. */
export function buildingAt(gx: number, gy: number): Placement | undefined {
  return PLACEMENTS.find((p) => { const { w, h } = building(p.id); return gx >= p.gx && gy >= p.gy && gx < p.gx + w && gy < p.gy + h; });
}

/** Pixels the whole diamond covers, and where its top corner sits. */
export const BOUNDS = {
  w: (VILLAGE_W + VILLAGE_H) * (TILE_W / 2), h: (VILLAGE_W + VILLAGE_H) * (TILE_H / 2), originX: VILLAGE_H * (TILE_W / 2),
} as const;

/** Tile coordinates under a world pixel, unrounded. gridToScreen puts a tile's top corner on its point. */
export function worldToTile(x: number, y: number): { gx: number; gy: number } {
  const a = x / (TILE_W / 2), b = y / (TILE_H / 2);
  return { gx: (a + b) / 2, gy: (b - a) / 2 };
}

/** A thing standing on the map: a footprint for buildings, a point for everything else. */
export interface Standing { gx: number; gy: number; w: number; h: number }

/**
 * Whether `a` must be drawn before `b`. Footprints never overlap, so one is always clear of the
 * other along an axis; that axis decides it. Comparing centres would put a walker beside the long
 * tiltyard on the wrong side of it.
 */
export function behind(a: Standing, b: Standing): boolean {
  if (a.gx + a.w <= b.gx || a.gy + a.h <= b.gy) return !(b.gx + b.w <= a.gx || b.gy + b.h <= a.gy) || a.gx + a.gy + (a.w + a.h) / 2 < b.gx + b.gy + (b.w + b.h) / 2;
  if (b.gx + b.w <= a.gx || b.gy + b.h <= a.gy) return false;
  return a.gx + a.gy + (a.w + a.h) / 2 < b.gx + b.gy + (b.w + b.h) / 2;
}

/** Whether two things share pixels, so their order matters at all. Heights are measured in pixels. */
export interface Drawn extends Standing { left: number; top: number; right: number; bottom: number }

/** Back-to-front order. Only pairs that overlap on screen constrain each other. */
export function drawOrder<T extends Drawn>(items: readonly T[]): T[] {
  const n = items.length, waits = new Array<number>(n).fill(0), next: number[][] = items.map(() => []);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = items[i], b = items[j];
      if (a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top) continue;
      if (behind(a, b)) { next[i].push(j); waits[j]++; } else { next[j].push(i); waits[i]++; }
    }
  }
  const out: T[] = [], done = new Array<boolean>(n).fill(false);
  while (out.length < n) {
    // A loop can't happen between footprints on a plane, but a tie never hangs the lab either way.
    let k = items.findIndex((_, i) => !done[i] && waits[i] <= 0);
    if (k < 0) k = done.indexOf(false);
    done[k] = true; out.push(items[k]);
    for (const j of next[k]) waits[j]--;
  }
  return out;
}

/** Where household members walk: loops of tile centres along the roads. */
export const WALKS: readonly (readonly (readonly [number, number])[])[] = [
  [[0.5, 9.5], [8.5, 9.5], [8.5, 4.6], [0.5, 4.5], [8.5, 4.6], [8.5, 9.5]],
  [[16.5, 9.4], [8.4, 9.4], [8.4, 14.5], [8.4, 9.4]],
  [[16.5, 4.5], [9.6, 4.8], [9.4, 5.5], [9.6, 4.8]],
  [[8.6, 14.5], [8.6, 9.6], [16.5, 9.6], [8.6, 9.6]],
];

/** A point `t` (in tiles walked) along a closed walk, and which way it is heading on screen. */
export function walkAt(path: readonly (readonly [number, number])[], t: number): { gx: number; gy: number; right: boolean } {
  const legs = path.map((p, i) => { const q = path[(i + 1) % path.length]; return { p, q, d: Math.hypot(q[0] - p[0], q[1] - p[1]) }; });
  const total = legs.reduce((s, l) => s + l.d, 0);
  let d = ((t % total) + total) % total;
  for (const { p, q, d: len } of legs) {
    if (d <= len && len > 0) { const k = d / len, dx = q[0] - p[0], dy = q[1] - p[1]; return { gx: p[0] + dx * k, gy: p[1] + dy * k, right: dx - dy > 0 }; }
    d -= len;
  }
  return { gx: path[0][0], gy: path[0][1], right: true };
}

/** Where a placement's top corner is on the world plane. */
export const cornerOf = (p: { gx: number; gy: number }): Point => gridToScreen(p.gx, p.gy);

/** Plain, tufted or flowery lawn for a tile, weighted to plain. */
export function lawnVariant(gx: number, gy: number): 0 | 1 | 2 {
  const n = noise2(gx, gy, 131);
  return n < 0.5 ? 0 : n < 0.82 ? 1 : 2;
}
