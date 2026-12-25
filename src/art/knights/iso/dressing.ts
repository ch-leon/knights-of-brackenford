// src/art/knights/iso/dressing.ts — tents, trees, banners and the crowd at the riders' own size.
//
// The village's decor (../village/decor.ts) is drawn for villagers half this tall, and doubling its
// pixels would show. These are the same things in the same colours, drawn larger.
import { noise2, PixelBuffer } from '../../pixel';
import { Brush } from '../brush';
import { clothOver } from '../arms';
import { drawEmblem } from '../gear';
import { CREAM, GOLD, LEATHER, WOOD, type Livery, type Ramp } from '../palette';
import { villagerArt, type Looks, type VillagerAct } from '../village/villagers';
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
const HATS = ['cap', 'hood', 'none', 'straw', 'kerchief', 'kettle', 'wimple', 'none'] as const;
const SKINS = ['fair', 'brown', 'rosy', 'olive', 'tan', 'deep'] as const;
const neighbours = new Map<string, PixelBuffer>();

/** Reuse small groups of village faces across the yard. Keep their coats when they get up. */
export function supporter(buf: PixelBuffer, x: number, y: number, c: Livery | null, pick: readonly [number, number, number], up: boolean, seat: 'bench' | 'rail' | 'garden' = 'rail'): void {
  const id = Math.floor(pick[0] * 16), hat = seat === 'garden' ? 'none' : HATS[id % HATS.length]!;
  const gown = c ? c.cloth[2] : SMOCK[id % SMOCK.length]!;
  const act: VillagerAct = up ? 'cheer' : seat === 'bench' ? 'sit' : 'idle';
  const key = [id, hat, gown, c?.trim[2], act].join('/');
  let art = neighbours.get(key);
  if (!art) {
    const look: Looks = {
      gown, hat, hatColour: c?.trim[2] ?? SMOCK[(id + 2) % SMOCK.length]!,
      hair: HAIR[(id * 5) % HAIR.length]!, skin: SKINS[id % SKINS.length]!, beard: id % 5 === 0,
    };
    art = villagerArt(look, act, up ? 2 : 0);
    if (neighbours.size >= 256) neighbours.delete(neighbours.keys().next().value!);
    neighbours.set(key, art);
  }
  // Mirror to look towards the lane. The boots sit on the seat, not on the row behind it.
  const left = Math.round(x), feet = Math.round(y);
  for (let j = 4; j < 39; j++) for (let i = 11; i < 33; i++) {
    const pixel = art.get(i, j);
    if (pixel.alpha) buf.set(left + 21 - i, feet + j - 38, pixel.color);
  }
}
