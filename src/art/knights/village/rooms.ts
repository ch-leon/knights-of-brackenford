// src/art/knights/village/rooms.ts — a small picture of each room in the keep, looked into from the front like
// a doll's house. Lit from a window or a candle on the left. The house's colours hang in most of them.
import { PixelBuffer, shade } from '../../pixel';
import type { Livery } from '../palette';

export const ROOM_ART = { w: 80, h: 48 } as const;
/** Where the floor meets the wall. */
const FLOOR = 37;

const WOOD = 0x8a5a34, DARK = 0x4a2f22, STONE = 0x6f6a7c, GOLD = 0xf2bb3c, CREAM = 0xf0e2c0, STEEL = 0xb9c4d2, STRAW = 0xd9b455, WATER = 0x5aa9c9, FLAME = 0xffd86a, SKIN = 0xe5b088;

/** A box with a lit top edge and a dark foot. */
function box(b: PixelBuffer, x: number, y: number, w: number, h: number, c: number): void {
  b.fillRect(x, y, w, h, c); b.fillRect(x, y, w, 1, shade(c, 1.25)); b.fillRect(x, y + h - 1, w, 1, shade(c, 0.7));
}
function shell(b: PixelBuffer, wall: number, floor: number): void {
  b.fillRect(0, 0, ROOM_ART.w, FLOOR, wall);
  // Courses of stone, every other one shifted along.
  for (let y = 5, row = 0; y < FLOOR; y += 6, row++) { b.fillRect(0, y, ROOM_ART.w, 1, shade(wall, 0.86)); for (let x = row % 2 ? 6 : 13; x < ROOM_ART.w; x += 14) b.fillRect(x, y - 5, 1, 5, shade(wall, 0.86)); }
  b.fillRect(0, FLOOR, ROOM_ART.w, ROOM_ART.h - FLOOR, floor); b.fillRect(0, FLOOR, ROOM_ART.w, 1, shade(floor, 0.7));
  for (let y = FLOOR + 4; y < ROOM_ART.h; y += 4) b.fillRect(0, y, ROOM_ART.w, 1, shade(floor, 0.85));
}
function banner(b: PixelBuffer, x: number, c: Livery): void {
  b.fillRect(x - 1, 4, 10, 1, GOLD); b.fillRect(x, 5, 8, 14, c.cloth[2]); b.fillRect(x, 5, 2, 14, c.cloth[3]); b.fillRect(x + 3, 9, 3, 4, c.trim[2]);
  b.fillRect(x, 19, 3, 2, c.cloth[2]); b.fillRect(x + 5, 19, 3, 2, c.cloth[2]);
}
function windowAt(b: PixelBuffer, x: number, y: number): void {
  b.fillRect(x, y, 9, 13, shade(STONE, 0.7)); b.fillRect(x + 1, y + 1, 7, 11, 0x9fd3e8); b.fillRect(x + 1, y + 1, 7, 4, 0xc9ecf5); b.fillRect(x + 4, y + 1, 1, 11, DARK);
}
function candle(b: PixelBuffer, x: number, y: number): void {
  b.fillRect(x - 2, y - 4, 5, 5, FLAME, 0.25); b.fillRect(x, y, 1, 4, CREAM); b.fillRect(x, y - 2, 1, 2, FLAME);
}
function cup(b: PixelBuffer, x: number, y: number, c = GOLD): void {
  b.fillRect(x, y, 5, 3, c); b.fillRect(x + 1, y + 3, 3, 1, c); b.fillRect(x + 2, y + 4, 1, 1, c); b.fillRect(x + 1, y + 5, 3, 1, shade(c, 0.7)); b.fillRect(x, y, 1, 2, shade(c, 1.3));
}
function cheese(b: PixelBuffer, x: number, y: number, w: number): void {
  box(b, x, y, w, 6, 0xf0c04a); b.fillRect(x + 2, y + 2, 2, 1, 0xb9852a); b.fillRect(x + w - 4, y + 3, 1, 1, 0xb9852a);
}

