// src/art/knights/village/homes.ts — where the families live: a cottage in one of three shapes, its frame while it goes up, the
// barn they sleep in before that, and one thing in the yard that says whose it is. They stand on plots (plots.ts), not in the
// town, so they are not buildings: nothing in the Build tray or the catalogue knows about them.
import { mix, noise2, shade } from '../../pixel';
import type { Livery } from '../palette';
import { archV, chimney, daub, fence, gableU, gableV, lampU, lampV, Lot, MEDIEVAL as M, place, planks, prop, thatch, timbers, walls, type Block, type LotArt, type LotPainter } from './parts';
import type { Season } from './seasons';

/** What stands in a family's yard. */
export const YARD_IDS = ['turnips', 'ducks', 'horses', 'drill', 'linen', 'anvil', 'sheep', 'wares', 'garden', 'logs', 'hives', 'kiln', 'targets', 'barrels', 'herbs', 'stage', 'snares'] as const;
export type YardId = (typeof YARD_IDS)[number];
export interface HomeLook { shape: 0 | 1 | 2; door: number; yard: YardId }

/** How many tiles each side. Where they go on a plot is `HOMESTEADS` in plots.ts. */
export const HOME_TILES = 2, YARD_TILES = 1, BARN_TILES = 2;
/** The barn is on the lane west of Hobb's land, which nobody can win or lose. `path` is from the lane round to its door. */
export const BARN = { gx: 8, gy: 24, path: [{ x: 10, y: 24 }, { x: 10, y: 25 }, { x: 10, y: 26 }, { x: 9, y: 26 }] } as const;

const block = (u0: number, v0: number, u1: number, v1: number, h: number): Block => ({ u0, v0, u1, v1, h });
const LEAVES = { g: 0x4f9c35, G: 0xb9e58a };
const SHAPES = [
  { b: block(12, 8, 50, 38, 19), roof: M.thatch, wall: M.plaster, rise: 19, ridge: 'u', door: 12, window: 27 },
  { b: block(8, 10, 42, 46, 21), roof: 0xc9a04a, wall: 0xe6d3b0, rise: 20, ridge: 'v', door: 20, window: 5 },
  { b: block(10, 8, 52, 36, 17), roof: 0xbd9a55, wall: 0xdcd5c2, rise: 17, ridge: 'u', door: 12, window: 27 },
] as const;

/** Thatch, timber, a door in their own colour, smoke, and a few rows of something green. */
export function cottageArt({ shape, door }: Pick<HomeLook, 'shape' | 'door'>, c: Livery, season: Season = 'summer'): LotArt {
  const lot = new Lot(HOME_TILES, HOME_TILES, c, season), s = SHAPES[shape], { b } = s, { snow } = lot.look, bed = shape === 1 ? 46 : 40;
  lot.lawn(); lot.yard(b.u0 + 4, b.v1 - 2, b.u1 + 4, 61);
  if (shape === 2) lot.layer((l) => { const lean = block(44, 14, 60, 36, 11); walls(l, lean, M.plank, planks); gableU(l, lean, 8, shade(M.thatch, 0.92), M.plank, thatch, 3); });
  lot.shadow(b);
  lot.layer((l) => { walls(l, b, s.wall, daub); timbers(l, b); (s.ridge === 'v' ? gableV : gableU)(l, b, s.rise, s.roof, s.wall, thatch, 4); });
  lot.layer((l) => { archV(l, b.v1, b.u0 + s.door, 8, 13, door, M.timber); lampV(l, b.v1, b.u0 + s.window, 7, 7, 7); if (shape !== 2) lampU(l, b.u1, b.v0 + 11, 7, 7, 7); });
  chimney(lot, b.u0 + 7, b.v0 + 7, b.h + 6, b.h + 26);
  lot.layer((l) => l.top(bed, 46, 61, 61, 0, snow ? 0x9a8c86 : 0x6b4a30));
  if (!snow) for (let v = 49; v < 61; v += 5) for (let u = bed + 3; u < 60; u += 5) lot.layer((l) => prop(l, season === 'blossom' ? ['g'] : ['.g.', 'gGg', '.g.'], LEAVES, u, v));
  if (shape === 0) lot.layer((l) => { for (let i = 0; i < 4; i++) l.box(8 + (i % 2), 48 + i * 3, 20, 50 + i * 3, 0, 4 + (i % 2) * 2, { top: 0xcf9c68, left: M.plank, right: M.timber }); });
  if (shape === 1) { place(lot, 'barrel', 45, 40); place(lot, 'hay', 10, 57); }
  if (shape === 2) { place(lot, 'crate', 14, 45); lot.layer((l) => fence(l, [[36, 61], [36, 44]])); }
  return lot.finish();
}

