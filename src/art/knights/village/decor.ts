// src/art/knights/village/decor.ts — trees, tents, lamps and the parts that move.
import { fromGrid, noise2, PixelBuffer } from '../../pixel';
import { Brush } from '../brush';
import { drawPennon } from '../gear';
import { CREAM, GOLD, LEATHER, WOOD, type Livery, type Ramp } from '../palette';

/** A picture and the pixel in it that stands on the ground (or hangs from its anchor). */
export interface Decal { buf: PixelBuffer; x: number; y: number }

const OAK: Ramp = [0x1f5230, 0x2f7238, 0x48953f, 0x72b94d, 0xa9dc6c];
const PINE: Ramp = [0x17443a, 0x23604a, 0x33805a, 0x55a570, 0x8fd096];
const ROCK: Ramp = [0x5a5564, 0x827c86, 0xaaa4a4, 0xcdc7bf, 0xeeeade];

export const DECOR = ['oak', 'pine', 'bush', 'rock', 'tent', 'tentCream', 'well', 'lamp', 'cart', 'signpost'] as const;
export type DecorId = (typeof DECOR)[number];

function tent(b: Brush, main: Ramp, c: Livery): void {
  // A round pavilion: striped wall, striped cone, a ball on top.
  const stripe = (k: number): Ramp => (k % 2 ? CREAM : main);
  for (let i = 0; i < 6; i++) {
    const x = -21 + i * 7, t = i < 2 ? 3 : i < 4 ? 2 : 1;
    b.poly(stripe(i), t, x, -22, x + 7, -22, x + 7, 4 - Math.abs(i - 2.5) * 1.6, x, 4 - Math.abs(i - 2.5) * 1.6);
  }
  b.poly(LEATHER, 0, -5, 4, 0, -15, 6, 4); b.stamp();
  for (let i = 0; i < 6; i++) { const x = -25 + (i * 50) / 6; b.poly(stripe(i), i < 2 ? 3 : i < 4 ? 2 : 1, x, -21, x + 50 / 6, -21, 0.6, -46, -0.6, -46); }
  b.stamp();
  for (let i = 0; i < 8; i++) b.poly(i % 2 ? c.trim : main, 2, -25 + i * 6.25, -22, -25 + (i + 1) * 6.25, -22, -25 + (i + 0.5) * 6.25, -17);
  b.stamp(); b.ball(GOLD, 0, -48, 2.2); b.stamp();
}

/** Paint a piece of scenery. `variant` keeps a wood from looking stamped. */
export function decorArt(id: DecorId, c: Livery, variant = 0): Decal {
  const b = new Brush(64, 72, 32, 64), j = (n: number): number => (noise2(variant, n, 121) - 0.5) * 4;
  switch (id) {
    case 'oak':
      b.limb(WOOD, [0, 0], [0, -18], 3.4, 2.6); b.limb(WOOD, [-4, 0], [4, 1], 2, 1.6); b.stamp();
      b.ball(OAK, -9 + j(1), -24, 9, 8.4); b.ball(OAK, 9 + j(2), -25, 9, 8.4); b.ball(OAK, j(3), -21, 10, 7.6); b.ball(OAK, j(4), -36, 12, 11);
      b.stamp();
      for (let i = 0; i < 9; i++) { const x = (noise2(i, variant, 122) - 0.5) * 26, y = -22 - noise2(i, variant, 123) * 20; b.line(OAK[i % 2 ? 1 : 3], x, y, x + 2, y); }
      if (variant % 3 === 1) for (let i = 0; i < 5; i++) b.dot(0xd8433f, (noise2(i, variant, 124) - 0.5) * 24, -20 - noise2(i, variant, 125) * 18);
      b.stamp(null); break;
    case 'pine':
      b.limb(WOOD, [0, 0], [0, -10], 2.6, 2.2); b.stamp();
      for (const [y, r] of [[-8, 13], [-19, 10.5], [-30, 8]] as const) { b.poly(PINE, (x, py) => (x < -r * 0.35 ? 3 : x < r * 0.3 ? 2 : py > y - 4 ? 0 : 1), -r, y, -r * 0.5, y + 2, 0, y, r * 0.5, y + 2, r, y, 1, y - 17, -1, y - 17); b.stamp(); }
      break;
    case 'bush': b.ball(OAK, -5, -5, 6.4, 5.6); b.ball(OAK, 5, -5, 6, 5); b.ball(OAK, 0, -8, 6.4, 5.8); b.stamp(); for (const x of [-6, -1, 5]) b.dot(variant % 2 ? 0xf7a8c8 : 0xffffff, x, -8 + (x % 3)); b.stamp(null); break;
    case 'rock': b.ball(ROCK, -3, -4, 7, 5.4); b.ball(ROCK, 6, -3, 4.6, 3.8); b.stamp(); break;
    case 'tent': tent(b, c.cloth, c); break;
    case 'tentCream': tent(b, c.trim, c); break;
    case 'well':
      b.poly(ROCK, (x, y) => ((Math.floor(y / 4) + Math.floor((x + (Math.floor(y / 4) % 2) * 3) / 6)) % 3 === 0 ? 1 : x < -3 ? 3 : 2), -11, -10, 11, -10, 10, 2, 0, 5, -10, 2); b.stamp();
      b.ball(ROCK, 0, -11, 11.4, 5); b.stamp(); b.poly([0x1d3b57, 0x2c5f86, 0x4d8fbd, 0x84c1e4, 0xd6f1ff], 1, -7, -12, 0, -14, 7, -12, 0, -9); b.stamp(null);
      b.limb(WOOD, [-10, -11], [-10, -30], 1.4); b.limb(WOOD, [10, -11], [10, -30], 1.4); b.limb(WOOD, [-10, -25], [10, -25], 1.2); b.stamp();
      b.poly(c.cloth, (x) => (x < 0 ? 3 : 1), -15, -29, 0, -40, 15, -29, 0, -26); b.stamp(); break;
    case 'lamp':
      b.limb(WOOD, [0, 0], [0, -24], 1.5); b.stamp(); b.limb([0x5a2a1a, 0xb5562a, 0xf39a35, 0xffd46a, 0xfff6c8], [0, -27], [0, -31], 3.4, 1.2); b.stamp(); b.limb(LEATHER, [-3, -24], [3, -24], 1.4); b.stamp(); break;
    case 'cart':
      b.poly(WOOD, (x, y) => (Math.floor(y) % 4 === 0 ? 1 : x < 0 ? 3 : 2), -15, -14, 13, -14, 10, -5, -12, -5); b.limb(WOOD, [12, -8], [25, -4], 1.3); b.stamp();
      b.ball(GOLD, -5, -16, 7, 4.6); b.ball(GOLD, 5, -15, 6, 4); b.stamp();
      b.ball(WOOD, -3, -4, 5.6); b.stamp(); b.ball(LEATHER, -3, -4, 3.6); b.stamp(null); b.line(WOOD[3], -7, -4, 1, -4); b.line(WOOD[3], -3, -8, -3, 0); b.stamp(null); break;
    case 'signpost':
      b.limb(WOOD, [0, 0], [0, -22], 1.5); b.stamp(); b.poly(WOOD, 3, -3, -22, 10, -22, 13, -19, 10, -16, -3, -16); b.stamp(); b.poly(WOOD, 2, -11, -14, 3, -14, 3, -9, -11, -9, -14, -11.5); b.stamp(); break;
  }
  return { buf: b.out, x: 32, y: 64 };
}

