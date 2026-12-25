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

/** What stands on a cleared plot: its owner's pennant at each corner, then rails round grazing, and stumps and logs where the wood was. */
export function plotDecor(id: PlotId): DecorPlacement[] {
  const { gx, gy, w, h, ground } = PLOTS[id], out: DecorPlacement[] = [], put = (what: DecorPlacement['id'], x: number, y: number, variant = 0): void => { out.push({ id: what, gx: gx + x, gy: gy + y, variant }); };
  for (const [x, y] of [[0.12, 0.12], [w - 0.12, 0.12], [0.12, h - 0.12], [w - 0.12, h - 0.12]] as const) put('stake', x, y);
  if (ground === 'grazing') {
    // One length is missing on the near side, for the gate.
    for (let x = 0; x < w; x++) { put('railX', x + 0.5, 0.12); if (x !== w >> 1) put('railX', x + 0.5, h - 0.12); }
    for (let y = 0; y < h; y++) { put('railY', 0.12, y + 0.5); put('railY', w - 0.12, y + 0.5); }
  }
  if (ground === 'timber') for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = noise2(gx + x, gy + y, 451), at = (k: number): number => 0.25 + noise2(gx + x, gy + y, 452 + k) * 0.5;
    if (n < 0.42) put('stump', x + at(0), y + at(1), Math.floor(n * 20)); else if (n < 0.54) put('logs', x + 0.5, y + 0.5); else if (n > 0.84) put('pine', x + at(0), y + at(1), Math.floor(n * 40));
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