/** The frame of a house, with the thatch still in a heap. */
export function frameArt(c: Livery, season: Season = 'summer'): LotArt {
  const lot = new Lot(HOME_TILES, HOME_TILES, c, season), b = block(12, 8, 50, 38, 19), ridge = b.h + 17, mid = 23;
  lot.lawn(); lot.yard(8, 6, 58, 58);
  lot.layer((l) => {
    for (const [u, v] of [[12, 8], [50, 8], [12, 38], [31, 38], [50, 38], [50, mid]] as const) l.line([u, v, 0], [u, v, b.h], M.timber);
    for (const [[pu, pv], [qu, qv]] of [[[12, 38], [50, 38]], [[50, 8], [50, 38]], [[12, 8], [12, 38]], [[12, 8], [50, 8]]] as const) l.line([pu, pv, b.h], [qu, qv, b.h], M.plank);
    for (let u = 12; u <= 50; u += 9.5) { l.line([u, 38, b.h], [u, mid, ridge], M.plank); l.line([u, 8, b.h], [u, mid, ridge], M.plank); }
    l.line([12, mid, ridge], [50, mid, ridge], M.plank);
  });
  lot.layer((l) => walls(l, block(12, 8, 50, 38, 8), M.plaster, daub));
  place(lot, 'hay', 14, 54); place(lot, 'hay', 24, 57); place(lot, 'crate', 54, 48);
  return lot.finish();
}

/** Where everybody sleeps until they have somewhere better: planks, thatch, a big open door and a lot of straw. */
export function barnArt(c: Livery, season: Season = 'summer'): LotArt {
  const lot = new Lot(BARN_TILES, BARN_TILES, c, season), b = block(8, 6, 56, 44, 24), wood = 0x8a5236;
  lot.lawn(); lot.yard(12, 42, 58, 61); lot.shadow(b);
  lot.layer((l) => { walls(l, b, wood, planks); gableV(l, b, 24, M.thatch, wood, thatch, 4); });
  lot.layer((l) => {
    l.wallV(b.v1, 21, 43, 0, 19, 0x3b2a2a); for (const u of [19, 43]) l.wallV(b.v1, u, u + 2, 0, 21, M.straw); l.wallV(b.v1, 19, 45, 19, 21, M.straw);
    l.wallV(b.v1, 27, 37, 28, 36, 0x3b2a2a); lampV(l, b.v1, 11, 9, 6, 7);
  });
  lot.layer((l) => { l.wallV(b.v1 + 1, 23, 31, 0, 5, M.straw); l.wallV(b.v1 + 1, 25, 29, 5, 7, 0xf8e08c); });
  place(lot, 'hay', 50, 52); place(lot, 'hay', 14, 56); place(lot, 'barrel', 56, 46);
  return lot.finish();
}

// ── Yards ──────────────────────────────────────────────────────────────────

