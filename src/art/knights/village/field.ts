// src/art/knights/village/field.ts — what stands in the field where the old horses go.
import type { PixelBuffer } from '../../pixel';
import type { Ramp } from '../palette';
import { Brush } from '../brush';
import { trimmed } from './keepsakes';

const STONE: Ramp = [0x4c4a57, 0x6e6c79, 0x918f9a, 0xb4b2b8, 0xd3d1d0], GRASS: Ramp = [0x2f5a33, 0x3f7440, 0x579151, 0x78ac63, 0x9bc47c];

/** A plain stone with a horseshoe on it, points up. The feet are on the bottom edge. */
export function horseStoneArt(): PixelBuffer {
  const b = new Brush(30, 32, 15, 28);
  b.poly(STONE, (x) => (x < -4 ? 4 : x < 4 ? 3 : 2), -7, 0, -7, -15, -5, -19, -1, -21, 3, -20, 6, -17, 7, -13, 7, 0); b.stamp();
  for (const [x0, y0, x1, y1] of [[-3, -15, -3, -10], [3, -15, 3, -10], [-3, -9, -1, -7], [3, -9, 1, -7], [-1, -7, 1, -7]] as const) b.line(STONE[0], x0, y0, x1, y1);
  b.stamp(null);
  for (const [x, h] of [[-9, 4], [-7, 6], [-4, 3], [4, 4], [7, 6], [9, 3]] as const) b.line(GRASS[x % 2 ? 2 : 3], x, 0, x + (x < 0 ? -1 : 1), -h);
  b.stamp(null);
  return trimmed(b.out);
}
