// src/art/knights/village/water.ts — the river past the village, and the bridge over it.
import { mix, noise2, PixelBuffer } from '../../pixel';
import type { Season } from './seasons';

const RIVER = { deep: 0x3b7da6, mid: 0x4a93bd, light: 0x6db4d8, hi: 0xa5d8ea }, ICE = { deep: 0xa3c5dc, mid: 0xbcd9ea, light: 0xdcedf7, hi: 0xffffff };
/** How many different tiles of water there are, so the river has no pattern. */
export const WATER_TILES = 4;

/** Every pixel of a tile's diamond, with how far along each of the two ways it is, from 0 to 32. */
function eachPixel(paint: (x: number, y: number, along: number, down: number) => void): void {
  for (let y = 0; y < 32; y++) {
    const half = y < 16 ? 2 * (y + 1) : 2 * (32 - y);
    for (let x = 32 - half; x < 32 + half; x++) paint(x, y, y + (x - 32) / 2, y - (x - 32) / 2);
  }
}

/** Water with a few ripples along it, or ice with a few scratches. */
export function waterTile(n: number, season: Season = 'summer'): PixelBuffer {
  const c = season === 'snow' ? ICE : RIVER, buf = new PixelBuffer(64, 32);
  eachPixel((x, y) => { const v = noise2(Math.floor(x / 7), Math.floor(y / 3), 421 + n); buf.set(x, y, v < 0.16 ? mix(c.mid, c.deep, 0.6) : c.mid); });
  for (let i = 0; i < 7; i++) {
    const at = (k: number): number => noise2(i, k, 431 + n), x0 = 4 + Math.floor(at(0) * 46), y = 2 + Math.floor(at(1) * 28), long = 4 + Math.floor(at(2) * 9);
    for (let x = x0; x < x0 + long; x++) if (buf.get(x, y).alpha) buf.set(x, y, at(3) < 0.25 ? c.hi : c.light);
  }
  return buf;
}

/** How far above the ground a bridge's planks are. Its picture goes this much higher than its tile. */
export const BRIDGE_UP = 8;
/** One tile of the bridge, which carries a road that runs from west to east. */
export function bridgeTile(season: Season = 'summer'): PixelBuffer {
  const buf = new PixelBuffer(64, 32 + BRIDGE_UP), planks = [0xb98a58, 0xa87a4c, 0xb08252], gap = 0x5e3d29, snow = season === 'snow';
  // The far rail stands behind whoever is crossing and the near one is low, so nobody loses their feet.
  eachPixel((x, y, along, down) => {
    if (down < 3 || down > 29) return;
    const plank = Math.floor(along / 5), edge = Math.floor(along) % 5 === 0, tone = edge ? gap : planks[(plank * 7) % 3]!;
    const top = snow && !edge && noise2(x, y, 441) < 0.5 ? 0xe9f1f8 : tone;
    buf.set(x, y, top);
    if (down > 27) for (let k = 1; k <= 4; k++) buf.set(x, y + k, k === 4 ? 0x2a1d2b : 0x6d4a30);
  });
  return buf;
}