const TARGET = ['.wwww.', 'wrrrrw', 'wrwwrw', 'wrwwrw', 'wrrrrw', '.wwww.'];
const DUMMY = ['..yyy..', '..yYy..', '..yyy..', 'wwwywww', '.yYyys.', '.yrrys.', '.yrrys.', '.yyyss.', '...w...', '...w...', '..www..'], DUMMY_PAL = { y: 0xe2b94f, Y: 0xf8e08c, s: 0xb58631, w: 0x7d4e35, r: 0xd2403a };
const HIVE = ['...yyy...', '..yYYyy..', '.yyyyyys.', '.yYyyyys.', 'yyyyyyyss', 'yYykkyyss', 'yyykkysss', '.wwwwwww.', '..w...w..'], HIVE_PAL = { y: 0xe2b94f, Y: 0xf8e08c, s: 0xb58631, k: 0x3a2a24, w: 0x7d4e35 };
const TURNIP = ['...g.g...', '..ggGgg..', '...ggg...', '..ppppp..', '.pPPpppp.', '.pPppppv.', '.wwwwwvv.', '..wwwww..', '...www...', '....w....'], TURNIP_PAL = { g: 0x4f9c35, G: 0x8fd35f, p: 0xb05a9a, P: 0xd98ac4, v: 0x8a3f78, w: 0xf6ecd6 };
const FLOWER = ['.f.', 'fYf', '.f.', '.g.'];