export const FLAG_FRAMES = 4;
/** A flag streaming from the top of a pole. */
export function flagArt(c: Livery, frame: number): Decal {
  const b = new Brush(26, 20, 23, 4);
  drawPennon(b, c, 0, 0, [0, 0.8, 0, -0.8][frame % FLAG_FRAMES]);
  return { buf: b.out, x: 23, y: 4 };
}

export const SMOKE_FRAMES = 8;
const SMOKE: Ramp = [0x9a98a8, 0xb4b2c0, 0xcfced8, 0xe6e6ec, 0xffffff];
export function smokeArt(frame: number): Decal {
  const b = new Brush(24, 34, 8, 32);
  for (let i = 0; i < 3; i++) {
    const t = ((frame + i * (SMOKE_FRAMES / 3)) % SMOKE_FRAMES) / SMOKE_FRAMES;
    b.ball(SMOKE, t * 8 + Math.sin(t * 6), -2 - t * 24, 1.4 + 2.6 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)));
  }
  b.stamp(null);
  return { buf: b.out, x: 8, y: 32 };
}

export const SAIL_FRAMES = 6;
/** The mill's four sails. A quarter turn brings them back to where they started, so that is one loop. */
export function sailsArt(c: Livery, frame: number): Decal {
  const b = new Brush(84, 84, 42, 42);
  // Squashed and sheared so the wheel lies flat on the lit wall.
  for (let i = 0; i < 4; i++) {
    const a = (i * 90 + (frame * 90) / SAIL_FRAMES) * (Math.PI / 180);
    const on = (r: number, off: number): [number, number] => { const u = Math.cos(a) * r - Math.sin(a) * off, z = Math.sin(a) * r + Math.cos(a) * off; return [u * 0.86, z + u * 0.43]; };
    b.poly(i % 2 ? CREAM : c.cloth, (x) => (x < 0 ? 3 : 2), ...on(9, 0.5), ...on(34, 0.5), ...on(34, 8), ...on(9, 6)); b.stamp();
    b.limb(WOOD, [0, 0], on(35, 0), 1.3); b.stamp();
  }
  b.ball(GOLD, 0, 0, 3); b.stamp();
  return { buf: b.out, x: 42, y: 42 };
}

/** The ring under a selected building's name in the lab, and over a villager's head. */
export const MARKER = fromGrid(['ooooooo', 'owwwwwo', '.owwwo.', '..owo..', '...o...'], { o: 0x2a1d2b, w: 0xffe07a });