/** Keyed by the ids in src/knights/keep/content.ts, whose tests check that none is missing. */
const PAINT: Readonly<Record<string, (b: PixelBuffer, c: Livery) => void>> = {
  hall(b, c) {
    shell(b, 0x8d7f8f, 0x9a6b42); banner(b, 8, c); banner(b, 36, c); banner(b, 64, c);
    box(b, 6, 29, 68, 4, WOOD); for (const x of [9, 38, 68]) b.fillRect(x, 33, 3, 9, DARK);
    box(b, 14, 26, 7, 3, 0xb8653a); b.fillRect(33, 27, 6, 2, CREAM); b.fillRect(34, 26, 4, 1, 0xc4552f); cup(b, 50, 23); candle(b, 27, 25); candle(b, 62, 25);
    box(b, 2, 40, 76, 3, shade(WOOD, 0.8));
  },
  maps(b, c) {
    shell(b, 0x7d8a86, 0x7a5236); box(b, 19, 5, 40, 22, CREAM);
    b.fillRect(24, 9, 11, 7, 0x8fbf6a); b.fillRect(42, 14, 12, 9, 0x8fbf6a); b.line(26, 20, 34, 17, 0x5aa9c9); b.line(34, 17, 52, 11, 0x5aa9c9);
    for (const [x, y] of [[28, 13], [32, 14], [37, 15], [42, 17], [47, 18]] as const) b.fillRect(x, y, 2, 1, 0xb3342c);
    b.fillRect(50, 17, 1, 3, 0xb3342c); b.fillRect(52, 17, 1, 3, 0xb3342c); b.fillRect(51, 18, 1, 1, 0xb3342c);
    box(b, 12, 32, 54, 3, WOOD); b.fillRect(15, 35, 3, 9, DARK); b.fillRect(60, 35, 3, 9, DARK);
    box(b, 24, 29, 14, 3, CREAM); box(b, 44, 28, 5, 4, c.cloth[2]); candle(b, 56, 28); windowAt(b, 4, 8);
  },
  guests(b, c) {
    shell(b, 0xa08d7a, 0x8b5d3a); windowAt(b, 35, 6);
    for (const x of [4, 50]) {
      box(b, x, 16, 3, 24, DARK); box(b, x + 23, 24, 3, 16, DARK); box(b, x + 3, 30, 20, 8, c.cloth[2]); b.fillRect(x + 3, 33, 20, 1, c.trim[2]); box(b, x + 3, 26, 8, 5, CREAM);
    }
    // The pillow that was not good enough.
    box(b, 35, 41, 8, 4, CREAM); box(b, 34, 26, 10, 11, WOOD); candle(b, 39, 22);
  },
  cheese(b) {
    shell(b, 0x565266, 0x4c4757);
    for (const x of [6, 10, 14, 18]) b.fillRect(x, 5, 1, 12, 0x2c2a36); b.fillRect(5, 5, 15, 1, 0x2c2a36); b.fillRect(5, 16, 15, 1, 0x2c2a36);
    for (const y of [15, 26]) { b.fillRect(28, y, 46, 2, WOOD); b.fillRect(28, y + 2, 46, 1, DARK); }
    cheese(b, 30, 9, 12); cheese(b, 45, 9, 14); cheese(b, 62, 9, 10); cheese(b, 32, 20, 15); cheese(b, 51, 20, 12);
    cheese(b, 30, 37, 16); cheese(b, 32, 31, 12); cheese(b, 56, 36, 18);
    // Chains, holding nobody.
    for (let y = 19; y < 30; y += 2) { b.fillRect(9, y, 1, 1, STEEL); b.fillRect(16, y, 1, 1, STEEL); } b.fillRect(8, 30, 3, 2, STEEL); b.fillRect(15, 30, 3, 2, STEEL);
    b.fillRect(20, 41, 4, 2, 0x9a93a5); b.fillRect(24, 41, 1, 1, SKIN); b.fillRect(17, 42, 3, 1, SKIN);
  },
  baths(b, c) {
    shell(b, 0x7fa3a6, 0xb9c7c2); windowAt(b, 6, 6); banner(b, 64, c);
    box(b, 20, 27, 40, 14, WOOD); for (let x = 25; x < 60; x += 5) b.fillRect(x, 28, 1, 12, shade(WOOD, 0.75)); b.fillRect(20, 31, 40, 1, STEEL); b.fillRect(20, 37, 40, 1, STEEL);
    b.fillRect(22, 26, 36, 2, WATER); b.fillRect(24, 25, 7, 2, 0xffffff); b.fillRect(46, 25, 9, 2, 0xffffff);
    // Somebody having a lovely time.
    b.fillRect(35, 18, 7, 8, SKIN); b.fillRect(35, 17, 7, 3, 0x6b4226); b.fillRect(36, 22, 2, 1, DARK); b.fillRect(39, 22, 2, 1, DARK); b.fillRect(37, 24, 3, 1, 0xa8553f); b.fillRect(34, 15, 9, 2, c.cloth[3]);
    for (const [x, y] of [[27, 19], [29, 15], [50, 18], [48, 13], [52, 10]] as const) b.fillRect(x, y, 2, 3, 0xffffff, 0.5);
    box(b, 66, 33, 9, 5, CREAM); box(b, 66, 38, 9, 4, WOOD);
  },
  trophies(b, c) {
    shell(b, 0x74637f, 0x7a4c33); banner(b, 4, c); banner(b, 68, c);
    for (const y of [15, 28]) { b.fillRect(17, y, 46, 2, WOOD); b.fillRect(17, y + 2, 46, 1, DARK); }
    cup(b, 21, 9); cup(b, 34, 9, STEEL); cup(b, 53, 9, 0xc77b45); cup(b, 26, 22);
    // The goose.
    b.fillRect(44, 23, 9, 4, 0xffffff); b.fillRect(51, 18, 2, 6, 0xffffff); b.fillRect(53, 19, 2, 1, 0xf08a2c); b.fillRect(47, 27, 1, 1, 0xf08a2c);
    box(b, 34, 36, 12, 8, STONE); cup(b, 37, 30);
  },
  library(b, c) {
    shell(b, 0x6d7f74, 0x6b4630); const books = [c.cloth[2], 0xb3342c, 0x3f6fae, 0xd9a83f, 0x4f8f4f, 0x7a4f8f, CREAM];
    for (const left of [4, 50]) {
      b.fillRect(left, 3, 26, 34, DARK); for (let shelf = 0; shelf < 3; shelf++) { const y = 5 + shelf * 11; b.fillRect(left + 1, y + 9, 24, 1, WOOD); for (let i = 0; i < 8; i++) { const h = 6 + ((i * 5 + shelf * 3 + left) % 4); if ((i + shelf + left) % 7) b.fillRect(left + 1 + i * 3, y + 9 - h, 2, h, books[(i * 3 + shelf + left) % books.length]!); } }
    }
    box(b, 32, 30, 16, 3, WOOD); b.fillRect(39, 33, 2, 9, DARK); b.fillRect(35, 27, 5, 3, 0xffffff); b.fillRect(41, 27, 5, 3, 0xffffff); b.fillRect(40, 28, 1, 2, DARK); windowAt(b, 35, 7); candle(b, 33, 26);
  },
  costumes(b, c) {
    shell(b, 0x9a7486, 0x8b5d3a); b.fillRect(4, 8, 46, 2, STEEL);
    [c.cloth[2], 0xb3342c, 0xe8e0d0, 0x4f8f4f, 0x7a4f8f].forEach((k, i) => { const x = 6 + i * 9; b.fillRect(x + 2, 10, 3, 1, DARK); b.fillRect(x, 11, 7, 17, k); b.fillRect(x, 11, 2, 17, shade(k, 1.2)); b.fillRect(x, 22, 7, 1, shade(k, 0.75)); });
    // A mirror, a false beard and somebody else's halo.
    b.fillRect(57, 6, 16, 28, GOLD); b.fillRect(59, 8, 12, 24, 0xbfe0e6); b.line(61, 20, 68, 11, 0xffffff);
    b.fillRect(24, 23, 8, 2, GOLD); box(b, 10, 34, 24, 9, WOOD); b.fillRect(20, 37, 3, 2, GOLD); b.fillRect(13, 31, 8, 3, 0xb0622c); b.fillRect(15, 34, 4, 2, 0xb0622c); b.fillRect(23, 32, 8, 1, GOLD); b.fillRect(24, 31, 6, 1, FLAME);
    box(b, 42, 40, 9, 4, CREAM); b.fillRect(44, 37, 5, 3, 0xb3342c);
  },
  press(b, c) {
    shell(b, 0x8a8478, 0x6b4630); windowAt(b, 4, 6);
    b.fillRect(26, 6, 3, 36, DARK); b.fillRect(50, 6, 3, 36, DARK); box(b, 24, 5, 31, 4, WOOD); b.fillRect(38, 9, 3, 12, STEEL); for (let y = 10; y < 20; y += 3) b.fillRect(37, y, 5, 1, shade(STEEL, 0.7));
    b.fillRect(40, 15, 17, 2, WOOD); box(b, 30, 21, 19, 3, DARK); b.fillRect(31, 26, 17, 2, CREAM); box(b, 27, 28, 25, 5, WOOD);
    b.fillRect(59, 9, 20, 1, DARK); for (const x of [61, 70]) { b.fillRect(x, 10, 7, 9, CREAM); b.fillRect(x + 1, 11, 5, 2, DARK); for (const y of [14, 16]) b.fillRect(x + 1, y, 5, 1, 0x9a8f7a); }
    for (let i = 0; i < 4; i++) box(b, 59 + (i % 2), 39 - i * 2, 15, 3, CREAM); b.fillRect(6, 33, 9, 10, c.cloth[1]); b.fillRect(6, 33, 9, 2, 0x1b1a22);
  },
  pages(b, c) {
    shell(b, 0x9c8462, 0x8a6238);
    // Rafters, two straw beds and a ladder.
    b.line(0, 14, 40, 0, DARK); b.line(0, 15, 40, 1, DARK); b.line(80, 14, 40, 0, DARK); b.line(80, 15, 40, 1, DARK); windowAt(b, 36, 7);
    for (const x of [4, 28]) { box(b, x, 34, 20, 6, STRAW); b.fillRect(x + 6, 32, 14, 5, x === 4 ? c.cloth[2] : 0xb3342c); b.fillRect(x + 1, 31, 5, 4, SKIN); b.fillRect(x + 1, 30, 5, 2, x === 4 ? 0x3a2618 : 0xd08a3a); for (let i = 0; i < 4; i++) b.fillRect(x + 2 + i * 5, 40, 1, 1, STRAW); }
    b.fillRect(62, 10, 2, 34, WOOD); b.fillRect(72, 10, 2, 34, WOOD); for (let y = 14; y < 43; y += 5) b.fillRect(64, y, 8, 2, shade(WOOD, 0.85));
    b.fillRect(52, 36, 6, 6, 0x7a4f8f); b.fillRect(53, 34, 4, 2, 0x7a4f8f); candle(b, 55, 26); b.fillRect(53, 30, 5, 1, WOOD);
  },
};

export function roomArt(id: string, c: Livery): PixelBuffer {
  const paint = PAINT[id];
  if (!paint) throw new Error(`No picture of a room called ${id}`);
  const b = new PixelBuffer(ROOM_ART.w, ROOM_ART.h);
  paint(b, c);
  return b;
}
/** A room with nothing in it but a bucket. */
export function emptyRoomArt(): PixelBuffer {
  const b = new PixelBuffer(ROOM_ART.w, ROOM_ART.h);
  shell(b, 0x4b4a5a, 0x3e3a46); b.line(0, 6, 9, 0, 0x8d8a9c); b.line(0, 11, 16, 0, 0x8d8a9c); b.line(4, 8, 10, 6, 0x8d8a9c);
  box(b, 52, 35, 9, 8, STEEL); b.fillRect(53, 36, 7, 1, WATER); b.fillRect(56, 28, 1, 3, WATER, 0.8); b.fillRect(56, 14, 1, 3, WATER, 0.6);
  return b;
}