type Yard = (lot: Lot, l1: (paint: (l: LotPainter) => void) => void) => void;
/** One tile each: 32 units by 32. */
const YARDS: Readonly<Record<YardId, Yard>> = {
  // The very large one, on a cushion of straw.
  turnips: (lot, on) => { place(lot, 'hay', 16, 20); on((l) => prop(l, TURNIP, TURNIP_PAL, 16, 17, 3)); place(lot, 'crate', 26, 24); },
  ducks: (lot, on) => { const ice = lot.look.snow; lot.iso.top(5, 6, 28, 27, 0, 0, (u, v, x, y) => (Math.hypot(u - 16.5, (v - 16.5) * 1.1) < 10.5 + noise2(x >> 1, y, 471) * 2 ? (ice ? 0xcfe6f4 : noise2(x >> 2, y, 472) > 0.82 ? 0xa8dcf5 : 0x5aa7d6) : lot.look.grass.mid)); on((l) => { for (const [u, v] of [[6, 24], [9, 27], [27, 7]] as const) prop(l, ['r.r', 'rgr', 'g.g', 'g.g'], { r: 0x7d4e35, g: 0x5d8a3c }, u, v); }); },
  horses: (lot, on) => { on((l) => { l.box(6, 8, 27, 14, 0, 6, { top: lot.look.snow ? 0xd6ecf8 : 0x6db4e0, left: M.plank, right: M.timber }); }); place(lot, 'hay', 14, 25); place(lot, 'hay', 23, 22); },
  drill: (lot, on) => { lot.yard(2, 2, 30, 30, M.sandDark, shade(M.sandDark, 0.85)); on((l) => prop(l, DUMMY, DUMMY_PAL, 11, 12)); place(lot, 'rack', 24, 18); },
  linen: (lot, on) => {
    const cloths = [0xf6ecd6, 0x3f7fa8, 0xd2734f];
    on((l) => { l.line([4, 14, 0], [4, 14, 19], M.timber); l.line([29, 14, 0], [29, 14, 19], M.timber); l.line([4, 14, 18], [29, 14, 18], 0xf6ecd6); });
    cloths.forEach((c, i) => on((l) => l.wallV(14, 6 + i * 8, 12 + i * 8, 5 + (i % 2) * 3, 18, c, (a) => (Math.floor(a) % 5 === 0 ? shade(c, 0.86) : c))));
    place(lot, 'crate', 22, 27);
  },
  anvil: (lot, on) => {
    lot.yard(2, 2, 30, 30, 0x8b7a68, 0x6f6052);
    on((l) => { l.box(5, 5, 15, 15, 0, 9, { top: 0x3a3038, left: M.stoneDark, right: shade(M.stoneDark, 0.76) }); prop(l, ['.rYr.', 'rYYYr', 'orrro'], { r: 0xff9a2e, Y: 0xffe07a, o: 0xd2401f }, 10, 10, 9); });
    on((l) => { l.box(20, 19, 25, 24, 0, 6, { top: M.plank, left: M.plank, right: M.timber }); prop(l, ['iiiiiiii', '.iIIiii.', '...ii...', '..iiii..'], { i: 0x4a4d60, I: 0x9aa0b8 }, 22, 21, 6); });
    lot.mark('smoke', 10, 10, 14);
  },
  sheep: (lot, on) => { on((l) => { l.box(6, 6, 26, 11, 0, 5, { top: M.straw, left: M.plank, right: M.timber }); }); on((l) => fence(l, [[4, 28], [4, 20], [16, 20]])); place(lot, 'hay', 22, 24); },
  wares: (lot, on) => {
    on((l) => { l.box(7, 10, 27, 18, 5, 8, { top: 0xcf9c68, left: M.plank, right: M.timber }); for (const u of [8, 26]) l.line([u, 18, 0], [u, 18, 22], M.timber); });
    on((l) => { for (let i = 0; i < 5; i++) prop(l, ['cc', 'cc'], { c: [0xd2403a, 0x3f7fa8, 0xf4cf62, 0x5f9c93, 0xe8a7a0][i]! }, 10 + i * 4, 14, 8); l.poly([[5, 7, 26], [29, 7, 26], [29, 20, 21], [5, 20, 21]], 0x2f7a5a); for (let u = 5; u < 29; u += 8) l.poly([[u, 7, 26], [u + 4, 7, 26], [u + 4, 20, 21], [u, 20, 21]], 0xf6ecd6); });
    place(lot, 'crate', 24, 28);
  },
  garden: (lot, on) => { on((l) => l.top(4, 4, 28, 28, 0, lot.look.snow ? 0x9a8c86 : 0x6b4a30)); if (!lot.look.snow) for (let v = 9; v < 28; v += 6) for (let u = 8; u < 28; u += 6) on((l) => prop(l, ['.g.', 'gGg', 'ggg'], LEAVES, u, v)); on((l) => fence(l, [[3, 29], [3, 3], [29, 3]])); },
  logs: (_lot, on) => {
    on((l) => { for (const [v, z] of [[8, 0], [13, 0], [18, 0], [10.5, 4], [15.5, 4], [13, 8]] as const) l.box(5, v, 25, v + 4.4, z, z + 4, { top: 0xb98a58, left: M.plank, right: 0xe6c794 }); });
    on((l) => { l.box(12, 25, 17, 30, 0, 5, { top: 0xe6c794, left: M.plank, right: M.timber }); l.line([15, 27, 5], [21, 27, 13], M.plank); prop(l, ['ii', 'ii', 'i.'], { i: 0xc3cbd9 }, 15, 27, 6); });
  },
  hives: (lot, on) => {
    for (const [u, v] of [[9, 9], [22, 8], [15, 20]] as const) on((l) => prop(l, HIVE, HIVE_PAL, u, v));
    if (!lot.look.snow) for (const [i, [u, v]] of ([[5, 18], [7, 26], [24, 16], [28, 22], [22, 28], [28, 13], [12, 29]] as const).entries()) on((l) => prop(l, FLOWER, { f: [0xf7a8c8, 0xffffff, 0xc9a5ec][i % 3]!, Y: 0xffd84f, g: 0x4f9c35 }, u, v));
  },
  // A turf mound that is meant to smoke.
  kiln: (lot, on) => {
    lot.yard(2, 2, 30, 30, 0x5a4a44, 0x453832);
    on((l) => { for (let i = 0; i < 7; i++) { const r = 11 - i * 1.3, z = i * 2.4; l.box(15 - r, 15 - r, 15 + r, 15 + r, z, z + 2.4, { top: i === 6 ? 0x2a222c : 0x6a5a40, left: 0x7a6a48, right: 0x54472f }); } l.wallV(26, 12.5, 17.5, 0, 5, 0xff9a2e); });
    lot.mark('smoke', 15, 15, 18); lot.mark('smoke', 12, 18, 13);
  },
  targets: (_lot, on) => {
    on((l) => { l.box(6, 8, 13, 24, 0, 18, { top: mix(M.straw, 0xffffff, 0.35), left: M.straw, right: shade(M.straw, 0.84) }); const q = l.p(13, 16, 10); l.buf.sprite(TARGET, { w: 0xfaf3e2, r: 0xd2403a }, Math.round(q.x) - 3, Math.round(q.y) - 3); l.line([13, 15, 10], [20, 15, 12], M.timber); l.dot(20, 15, 12, 0xffffff); });
    // The chair.
    on((l) => { for (const [u, v] of [[23, 22], [28, 22], [23, 27], [28, 27]] as const) l.line([u, v, 0], [u, v, 5], M.plank); l.box(22.5, 21.5, 28.5, 27.5, 5, 6, { top: 0xcf9c68, left: M.plank, right: M.timber }); l.line([23, 22, 5], [24, 20, 13], M.plank); l.line([28, 22, 5], [26, 21, 11], M.plank); });
  },
  barrels: (lot) => { for (const [u, v] of [[8, 9], [16, 8], [24, 9], [11, 17], [20, 17], [15, 26]] as const) place(lot, 'barrel', u, v); },
  herbs: (lot, on) => { on((l) => { for (const [u, v] of [[4, 5], [18, 5], [4, 19], [18, 19]] as const) l.box(u, v, u + 10, v + 9, 0, 3, { top: lot.look.snow ? 0xe6eef6 : 0x5a3d28, left: M.plank, right: M.timber }); }); if (!lot.look.snow) for (const [i, [u, v]] of ([[7, 8], [11, 11], [21, 8], [25, 11], [7, 22], [11, 25], [21, 22], [25, 25]] as const).entries()) on((l) => prop(l, ['.g.', 'gGg', '.g.'], { g: 0x4f9c35, G: [0xc9a5ec, 0xf7f3c0, 0xf09a8a][i % 3]! }, u, v, 3)); },
  stage: (_lot, on) => {
    on((l) => l.box(3, 8, 29, 27, 0, 5, { top: 0xcf9c68, left: M.plank, right: M.timber }, { left: planks(M.plank) }));
    on((l) => { l.wallV(9, 4, 28, 5, 26, 0x5f9fd0, (a, z) => (z > 20 ? 0xf4cf62 : z < 10 + Math.sin(a / 3) * 2 ? 0x5d9a45 : 0x8cc4ea)); });
    on((l) => { l.wallV(12, 3, 8, 5, 26, 0xb02f4a, (a) => (Math.floor(a) % 3 ? 0xb02f4a : 0x86203a)); l.wallV(12, 24, 29, 5, 26, 0xb02f4a, (a) => (Math.floor(a) % 3 ? 0xb02f4a : 0x86203a)); l.wallV(12, 3, 29, 24, 28, 0xf4cf62); });
  },
  // Rope, a great deal of rope, and something under a sheet.
  snares: (_lot, on) => {
    on((l) => { l.line([6, 8, 0], [6, 8, 20], M.timber); l.line([28, 8, 0], [28, 8, 20], M.timber); l.line([6, 8, 19], [28, 8, 19], M.plank); });
    on((l) => { for (const [i, u] of [9, 15, 21].entries()) prop(l, ['.r.', 'r.r', 'r.r', 'r.r', '.r.'], { r: i % 2 ? 0xc4a76c : 0xdfc78f }, u, 8, 13); });
    on((l) => { prop(l, ['...sssss...', '.sSSssssss.', 'sSSsssssssd', 'ssssssssddd'], { s: 0x7a8a6a, S: 0x9aab86, d: 0x5a6a4c }, 16, 22); prop(l, ['h.h', '.hh'], { h: 0xd8b07a }, 23, 17, 4); });
  },
};

export function yardArt(id: YardId, c: Livery, season: Season = 'summer'): LotArt {
  const lot = new Lot(YARD_TILES, YARD_TILES, c, season);
  lot.lawn(); YARDS[id](lot, (paint) => lot.layer(paint));
  return lot.finish();
}
/** The colours in a home that shine after dark, over what `litColours` has for any window. */
export const YARD_LIT: ReadonlySet<number> = new Set([0xff9a2e, 0xffe07a, 0xd2401f]);
