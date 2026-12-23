// src/art/knights/village/feast.ts — the long table at a feast, seen from the front, with whatever is on it. The
// guests sit behind it, so nothing on it is tall enough to hide a face.
import { PixelBuffer, shade } from '../../pixel';
import type { Livery } from '../palette';

export const FEAST_ART = { w: 480, h: 30 } as const;
/** The top of the table, and where the cloth starts to hang. */
const TOP = 13, EDGE = 18;
const WOOD = 0x8a5a34, CREAM = 0xf0e2c0, CRUST = 0xc98a42, GOLD = 0xf2bb3c, STEEL = 0xb9c4d2, MEAT = 0xa8532f, GREEN = 0x6fa04a, FLAME = 0xffd86a, STONE = 0x8d8796, WINE = 0x8c211b;

function bowl(b: PixelBuffer, x: number, c: number): void { b.fillRect(x, 11, 9, 1, c); b.fillRect(x, 12, 9, 2, WOOD); b.fillRect(x + 1, 14, 7, 1, shade(WOOD, 0.7)); }
function bread(b: PixelBuffer, x: number): void { b.fillRect(x + 1, 11, 9, 1, shade(CRUST, 1.25)); b.fillRect(x, 12, 11, 3, CRUST); for (const i of [2, 5, 8]) b.fillRect(x + i, 11, 1, 2, CREAM); }
function candle(b: PixelBuffer, x: number): void { b.fillRect(x - 2, 1, 5, 5, FLAME, 0.25); b.fillRect(x, 2, 1, 3, FLAME); b.fillRect(x, 5, 1, 7, CREAM); b.fillRect(x - 2, 12, 5, 2, GOLD); }
function cup(b: PixelBuffer, x: number): void { b.fillRect(x, 8, 5, 3, GOLD); b.fillRect(x + 1, 8, 3, 1, WINE); b.fillRect(x + 2, 11, 1, 2, GOLD); b.fillRect(x + 1, 13, 3, 1, shade(GOLD, 0.7)); }
function pie(b: PixelBuffer, x: number): void { b.fillRect(x + 1, 9, 12, 2, shade(CRUST, 1.2)); b.fillRect(x, 11, 14, 1, CRUST); b.fillRect(x + 1, 12, 12, 3, STEEL); b.fillRect(x + 6, 8, 2, 1, MEAT); }
function ham(b: PixelBuffer, x: number): void { b.fillRect(x - 2, 14, 24, 1, STEEL); b.fillRect(x + 2, 6, 14, 8, MEAT); b.fillRect(x, 8, 18, 5, MEAT); b.fillRect(x + 3, 6, 9, 2, shade(MEAT, 1.35)); b.fillRect(x + 18, 9, 4, 2, CREAM); b.fillRect(x - 2, 13, 4, 1, GREEN); b.fillRect(x + 15, 13, 5, 1, GREEN); }
function fruit(b: PixelBuffer, x: number): void { for (const [dx, dy, c] of [[1, 9, 0xb3342c], [5, 8, GREEN], [8, 10, 0xb3342c], [4, 11, GOLD]] as const) b.fillRect(x + dx, dy, 4, 4, c); b.fillRect(x, 12, 13, 2, STEEL); b.fillRect(x + 4, 14, 5, 1, STEEL); }
/** Your keep, in pudding. */
function pudding(b: PixelBuffer, x: number, c: Livery): void {
  b.fillRect(x - 4, 14, 58, 1, STEEL); b.fillRect(x, 7, 50, 7, CRUST); for (let i = 0; i < 50; i += 6) b.fillRect(x + i, 5, 3, 2, CRUST);
  for (const t of [0, 19, 40]) { const top = t === 19 ? 1 : 3; b.fillRect(x + t, top, 11, 14 - top, shade(CRUST, 1.15)); for (const i of [0, 4, 8]) b.fillRect(x + t + i, top - 1, 3, 1, CREAM); b.fillRect(x + t + 5, top + 3, 1, 3, 0x4a2f22); }
  b.fillRect(x + 21, 9, 7, 5, 0x4a2f22); b.fillRect(x + 11, 7, 8, 1, CREAM); b.fillRect(x + 30, 7, 10, 1, CREAM); b.fillRect(x + 25, 0, 6, 2, c.cloth[2]);
}
const LAID: Readonly<Record<string, (b: PixelBuffer, c: Livery) => void>> = {
  soup(b) { for (let x = 26; x < FEAST_ART.w - 20; x += 60) bowl(b, x, 0xd9a83f); for (const x of [58, 178, 298, 418]) bread(b, x); candle(b, 120); candle(b, 360); },
  roast(b) { for (const x of [48, 226, 404]) ham(b, x); for (const x of [110, 290, 350]) bread(b, x); for (const x of [150, 330]) pie(b, x); for (const x of [90, 200, 270, 385]) cup(b, x); candle(b, 176); candle(b, 312); },
  works(b) { for (const x of [36, 166, 292, 420]) ham(b, x); for (const x of [78, 256, 344]) pie(b, x); for (const x of [104, 208, 324, 382]) fruit(b, x); for (const x of [70, 130, 200, 280, 370, 452]) cup(b, x); for (const x of [18, 148, 240, 334, 406, 466]) candle(b, x); },
  pudding(b, c) { for (const x of [36, 420]) ham(b, x); for (const x of [78, 168, 292, 344]) pie(b, x); for (const x of [104, 324, 382]) fruit(b, x); for (const x of [70, 130, 156, 280, 316, 370, 452]) cup(b, x); for (const x of [18, 148, 196, 288, 406, 466]) candle(b, x); pudding(b, 215, c); },
};

/** Keyed by the ids in src/knights/feast/content.ts, whose tests check that none is missing. */
export function feastArt(spread: string, c: Livery): PixelBuffer {
  const b = new PixelBuffer(FEAST_ART.w, FEAST_ART.h), lay = LAID[spread];
  if (!lay) throw new Error(`Nobody has drawn ${spread}`);
  const plain = spread === 'soup', cloth = plain ? WOOD : CREAM;
  b.fillRect(0, TOP, b.w, EDGE - TOP, shade(cloth, plain ? 1.15 : 1)); b.fillRect(0, TOP, b.w, 1, shade(cloth, plain ? 1.35 : 0.9));
  b.fillRect(0, EDGE, b.w, b.h - EDGE, plain ? shade(WOOD, 0.8) : c.cloth[2]);
  if (plain) { for (let x = 0; x < b.w; x += 40) b.fillRect(x, EDGE, 1, b.h - EDGE, shade(WOOD, 0.6)); } else {
    for (let x = 0; x < b.w; x += 20) { b.fillRect(x, EDGE, 3, b.h - EDGE, c.cloth[1]); b.fillRect(x + 11, EDGE, 2, b.h - EDGE, c.cloth[3]); }
    b.fillRect(0, b.h - 4, b.w, 2, c.trim[2]);
  }
  b.fillRect(0, EDGE, b.w, 1, plain ? shade(WOOD, 0.6) : STONE);
  lay(b, c);
  return b;
}
