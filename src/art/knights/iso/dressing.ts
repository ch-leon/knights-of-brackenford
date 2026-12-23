// src/art/knights/iso/dressing.ts — tents, trees, banners and the crowd at the riders' own size.
//
// The village's decor (../village/decor.ts) is drawn for villagers half this tall, and doubling its
// pixels would show. These are the same things in the same colours, drawn larger.
import { noise2, PixelBuffer } from '../../pixel';
import { Brush } from '../brush';
import { clothOver } from '../arms';
import { drawEmblem } from '../gear';
import { CREAM, GOLD, LEATHER, SKIN, TAN, WOOD, type Livery, type Ramp } from '../palette';
import type { Emblem } from '../roster';

/** A picture and the pixel in it that stands on the ground. */
export interface Prop { buf: PixelBuffer; x: number; y: number }

const OAK: Ramp = [0x1f5230, 0x2f7238, 0x48953f, 0x72b94d, 0xa9dc6c];

/** A round pavilion in house colours, big enough to arm a knight in. */
export function pavilion(c: Livery, cream = false): Prop {
  const b = new Brush(116, 124, 58, 108), main = cream ? c.trim : c.cloth, stripe = (i: number): Ramp => (i % 2 ? CREAM : main), tone = (i: number): 1 | 2 | 3 => (i < 3 ? 3 : i < 5 ? 2 : 1);
  for (let i = 0; i < 8; i++) { const x = -40 + i * 10, y = (k: number): number => 9 - ((k - 4) / 4) ** 2 * 9; b.poly(stripe(i), tone(i), x, -42, x + 10, -42, x + 10, y(i + 1), x, y(i)); }
  b.stamp();
  b.poly(LEATHER, 0, -13, 9, -2, -32, 10, 9); b.stamp(); b.poly(stripe(1), 2, -13, 9, -2, -32, -7, 9); b.stamp();
  for (let i = 0; i < 8; i++) { const x = -47 + (i * 94) / 8; b.poly(stripe(i), tone(i), x, -40, x + 94 / 8, -40, 1, -88, -1, -88); }
  b.stamp();
  for (let i = 0; i < 12; i++) { const x = -47 + (i * 94) / 12; b.poly(i % 2 ? c.trim : main, i < 5 ? 3 : i < 8 ? 2 : 1, x, -42, x + 94 / 12, -42, x + 94 / 12, -37, x + 94 / 24, -32, x, -37); }
  b.stamp(); b.ball(GOLD, 0, -91, 3.4); b.stamp();
  return { buf: b.out, x: 58, y: 108 };
}

export function oak(variant: number): Prop {
  const b = new Brush(104, 124, 52, 112), j = (n: number): number => (noise2(variant, n, 221) - 0.5) * 8;
  b.limb(WOOD, [0, 0], [0, -34], 6, 4.6); b.limb(WOOD, [-8, 1], [8, 2], 3.4, 2.8); b.stamp();
  b.ball(OAK, -19 + j(1), -46, 18, 16); b.ball(OAK, 19 + j(2), -48, 18, 16); b.ball(OAK, j(3), -40, 20, 14); b.ball(OAK, j(4), -70, 24, 21); b.stamp();
  for (let i = 0; i < 26; i++) { const x = (noise2(i, variant, 222) - 0.5) * 58, y = -36 - noise2(i, variant, 223) * 46; b.line(OAK[i % 2 ? 1 : 3], x, y, x + 3, y); if (i % 3 === 0) b.line(OAK[4], x, y - 1, x + 1, y - 1); }
  b.stamp(null);
  return { buf: b.out, x: 52, y: 112 };
}

export function shrub(variant: number): Prop {
  const b = new Brush(48, 36, 24, 30);
  b.ball(OAK, -10, -8, 11, 9); b.ball(OAK, 10, -8, 10, 8.4); b.ball(OAK, 0, -13, 11, 10); b.stamp();
  for (const [x, y] of [[-12, -11], [-3, -17], [6, -12], [12, -8], [-6, -6]]) { b.dot(variant % 2 ? 0xf7a8c8 : 0xffffff, x, y); b.dot(variant % 2 ? 0xf7a8c8 : 0xffffff, x + 1, y); }
  b.stamp(null);
  return { buf: b.out, x: 24, y: 30 };
}

/** A tall house banner on a pole. `drift` swings the cloth. */
export function standard(c: Livery, emblem: Emblem, drift: number): Prop {
  const b = new Brush(40, 122, 20, 114);
  b.limb(WOOD, [0, 0], [0, -104], 1.7); b.stamp();
  b.poly(clothOver(c, drift * 0.5, -81, 11, 21), (x) => (x < -4 ? 3 : x < 5 ? 2 : 1), -11, -100, 11, -100, 11 + drift, -62, 6 + drift, -54, drift, -61, -6 + drift, -54, -11 + drift, -62); b.stamp();
  b.line(c.trim[3], -9, -99, -9 + drift, -64); b.line(c.trim[2], 9, -99, 9 + drift, -64); drawEmblem(b, emblem, c, drift * 0.5, -82); b.stamp(null);
  b.limb(GOLD, [-13, -101], [13, -101], 1.6); b.ball(GOLD, 0, -106, 2.8); b.stamp();
  return { buf: b.out, x: 20, y: 114 };
}

const HAIR = [0x3b2a26, 0x65493a, 0xc0803a, 0xe6c07a, 0x8a8494, 0x2a2230] as const;
const SMOCK = [0x7d5a48, 0x5d6b7a, 0x8a7a4a, 0x6b4a6a, 0xb8a99d] as const;
/** One of the crowd, looking down at the lists. `pick` is three numbers from 0 to 1; `up` has them on their feet. */
export function supporter(buf: PixelBuffer, x: number, y: number, c: Livery | null, pick: readonly [number, number, number], up: boolean): void {
  const px = Math.round(x), py = Math.round(y) - (up ? 4 : 0), skin = pick[0] < 0.5 ? SKIN : TAN, hair = HAIR[Math.floor(pick[1] * HAIR.length)]!, coat = c ? c.cloth[2] : SMOCK[Math.floor(pick[2] * SMOCK.length)]!, dark = c ? c.cloth[1] : 0x4a3a44;
  buf.fillRect(px - 5, py - 9, 10, up ? 13 : 9, coat); buf.fillRect(px + 3, py - 9, 2, up ? 13 : 9, dark);
  if (c) buf.fillRect(px - 5, py - 4, 8, 1, c.trim[3]);
  buf.fillRect(px - 5, py - 17, 9, 8, skin[2]); buf.fillRect(px + 2, py - 16, 2, 7, skin[1]);
  buf.fillRect(px - 5, py - 19, 10, 4, hair); buf.fillRect(px + 3, py - 17, 2, 5, hair); buf.fillRect(px - 4, py - 20, 8, 1, hair);
  buf.fillRect(px - 4, py - 14, 1, 2, 0x2a1c2c); buf.fillRect(px - 1, py - 14, 1, 2, 0x2a1c2c);
  if (up) {
    if (pick[2] > 0.45) { buf.fillRect(px - 8, py - 17, 2, 10, coat); buf.fillRect(px - 8, py - 19, 2, 2, skin[2]); buf.fillRect(px + 6, py - 17, 2, 10, dark); buf.fillRect(px + 6, py - 19, 2, 2, skin[1]); }
    buf.fillRect(px - 3, py - 11, 2, 1, 0x7a2a34);
  }
}
