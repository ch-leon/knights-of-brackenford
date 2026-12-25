// src/art/knights/village/plots.ts — the twelve plots of land round the village: where each is, its ground, and what stands
// on it once somebody has cleared it. Until then it is the same scrub as the rest of the country. Who owns what is src/knights/land/.
import { noise2, PixelBuffer } from '../../pixel';
import type { DecorPlacement } from './layout';
import type { Season } from './seasons';

export type PlotGround = 'soil' | 'grazing' | 'timber';
export interface PlotSpot { gx: number; gy: number; w: number; h: number; ground: PlotGround }

/** Four of each ground, none of it on a lane. The ids are in saves, so they never change. */
export const PLOTS = {
  crooked: { gx: 1, gy: 7, w: 5, h: 4, ground: 'timber' }, rows: { gx: 1, gy: 12, w: 5, h: 4, ground: 'soil' },
  damp: { gx: 1, gy: 17, w: 5, h: 5, ground: 'grazing' }, nettle: { gx: 1, gy: 24, w: 5, h: 5, ground: 'grazing' },
  hobb: { gx: 11, gy: 24, w: 6, h: 5, ground: 'soil' }, tilt: { gx: 20, gy: 24, w: 6, h: 5, ground: 'soil' },
  low: { gx: 29, gy: 24, w: 5, h: 5, ground: 'grazing' }, duck: { gx: 29, gy: 17, w: 5, h: 5, ground: 'grazing' },
  bridge: { gx: 29, gy: 12, w: 5, h: 4, ground: 'soil' }, squirrel: { gx: 29, gy: 7, w: 5, h: 4, ground: 'timber' },
  keepback: { gx: 9, gy: 1, w: 6, h: 5, ground: 'timber' }, stumps: { gx: 20, gy: 1, w: 6, h: 5, ground: 'timber' },
} as const satisfies Readonly<Record<string, PlotSpot>>;
export type PlotId = keyof typeof PLOTS;
export const PLOT_IDS = Object.keys(PLOTS) as readonly PlotId[];
export const isPlotId = (v: unknown): v is PlotId => typeof v === 'string' && Object.prototype.hasOwnProperty.call(PLOTS, v);

/** The plot a tile is on, if it is on one. */
export function plotAt(gx: number, gy: number): PlotId | null {
  return PLOT_IDS.find((id) => { const p = PLOTS[id]; return gx >= p.gx && gy >= p.gy && gx < p.gx + p.w && gy < p.gy + p.h; }) ?? null;
}
/** Whether a tile of a cleared plot is turned earth. There is a strip of grass left round the edge to walk on. */
export function isTilled(gx: number, gy: number): boolean {
  const id = plotAt(gx, gy), p = id && PLOTS[id];
  return !!p && p.ground === 'soil' && gx > p.gx && gy > p.gy && gx < p.gx + p.w - 1 && gy < p.gy + p.h - 1;
}

/** The side of each plot with a lane along it. */
const GATE_SIDES: Readonly<Record<PlotId, 'n' | 'e' | 's' | 'w'>> = { crooked: 'e', rows: 'e', damp: 'e', nettle: 'n', hobb: 'n', tilt: 'n', low: 'n', duck: 'w', bridge: 'w', squirrel: 'w', keepback: 's', stumps: 's' };
const upTo = (from: number, to: number): number[] => Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + Math.sign(to - from) * i);

/**
 * How a plot is laid out once a family lives on it. The cottage is in the back corner, two tiles by two, and one thing in the
 * yard a tile along from it, so nothing they farm is hidden behind them. `path` is trodden from the lane to the front door, gate first.
 */
export interface Homestead { cottage: { gx: number; gy: number }; yard: { gx: number; gy: number }; path: readonly { x: number; y: number }[]; lane: { x: number; y: number } }
const layOut = (id: PlotId): Homestead => {
  const { gx, gy, w, h, ground } = PLOTS[id], side = GATE_SIDES[id], across = ground === 'soil' ? h - 1 : 2;
  const way: [number, number][] = side === 'n' || side === 's' ? [...upTo(side === 'n' ? 0 : h - 1, 2).map((y): [number, number] => [2, y]), [1, 2], [0, 2]]
    // Along the near edge of a field, so that nobody walks through the barley.
    : [...upTo(side === 'e' ? w - 1 : 0, 0).map((x): [number, number] => [x, across]), ...(across > 2 ? upTo(across - 1, 2).map((y): [number, number] => [0, y]) : [])];
  const path = way.map(([x, y]) => ({ x: gx + x, y: gy + y })), [gate] = path as [{ x: number; y: number }];
  return { cottage: { gx, gy }, yard: { gx: gx + 3, gy }, path, lane: { x: gate.x + (side === 'e' ? 1 : side === 'w' ? -1 : 0), y: gate.y + (side === 's' ? 1 : side === 'n' ? -1 : 0) } };
};
export const HOMESTEADS = Object.fromEntries(PLOT_IDS.map((id) => [id, layOut(id)])) as Readonly<Record<PlotId, Homestead>>;
/** Whether a tile of a plot has a cottage or a yard on it. */
export function isHome(id: PlotId, gx: number, gy: number): boolean {
  const { gx: x, gy: y } = PLOTS[id];
  return gx >= x && gy >= y && ((gx < x + 2 && gy < y + 2) || (gx >= x + 3 && gx < x + 4 && gy < y + 1));
}
export const isTrodden = (id: PlotId, gx: number, gy: number): boolean => HOMESTEADS[id].path.some((c) => c.x === gx && c.y === gy);

/** What stands on a cleared plot: its owner's pennant at each corner, then rails round grazing, and stumps and logs where the wood was. Where a family has built, theirs goes instead. */
export function plotDecor(id: PlotId, lived = false): DecorPlacement[] {
  const { gx, gy, w, h, ground } = PLOTS[id], side = GATE_SIDES[id], out: DecorPlacement[] = [];
  const put = (what: DecorPlacement['id'], x: number, y: number, variant = 0): void => { if (!lived || !isHome(id, gx + x, gy + y)) out.push({ id: what, gx: gx + x, gy: gy + y, variant }); };
  for (const [x, y] of [[0.12, 0.12], [w - 0.12, 0.12], [0.12, h - 0.12], [w - 0.12, h - 0.12]] as const) put('stake', x, y);
  if (ground === 'grazing') {
    // One length is missing for the gate.
    for (let x = 0; x < w; x++) { if (side !== 'n' || x !== 2) put('railX', x + 0.5, 0.12); if (side !== 's' || x !== 2) put('railX', x + 0.5, h - 0.12); }
    for (let y = 0; y < h; y++) { if (side !== 'w' || y !== 2) put('railY', 0.12, y + 0.5); if (side !== 'e' || y !== 2) put('railY', w - 0.12, y + 0.5); }
  }
  if (ground === 'timber') for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (lived && isTrodden(id, gx + x, gy + y)) continue;
    const n = noise2(gx + x, gy + y, 451), at = (k: number): number => 0.25 + noise2(gx + x, gy + y, 452 + k) * 0.5;
    // A pine in front of a cottage hides it.
    if (n < 0.42) put('stump', x + at(0), y + at(1), Math.floor(n * 20)); else if (n < 0.54) put('logs', x + 0.5, y + 0.5); else if (n > 0.84 && !lived) put('pine', x + at(0), y + at(1), Math.floor(n * 40));
  }
  return out;
}

/** A tile of turned earth, its furrows running from west to east. The year shows on it: shoots, then bare ridges, then stubble, then snow. */
export function tilledTile(season: Season = 'summer'): PixelBuffer {
  const buf = new PixelBuffer(64, 32), earth = [0x57371f, 0x6b4529, 0x835a38, 0x6b4529];
  for (let y = 0; y < 32; y++) {
    const half = y < 16 ? 2 * (y + 1) : 2 * (32 - y);
    for (let x = 32 - half; x < 32 + half; x++) {
      const down = Math.floor(y - (x - 32) / 2) & 7, ridge = down >> 1, n = noise2(x >> 1, y, 461);
      const grows = season === 'blossom' ? 0x7fbf52 : season === 'summer' ? 0x5f9e3f : season === 'harvest' ? 0xd9b45a : 0xf4f8fd;
      buf.set(x, y, ridge === 2 && n < (season === 'snow' ? 0.85 : season === 'harvest' ? 0.4 : 0.22) ? grows : earth[ridge]!);
    }
  }
  return buf;
}

export const CROP_UP = 10;
/** The same tile once somebody farms it: young barley, tall barley, gold barley with some of it cut and tied, then snow on the furrows. It stands `CROP_UP` above the ground. */
export function cropTile(season: Season, variant = 0): PixelBuffer {
  const soil = tilledTile(season), buf = new PixelBuffer(64, 32 + CROP_UP);
  buf.blit(soil, 0, CROP_UP);
  if (season === 'snow') return buf;
  const [stem, ear, tip, tall] = season === 'blossom' ? [0x4f9c35, 0x7fcf52, 0xa9e078, 4] : season === 'summer' ? [0x6f9a3a, 0xa9bf4c, 0xdcd87a, 8] : [0xa58a35, 0xe2b03c, 0xffe58a, 8];
  // Back to front, along the furrows, so that the near rows stand in front.
  for (let v = 0.06; v < 1; v += 0.125) for (let u = 0.03; u < 1; u += 0.055) {
    const x = Math.round(32 + (u - v) * 32), y = Math.round((u + v) * 16) + CROP_UP, n = noise2(Math.round(u * 40) + variant * 9, Math.round(v * 40), 462);
    if (season === 'harvest' && variant === 1 && n < 0.72) { if (n < 0.3) buf.set(x, y - 1, stem); continue; }
    if (n < 0.08) continue;
    const top = tall - Math.floor(n * 3);
    for (let k = 1; k <= top; k++) buf.set(x, y - k, k === top ? tip : k > top - 3 ? ear : stem);
    if (top > 5) buf.set(x + 1, y - top + 1, n > 0.5 ? ear : tip);
  }
  // Tied up and waiting for the cart.
  if (season === 'harvest' && variant === 1) for (const [x, y] of [[24, 17], [41, 22], [33, 29]] as const) for (let k = 0; k < 9; k++) for (let i = -3; i <= 3; i++) {
    const half = k > 5 ? 3 : k > 2 ? 2 : 3;
    if (Math.abs(i) <= half) buf.set(x + i, y + CROP_UP - k, k === 4 ? 0x9a5f2e : i < 0 ? 0xffe58a : i < 2 ? 0xe2b03c : 0xa58a35);
  }
  return buf;
}
