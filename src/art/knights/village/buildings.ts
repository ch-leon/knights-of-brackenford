// src/art/knights/village/buildings.ts — how each building is put together, back to front.
// Coordinates are ground units: 32 to a tile, u down-right, v down-left, z up.
import { mix, noise2, shade } from '../../pixel';
import { pmod, type IsoPainter } from '../../grounds/iso3d';
import { isTrimAt } from '../arms';
import { emblemAt, emblemSize } from '../gear';
import type { Livery } from '../palette';
import { building, type BuildingId } from './catalogue';
import { snowTone, type Season } from './seasons';
import {
  archV, battlements, chimney, daub, fence, flagpole, gableU, gableV, hipRoof, lampU, lampV, Lot, masonry, MEDIEVAL as M,
  place, planks, prop, slit, thatch, timbers, walls, type Block, type LotArt,
} from './parts';

const TARGET = ['.wwww.', 'wrrrrw', 'wrwwrw', 'wrwwrw', 'wrrrrw', '.wwww.'];
const DUMMY = ['..yyy..', '..yYy..', '..yyy..', 'wwwywww', '.yYyys.', '.yrrys.', '.yrrys.', '.yyyss.', '...w...', '...w...', '..www..'];
const DUMMY_PAL = { y: 0xe2b94f, Y: 0xf8e08c, s: 0xb58631, w: 0x7d4e35, r: 0xd2403a };

const block = (u0: number, v0: number, u1: number, v1: number, h: number): Block => ({ u0, v0, u1, v1, h });

/** A strip of house cloth hung on the lit wall. */
function drape(l: IsoPainter, c: Livery, v: number, u: number, z0: number, z1: number, w = 7): void {
  l.wallV(v, u, u + w, z0 + 2, z1, c.cloth[2], (a) => (a < u + 2 ? c.cloth[3] : a > u + w - 1.5 ? c.cloth[1] : c.cloth[2]));
  l.wallV(v, u, u + 2.5, z0, z0 + 2, c.cloth[3]); l.wallV(v, u + w - 2.5, u + w, z0, z0 + 2, c.cloth[1]);
  l.wallV(v, u, u + w, z1 - 1, z1, c.trim[3]);
  l.wallV(v, u + w / 2 - 1, u + w / 2 + 1, z0 + 5, z1 - 4, c.trim[2]); l.wallV(v, u + 1.5, u + w - 1.5, (z0 + z1) / 2, (z0 + z1) / 2 + 2, c.trim[2]);
}

/** The house's own banner, hung flat on the lit wall: its pattern, and its badge in the middle. Only a house with a badge has one. */
function arms(l: IsoPainter, c: Livery, v: number, u0: number, z0: number, z1: number, w: number): void {
  const { badge, pattern = 'plain' } = c;
  if (!badge) return;
  const { w: bw, h: bh } = emblemSize(badge), left = Math.floor(u0 + (w - bw) / 2), top = Math.floor((z0 + z1 + bh) / 2);
  const on = (a: number, z: number): boolean => emblemAt(badge, Math.floor(a) - left, top - Math.floor(z));
  l.wallV(v, u0, u0 + w, z0, z1, c.cloth[2], (a, z) => {
    if (on(a, z)) return c.trim[4];
    if (on(a - 1, z) || on(a + 1, z) || on(a, z - 1) || on(a, z + 1)) return c.cloth[0];
    if (a < u0 + 1 || a > u0 + w - 1 || z > z1 - 1) return c.trim[2];
    return (isTrimAt(pattern, ((a - u0) / w) * 2 - 1, ((z1 - z) / (z1 - z0)) * 2 - 1) ? c.trim : c.cloth)[a < u0 + w * 0.7 ? 3 : 2];
  });
}

function cottage(lot: Lot, b: Block, roof: number, o: { wall?: number; ridge?: 'u' | 'v'; rise?: number; straw?: boolean; stone?: boolean } = {}): void {
  const wall = o.wall ?? M.plaster, rise = o.rise ?? 18, skin = o.straw ? thatch : undefined;
  lot.shadow(b);
  lot.layer((l) => {
    walls(l, b, wall, o.stone ? masonry : daub);
    if (!o.stone) timbers(l, b);
    if (o.ridge === 'v') gableV(l, b, rise, roof, wall, skin, 4); else gableU(l, b, rise, roof, wall, skin, 4);
  });
}

type Recipe = (lot: Lot) => void;
const RECIPES: Readonly<Record<BuildingId, Recipe>> = {
  keep(lot) {
    const { U, V, c } = lot, e = 8, t = 24, H = 30;
    lot.lawn();
    lot.paved(e, e, U - e, V - e);
    lot.shadow(block(e, e, U - e, V - e, 40));
    const tower = (u: number, v: number, h: number, slits: boolean): void => {
      const b = block(u, v, u + t, v + t, h);
      lot.layer((l) => {
        walls(l, b, M.stone, masonry); battlements(l, b, M.stone);
        if (slits) slit(l, b, h - 18);
      });
      lot.layer((l) => hipRoof(l, block(u + 4, v + 4, u + t - 4, v + t - 4, h + 2), 24, c.cloth[2], undefined, 2));
      flagpole(lot, u + t / 2, v + t / 2, h + 26, h + 38);
    };
    const curtain = (b: Block): void => lot.layer((l) => { walls(l, b, shade(M.stone, 0.97), masonry); battlements(l, b, M.stone, 9); });
    tower(e, e, 52, false);
    curtain(block(e + t, e + 4, U - e - t, e + 14, H)); curtain(block(e + 4, e + t, e + 14, V - e - t, H));
    tower(U - e - t, e, 52, true); tower(e, V - e - t, 52, true);
    // The great tower, with a lower hall against it.
    const great = block(38, 36, 82, 80, 84);
    lot.layer((l) => {
      walls(l, great, M.stone, masonry); battlements(l, great, M.stone, 9);
      arms(l, c, great.v1, 53.5, 53, 79, 13);
      for (const z of [44, 62]) { lampV(l, great.v1, great.u0 + 8, z, 7, 10); lampV(l, great.v1, great.u1 - 15, z, 7, 10); lampU(l, great.u1, great.v0 + 18, z, 7, 10); }
    });
    lot.layer((l) => hipRoof(l, block(45, 43, 75, 73, 86), 28, c.cloth[2], undefined, 2));
    flagpole(lot, 60, 58, 114, 130);
    lot.layer((l) => { const hall = block(40, 80, 80, 98, 34); walls(l, hall, M.stone, masonry); gableU(l, hall, 14, M.clay, M.stone); });
    curtain(block(U - e - 14, e + t, U - e - 4, V - e - t, H));
    curtain(block(e + t, V - e - 14, U - e - t, V - e - 4, H));
    // Gatehouse, facing the village square.
    const gate = block(46, V - 26, 82, V - 6, 44);
    lot.layer((l) => {
      walls(l, gate, M.stone, masonry); battlements(l, gate, M.stone);
      archV(l, gate.v1, 57, 14, 22); drape(l, c, gate.v1, 47.5, 14, 34, 7); drape(l, c, gate.v1, 74, 14, 34, 7);
      l.wallV(gate.v1, 57, 71, 30, 37, c.cloth[2]); l.wallV(gate.v1, 62, 66, 31, 36, c.trim[3]);
    });
    tower(U - e - t, V - e - t, 56, true);
  },

  tiltyard(lot) {
    const { U, V, c } = lot, mid = V / 2;
    lot.lawn(); lot.yard(3, 5, U - 3, V - 5, M.sand, M.sandDark);
    // Hoof lines worn either side of the rail.
    for (const v of [mid - 16, mid + 16]) lot.iso.top(16, v - 4, U - 16, v + 4, 0, M.sandDark, (u, _v, x, y) => (noise2(Math.floor(u / 2), y, 91) < 0.45 && noise2(x, y, 92) < 0.7 ? M.sandDark : M.sand));
    // The stand along the back: three steps under a striped awning.
    lot.layer((l) => {
      for (let i = 0; i < 3; i++) l.box(50, 6 + i * 5, 142, 11 + i * 5, 0, 15 - i * 5, { top: mix(M.plank, 0xffffff, 0.2), left: M.plank, right: shade(M.plank, 0.75) }, { left: planks(M.plank) });
      for (let u = 54, i = 0; u < 138; u += 5, i++) for (const [v, z] of [[9, 15], [14, 10]] as const) {
        const q = l.p(u + (v === 14 ? 2 : 0), v, z), n = noise2(i, v, 93);
        l.buf.fillRect(Math.round(q.x), Math.round(q.y) - 6, 3, 4, [c.cloth[2], 0xd2734f, 0x6b86c9, 0xe3bb58, 0x8fb56b][Math.floor(n * 5)]);
        l.buf.fillRect(Math.round(q.x), Math.round(q.y) - 9, 3, 3, n > 0.5 ? 0xf0b58c : 0xc98a60);
      }
    });
    lot.layer((l) => {
      for (const u of [50, 80, 111, 141]) l.line([u, 6, 0], [u, 6, 33], M.plank);
      l.poly([[48, 4, 36], [144, 4, 36], [144, 17, 30], [48, 17, 30]], c.cloth[2]);
      for (let u = 48; u < 144; u += 16) l.poly([[u, 4, 36], [u + 8, 4, 36], [u + 8, 17, 30], [u, 17, 30]], 0xf6ecd6);
      for (let u = 48; u < 144; u += 8) l.wallV(17, u, u + 8, 27, 30, u % 16 ? c.cloth[1] : 0xdccfb4);
    });
    // The tilt itself: a painted barrier down the middle.
    lot.layer((l) => {
      l.box(18, mid - 1, U - 18, mid + 1, 3, 11, { top: c.trim[3], left: c.cloth[2], right: c.cloth[1] },
        { left: (a) => (pmod(a, 16) < 8 ? c.cloth[2] : 0xf6ecd6) });
      for (let u = 18; u <= U - 18; u += 26) l.box(u, mid - 1.5, u + 2.5, mid + 1.5, 0, 13, { top: 0xf4cf62, left: M.plank, right: shade(M.plank, 0.7) });
    });
    // Quintain: a swinging shield and a sandbag.
    lot.layer((l) => {
      l.line([172, 74, 0], [172, 74, 26], M.timber); l.line([172.5, 73.5, 0], [172.5, 73.5, 26], M.timber); l.line([162, 80, 25], [182, 68, 25], M.plank);
      prop(l, ['.ss.', 'ssss', 'sssd', '.dd.'], { s: 0xc9a873, d: 0x96794a }, 182, 68, 16);
      prop(l, ['ccccc', 'cTTTc', 'cTcTc', 'cTTTc', '.ccc.', '..c..'], { c: c.cloth[2], T: c.trim[3] }, 162, 80, 16);
    });
    lot.layer((l) => fence(l, [[4, 6], [4, V - 5], [70, V - 5]])); lot.layer((l) => fence(l, [[104, V - 5], [U - 4, V - 5], [U - 4, 6]]));
    for (const [u, v] of [[6, 7], [U - 6, 8], [70, V - 6], [104, V - 6]]) flagpole(lot, u, v, 0, 34);
    place(lot, 'hay', 14, 20);
  },

  sparringRing(lot) {
    const { U, V, c } = lot;
    lot.lawn(); lot.yard(5, 5, U - 5, V - 5, M.sand, M.sandDark);
    const post = (u: number, v: number): void => lot.layer((l) => { l.box(u - 1.5, v - 1.5, u + 1.5, v + 1.5, 0, 14, { top: c.trim[3], left: c.cloth[2], right: c.cloth[1] }); });
    const rope = (a: [number, number], b: [number, number]): void => { for (const z of [6, 11]) lot.iso.line([...a, z], [...b, z], z === 11 ? 0xf6ecd6 : 0xcdb98f); };
    post(9, 9); rope([9, 9], [55, 9]); rope([9, 9], [9, 55]); post(55, 9); post(9, 55);
    place(lot, 'rack', 18, 14);
    lot.layer((l) => prop(l, DUMMY, DUMMY_PAL, 36, 28));
    lot.layer((l) => { l.line([27, 42, 1], [40, 46, 1], 0xe8edf5); l.line([27, 46, 1], [38, 38, 1], 0xc3cbd9); });
    rope([9, 55], [30, 55]); rope([55, 9], [55, 55]); rope([42, 55], [55, 55]); post(55, 55);
  },

  archeryButts(lot) {
    const { U, V, c } = lot;
    lot.lawn(); lot.yard(U - 24, 6, U - 5, V - 6);
    lot.iso.line([U - 26, 8, 0], [U - 26, V - 8, 0], 0xf6ecd6);
    // Straw butts at the far end, arrows already in them.
    [12, 32, 52].forEach((v, i) => lot.layer((l) => {
      const u = 13 - (i % 2) * 2, b = block(u - 5, v - 8, u + 4, v + 8, 18);
      l.box(b.u0, b.v0, b.u1, b.v1, 0, b.h, { top: mix(M.straw, 0xffffff, 0.35), left: M.straw, right: shade(M.straw, 0.84) }, { right: (_a, z) => (pmod(z, 4) < 1 ? shade(M.straw, 0.66) : shade(M.straw, 0.9)) });
      const q = l.p(b.u1, v, 10);
      l.buf.sprite(TARGET, { w: 0xfaf3e2, r: i === 1 ? c.cloth[2] : 0xd2403a }, Math.round(q.x) - 3, Math.round(q.y) - 3);
      l.line([b.u1, v - 1, 10], [b.u1 + 7, v - 1, 12], M.timber); l.dot(b.u1 + 7, v - 1, 12, 0xffffff);
      if (i !== 1) l.line([b.u1, v + 3, 7], [b.u1 + 6, v + 3, 8], M.timber);
    }));
    place(lot, 'rack', U - 14, 16); place(lot, 'barrel', U - 12, V - 14);
    flagpole(lot, 6, 6, 0, 30);
  },

  pellYard(lot) {
    const { U, V, c } = lot;
    lot.lawn(); lot.yard(4, 4, U - 4, V - 4, M.sandDark, shade(M.sandDark, 0.85));
    lot.layer((l) => fence(l, [[4, V - 6], [4, 4], [U - 4, 4]]));
    lot.layer((l) => {
      for (const u of [40, 52]) l.box(u, 10, u + 2, 12, 0, 15, { top: M.plank, left: M.plank, right: M.timber });
      l.box(40, 10, 54, 12, 11, 13, { top: M.plank, left: M.plank, right: M.timber });
      l.wallV(13, 42, 46, 3, 12, c.cloth[2]); l.wallV(13, 48, 51, 4, 12, 0xc3cbd9);
    });
    for (const [u, v] of [[18, 18], [40, 28], [20, 44]]) lot.layer((l) => prop(l, DUMMY, DUMMY_PAL, u, v));
    lot.layer((l) => { l.box(46, 46, 51, 51, 0, 20, { top: 0xe0b67a, left: M.plank, right: M.timber }, { left: (_a, z) => (pmod(z, 6) < 1 ? M.timber : M.plank) }); });
  },

  barracks(lot) {
    const b = block(9, 10, 87, 50, 27);
    lot.lawn(); lot.yard(8, 48, 88, 61);
    cottage(lot, b, M.slate, { rise: 20 });
    lot.layer((l) => { archV(l, b.v1, 42, 11, 17); for (const u of [15, 29, 60, 74]) lampV(l, b.v1, u, 10); lampU(l, b.u1, 26, 10, 7); });
    lot.layer((l) => { drape(l, lot.c, b.v1 + 1, 54.5, 7, 24, 5); drape(l, lot.c, b.v1 + 1, 36, 7, 24, 5); });
    chimney(lot, 20, 24, 36, 58);
    place(lot, 'rack', 24, 58); place(lot, 'barrel', 80, 57);
  },

  chapel(lot) {
    const nave = block(10, 26, 50, 84, 30), bell = block(16, 6, 44, 28, 58);
    lot.lawn(); lot.yard(20, 82, 42, 95, M.stone, M.stoneDark);
    lot.shadow(bell); lot.shadow(nave);
    lot.layer((l) => {
      walls(l, bell, M.stone, masonry);
      l.wallV(bell.v1, 25, 35, 40, 53, 0x3a3140); l.wallU(bell.u1, 12, 22, 40, 53, 0x2d2633);
      l.wallU(bell.u1, 15, 19, 42, 47, 0xe3aa35);
      hipRoof(l, bell, 34, M.slate);
    });
    lot.layer((l) => { const top = l.p(30, 17, 92); l.buf.fillRect(top.x, top.y - 10, 2, 11, 0xf4cf62); l.buf.fillRect(top.x - 3, top.y - 7, 8, 2, 0xf4cf62); });
    lot.layer((l) => {
      walls(l, nave, M.stone, masonry); gableV(l, nave, 24, M.slate, M.stone, undefined, 3);
      archV(l, nave.v1, 24, 12, 18);
      // Coloured glass, in the house's colours: a rose window and lancets.
      const rose = l.p(30, nave.v1, 38), pal = { k: 0x3a3140, a: lot.c.cloth[3], b: lot.c.trim[3], w: 0xfff6d8 };
      l.buf.sprite(['.kkkkk.', 'kababak', 'kbawabk', 'kawwwak', 'kbawabk', 'kababak', '.kkkkk.'], pal, Math.round(rose.x) - 3, Math.round(rose.y) - 3);
      for (const v of [33, 48, 63]) { l.wallU(nave.u1, v, v + 8, 8, 25, M.stoneDark); l.wallU(nave.u1, v + 1, v + 7, 9, 24, lot.c.cloth[2], (a, z) => (pmod(a + z, 5) < 1 ? 0x3a3140 : pmod(Math.floor(z / 5), 2) ? lot.c.trim[2] : lot.c.cloth[2])); }
    });
  },

  infirmary(lot) {
    const b = block(9, 10, 53, 48, 25);
    lot.lawn(); lot.yard(18, 46, 44, 61);
    cottage(lot, b, 0x5f9c93, { ridge: 'v', rise: 20, wall: 0xf3ecdc });
    lot.layer((l) => {
      archV(l, b.v1, 26, 10, 16); lampV(l, b.v1, 14, 9); lampV(l, b.v1, 42, 9); lampU(l, b.u1, 18, 9); lampU(l, b.u1, 33, 9);
      l.wallV(b.v1, 28.5, 33.5, 25, 38, 0xd2403a); l.wallV(b.v1, 25, 37, 29, 34, 0xd2403a);
    });
    // Herb bed.
    lot.layer((l) => { l.box(47, 51, 61, 59, 0, 3, { top: 0x5a3d28, left: M.plank, right: M.timber }); for (let i = 0; i < 5; i++) prop(l, ['.g.', 'gGg', '.g.'], { g: 0x4f9c35, G: i % 2 ? 0xc9a5ec : 0xa6de78 }, 49 + i * 2.6, 53 + (i % 2) * 3, 3); });
  },

  messHall(lot) {
    const b = block(8, 9, 88, 48, 26);
    lot.lawn(); lot.yard(10, 46, 90, 61);
    cottage(lot, b, M.thatch, { rise: 24, straw: true });
    lot.layer((l) => { archV(l, b.v1, 16, 12, 17); for (const u of [36, 50, 64, 77]) lampV(l, b.v1, u, 9, 7, 9); lampU(l, b.u1, 16, 9, 7); lampU(l, b.u1, 32, 9, 7); });
    chimney(lot, 22, 20, 36, 60); chimney(lot, 68, 20, 36, 60);
    // Trestle table outside.
    lot.layer((l) => { l.box(46, 53, 76, 58, 4, 6, { top: 0xcf9c68, left: M.plank, right: M.timber }); l.line([49, 58, 0], [49, 58, 4], M.timber); l.line([73, 58, 0], [73, 58, 4], M.timber); for (const u of [52, 60, 68]) prop(l, ['ff', 'mm', 'mm'], { f: 0xffffff, m: 0xb07424 }, u, 55, 6); });
    place(lot, 'barrel', 38, 58);
  },

  smithy(lot) {
    const b = block(7, 8, 38, 52, 26);
    lot.lawn(); lot.yard(6, 8, 60, 60, 0x8b7a68, 0x6f6052);
    cottage(lot, b, M.slate, { ridge: 'v', rise: 18, wall: M.stone, stone: true });
    lot.layer((l) => archV(l, b.v1, 15, 11, 16));
    chimney(lot, 14, 12, 32, 64);
    // The open forge under a lean-to.
    lot.layer((l) => {
      l.box(39, 14, 51, 30, 0, 12, { top: 0x3a3038, left: M.stone, right: shade(M.stone, 0.76) }, { left: masonry(M.stone), right: masonry(shade(M.stone, 0.76)) });
      l.top(41, 16, 49, 28, 12, 0xff9a2e, (_u, _v, x, y) => (noise2(x, y, 95) < 0.35 ? 0xffe07a : noise2(x, y, 95) > 0.75 ? 0xd2401f : 0xff9a2e));
    });
    lot.layer((l) => { l.poly([[38, 8, 26], [57, 8, 19], [57, 40, 19], [38, 40, 26]], M.plank, (x, y) => (pmod(x + 2 * y, 8) < 2 ? M.timber : M.plank)); l.line([56, 39, 0], [56, 39, 19], M.timber); l.line([56, 9, 0], [56, 9, 19], M.timber); });
    lot.layer((l) => prop(l, ['iIIIIIii', '.iIIIii.', '...ii...', '..iiii..', '.wwwwww.', '.wdddww.'], { i: 0x4a4d60, I: 0x9aa0b4, w: M.plank, d: M.timber }, 48, 50));
    lot.layer((l) => prop(l, ['.kkk.', 'kbBbk', 'kbbbk', '.kkk.'], { k: M.timber, b: 0x4d8fd0, B: 0xb8def7 }, 34, 58));
    lot.mark('smoke', 45, 22, 12);
  },

  armoury(lot) {
    const b = block(10, 10, 52, 50, 32), { c } = lot;
    lot.lawn(); lot.yard(18, 48, 46, 61, M.stone, M.stoneDark); lot.shadow(b);
    lot.layer((l) => {
      walls(l, b, shade(M.stone, 0.95), masonry); battlements(l, b, M.stone);
      archV(l, b.v1, 25, 12, 17, 0x6b4a34); l.wallU(b.u1, 18, 24, 12, 22, 0x2d2633); l.wallU(b.u1, 36, 42, 12, 22, 0x2d2633);
      for (const v of [20, 38]) l.wallU(b.u1, v, v + 1, 12, 22, M.iron);
      drape(l, c, b.v1, 14, 8, 25, 6); drape(l, c, b.v1, 43, 8, 25, 6);
    });
    lot.layer((l) => hipRoof(l, block(16, 16, 46, 44, 33), 16, c.cloth[2], undefined, 1));
    // Crossed swords over the door.
    lot.layer((l) => { const q = l.p(31, b.v1, 27); l.buf.sprite(['s.....s', '.s...s.', '..s.s..', '...s...', '..s.s..', 'gg...gg', 'g.....g'], { s: 0xf3f6fb, g: 0xe3aa35 }, Math.round(q.x) - 3, Math.round(q.y) - 3); });
    place(lot, 'crate', 56, 40); place(lot, 'rack', 16, 59);
  },

  stables(lot) {
    const b = block(7, 7, 89, 40, 24);
    lot.lawn(); lot.yard(5, 38, 91, 61); lot.shadow(b);
    lot.layer((l) => {
      walls(l, b, M.plank, planks);
      // Three open stalls with half doors, somebody looking out of two.
      [14, 40, 66].forEach((u) => { l.wallV(b.v1, u - 1, u + 18, 0, 21, M.timber); l.wallV(b.v1, u + 1, u + 16, 0, 19, 0x3b2a2a); l.wallV(b.v1, u + 1, u + 16, 0, 8, 0xb07a4c, planks(0xb07a4c)); l.wallV(b.v1, u + 1, u + 16, 7, 8, 0xe0b67a); });
      gableU(l, b, 22, M.thatch, M.plank, thatch, 4);
    });
    const nag = ['.m..m...', '.hhhhh..', 'mhhhhhh.', 'mhkhhhhh', 'mhhhhhnn', '.hhh.hh.'];
    lot.layer((l) => { prop(l, nag, { h: 0x99522f, m: 0x282030, k: 0x17121c, n: 0x6b3524 }, 24, b.v1 + 2, 8); prop(l, nag, { h: 0xd9dfe9, m: 0x8a90a8, k: 0x17121c, n: 0xb0b8cb }, 76, b.v1 + 2, 8); });
    lot.layer((l) => prop(l, ['g.....g', 'gg...gg', '.g...g.', '.gg.gg.', '..ggg..'], { g: 0xc3cbd9 }, 89, 24, 28));
    place(lot, 'hay', 14, 53); place(lot, 'hay', 22, 58);
    lot.layer((l) => { l.box(52, 50, 72, 56, 0, 6, { top: 0x6db4e0, left: M.plank, right: M.timber }); l.line([54, 52, 6], [64, 52, 6], 0xd2eefb); });
    lot.layer((l) => fence(l, [[84, 61], [91, 61], [91, 42]]));
  },

  fletcher(lot) {
    const b = block(9, 9, 50, 46, 22);
    lot.lawn(); lot.yard(12, 44, 58, 61);
    cottage(lot, b, 0x6d8f4a, { rise: 20 });
    lot.layer((l) => { archV(l, b.v1, 14, 10, 16); lampV(l, b.v1, 33, 8, 9, 9); lampU(l, b.u1, 20, 8, 8, 9); });
    lot.layer((l) => { const q = l.p(30, b.v1 + 2, 20); l.buf.sprite(['.bb....w', 'b..s..w.', 'b...sw..', 'b..wws..', 'b.w...s.', '.bb....s'], { b: M.timber, s: 0xf6ecd6, w: 0xe0b67a }, Math.round(q.x) - 4, Math.round(q.y) - 3); });
    // Shafts bundled by the door, and a butt for testing.
    lot.layer((l) => prop(l, ['f.f.f.', 'FfFfFf', 'w.w.w.', 'wwwww.', 'kkkkkk', 'wwwww.', 'wwwww.'], { f: 0xffffff, F: lot.c.cloth[2], w: 0xe0b67a, k: M.timber }, 32, 54));
    lot.layer((l) => prop(l, [...TARGET, 't....t', 't....t'], { w: 0xfaf3e2, r: 0xd2403a, t: M.timber }, 54, 50));
    place(lot, 'crate', 14, 57);
  },

  field(lot) {
    const { U, V } = lot;
    const { season, snow } = lot.look;
    lot.lawn(); lot.iso.top(4, 4, U - 4, V - 4, 0, 0x7a5636, (_u, v) => (pmod(v, 8) < 3 ? (snow ? 0x8d7d76 : 0x5f4128) : snow ? snowTone() : 0x7a5636));
    // Rows of wheat, each its own layer so the near ones overlap.
    const crop: Record<Season, readonly string[]> = { blossom: ['G...G', 'Gg.gG', '.g.g.'], summer: ['.Y..Y', 'YyYYy', 'yYyyY', 'gygyg', 'g.g.g'], harvest: ['y.g.y', 'g.g.g'], snow: [] };
    const ear = crop[season], green = season === 'blossom', stook = ['.YyY.Y.', 'YyYyYyY', '.yYyYy.', '..rrr..', '.yyYyg.', 'yygyygg', 'yg.y.gg'];
    for (let v = 9, row = 0; v < V - 4; v += 8, row++) {
      lot.layer((l) => { for (let u = 8; u < U - 5; u += 4) if (!(row === 3 && u > 24 && u < 38)) prop(l, ear, { Y: 0xffe58a, y: 0xe2b03c, g: green ? 0x4f9c35 : 0xa58a35, G: 0x8fd35f }, u + noise2(u, row, 96) * 2, v, noise2(row, u, 97) * 3); });
      // Cut and tied, waiting for the cart.
      if (season === 'harvest' && row % 2) for (const u of row === 3 ? [14, 48] : [12, 30, 49]) lot.layer((l) => prop(l, stook, { Y: 0xffe58a, y: 0xe2b03c, g: 0xa58a35, r: 0x9a5f2e }, u, v + 2));
      if (row === 3) lot.layer((l) => prop(l, ['..hhh..', snow ? 'SSSSSSS' : '.hhhhh.', '..yyy..', 'wrrrrrw', '..rRr..', '..rrr..', '...w...', '...w...'], { h: snow ? snowTone() : 0x7d4e35, S: snowTone(1), y: 0xf6ecd6, w: 0xb58631, r: lot.c.cloth[2], R: lot.c.cloth[3] }, 31, v));
    }
  },

  market(lot) {
    const { U, V, c } = lot;
    lot.paved(0, 0, U, V);
    const stall = (u: number, v: number, cloth: number, goods: Record<string, number>): void => {
      lot.shadow(block(u, v, u + 24, v + 16, 18));
      lot.layer((l) => {
        for (const [a, b] of [[u, v], [u + 24, v], [u, v + 16]]) l.line([a, b, 0], [a, b, 22], M.timber);
        l.box(u + 1, v + 6, u + 23, v + 15, 0, 9, { top: 0xcf9c68, left: M.plank, right: M.timber }, { left: planks(M.plank) });
        for (let i = 0; i < 5; i++) prop(l, ['.a.', 'aAa', 'aaa'], { a: Object.values(goods)[i % Object.keys(goods).length], A: mix(Object.values(goods)[i % Object.keys(goods).length], 0xffffff, 0.45) }, u + 4 + i * 4, v + 11, 9);
        l.line([u + 24, v + 16, 0], [u + 24, v + 16, 22], M.timber);
      });
      lot.layer((l) => {
        for (let i = 0; i < 6; i++) {
          const a = u - 2 + i * 4.7, s = i % 2 ? 0xf9f0dc : cloth;
          l.poly([[a, v - 2, 29], [a + 4.7, v - 2, 29], [a + 4.7, v + 18, 21], [a, v + 18, 21]], s);
          l.wallV(v + 18, a, a + 4.7, 18, 21, shade(s, 0.86));
        }
      });
    };
    stall(6, 5, c.cloth[2], { apple: 0xd2403a, pear: 0xa6c24f }); stall(36, 14, 0xd2734f, { bread: 0xcf9554, cheese: 0xf4cf62 }); stall(8, 38, 0x5b86c9, { cloth: 0x9a5cc9, blue: 0x3a93e0 });
    place(lot, 'crate', 44, 46); place(lot, 'barrel', 53, 49); place(lot, 'crate', 48, 54);
  },

  tavern(lot) {
    const b = block(8, 9, 52, 46, 36);
    lot.lawn(); lot.yard(8, 44, 60, 61);
    cottage(lot, b, M.clay, { rise: 22 });
    lot.layer((l) => { archV(l, b.v1, 14, 11, 16); lampV(l, b.v1, 31, 6, 9, 9); lampV(l, b.v1, 43, 6, 6, 9); for (const u of [12, 27, 42]) lampV(l, b.v1, u, 23, 7, 9); lampU(l, b.u1, 14, 23, 7, 9); lampU(l, b.u1, 30, 23, 7, 9); lampU(l, b.u1, 22, 6, 8, 9); });
    chimney(lot, 40, 16, 48, 70);
    // The sign: a full tankard.
    lot.layer((l) => { l.line([27, b.v1, 21], [27, b.v1 + 9, 21], M.iron); prop(l, ['kkkkkkk', 'kffffkk', 'kaaaaka', 'kaAaaka', 'kaaaakk', 'kkkkkkk'], { k: M.timber, f: 0xffffff, a: 0xe3aa35, A: 0xf9d765 }, 27, b.v1 + 9, 12); });
    place(lot, 'barrel', 50, 54); place(lot, 'barrel', 56, 50);
  },

  mill(lot) {
    const b = block(14, 12, 48, 46, 50);
    lot.lawn(); lot.yard(12, 44, 56, 61); lot.shadow(b);
    lot.layer((l) => {
      // Tapered: a stone foot and a narrower plastered shaft.
      const foot = block(b.u0, b.v0, b.u1, b.v1, 18), shaft = block(b.u0 + 3, b.v0 + 3, b.u1 - 3, b.v1 - 3, 50);
      walls(l, shaft, M.plaster, daub); walls(l, foot, M.stone, masonry);
      l.top(foot.u0, foot.v0, foot.u1, foot.v1, 18, mix(M.stone, 0xffffff, 0.2));
      walls(l, shaft, M.plaster, daub); l.wallV(shaft.v1, shaft.u0, shaft.u1, 18, 20, M.timber); l.wallU(shaft.u1, shaft.v0, shaft.v1, 18, 20, shade(M.timber, 0.8));
      walls(l, { ...foot, h: 18 }, M.stone, masonry);
      hipRoof(l, shaft, 20, M.clay, undefined, 4);
      archV(l, b.v1, 25, 11, 15); lampU(l, shaft.u1, 25, 30, 7, 9);
    });
    lot.mark('sails', 31, b.v1 + 1, 42);
    lot.layer((l) => prop(l, ['..s...', '.sSs..', 'sSssss', 'sssSss', 'dssssd'], { s: 0xe8dcc3, S: 0xffffff, d: 0xb8a99d }, 52, 52));
  },

  garden(lot) {
    const { U, V, c } = lot;
    lot.lawn();
    lot.paved(26, 3, 38, V - 3); lot.paved(3, 26, U - 3, 38);
    const { season, snow } = lot.look, hedge = snow ? snowTone() : 0x5aae46, tip = snow ? snowTone(1) : 0x7cc95a;
    // Nothing flowers under snow, and the autumn beds are all marigolds.
    const petals = season === 'harvest' ? [0xe9a03a, 0xd9642b, 0xf4cf62] : [c.cloth[3], c.trim[3], 0xffffff], water = snow ? 0xd5e8f6 : 0x8fd0f2;
    const bed = (u: number, v: number): void => lot.layer((l) => {
      l.box(u, v, u + 20, v + 20, 0, 6, { top: hedge, left: 0x3f8f3a, right: 0x2c6b2f }, { top: (_a, _b, x, y) => (noise2(x, y, 98) < 0.3 ? tip : hedge), left: (_a, _z, x, y) => (noise2(x, y, 99) < 0.25 ? 0x2c6b2f : 0x3f8f3a) });
      l.top(u + 4, v + 4, u + 16, v + 16, 6, snow ? snowTone(1) : 0x6b4a30);
      if (!snow) for (let i = 0; i < 9; i++) prop(l, ['.p.', 'pop', '.p.'], { p: petals[i % 3], o: 0xffe07a }, u + 5.5 + (i % 3) * 4.4, v + 6 + Math.floor(i / 3) * 4.2, 6);
    });
    bed(4, 4); bed(40, 4); bed(4, 40);
    lot.layer((l) => { l.box(25, 25, 39, 39, 0, 5, { top: 0x6db4e0, left: M.stone, right: shade(M.stone, 0.76) }); l.top(27, 27, 37, 37, 5, water); l.box(30.5, 30.5, 33.5, 33.5, 5, 15, { top: 0xffffff, left: M.stone, right: M.stoneDark }); prop(l, snow ? ['.www.', 'wwwww', 'w.w.w', '..w..'] : ['w...w', '.w.w.', 'w.w.w'], { w: 0xe9fbff }, 32, 32, snow ? 13 : 14); });
    bed(40, 40);
  },

  statue(lot) {
    lot.paved(0, 0, 32, 32);
    lot.shadow(block(9, 9, 23, 23, 20));
    lot.layer((l) => {
      l.box(7, 7, 25, 25, 0, 4, { top: mix(M.stone, 0xffffff, 0.3), left: M.stone, right: M.stoneDark }); l.box(10, 10, 22, 22, 4, 14, { top: mix(M.stone, 0xffffff, 0.3), left: M.stone, right: M.stoneDark }, { left: masonry(M.stone) });
      l.wallV(22, 13, 19, 7, 11, 0xf4cf62);
    });
    const s = { s: 0xb9bcc8, S: 0xe2e5ee, d: 0x858a9c, k: 0x4a4d60 };
    lot.layer((l) => prop(l, ['......S....', '......S....', '......S....', '..SSs.S....', '.SSssdS....', '.Skkkds....', '.Ssssdss...', '..sssddds..', '.SSssdd.d..', 'SSsssdd....', 'Ss.sssd....', 's..Sssd....', '...SssD....', '..SSs.dd...', '..Ss..sd...', '.SSs..ssd..'], s, 16, 16, 14));
  },

  banner(lot) {
    const { c } = lot;
    lot.lawn();
    lot.layer((l) => { l.box(11, 11, 21, 21, 0, 5, { top: mix(M.stone, 0xffffff, 0.3), left: M.stone, right: M.stoneDark }); });
    lot.layer((l) => {
      const q = l.p(16, 16, 5), x = Math.round(q.x), y = Math.round(q.y);
      l.buf.fillRect(x, y - 52, 2, 52, M.plank); l.buf.fillRect(x - 9, y - 50, 20, 2, M.plank); l.buf.fillRect(x, y - 55, 2, 3, 0xf4cf62);
      for (let i = 0; i < 30; i++) {
        const row = y - 48 + i;
        for (let k = 0; k < 16; k++) {
          if (i >= 24 && Math.abs(k - 7.5) < (i - 23) * 1.3) continue;
          const edge = k < 2 || k > 13, r = !edge && c.pattern && isTrimAt(c.pattern, (k - 7.5) / 6, (i - 12.5) / 13) ? c.trim : c.cloth;
          l.buf.set(x - 7 + k, row, edge ? c.trim[k < 2 ? 3 : 1] : k < 5 ? r[3] : k > 10 ? r[1] : r[2]);
        }
      }
      const { badge } = c;
      if (!badge) { l.buf.sprite(['..T..', '..T..', 'TTTTT', '..T..', '..T..', '..T..'], { T: c.trim[3] }, x - 1, y - 38); return; }
      const { w, h } = emblemSize(badge), at = (i: number, j: number): boolean => emblemAt(badge, i, j);
      for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
        const on = at(i, j);
        if (on || at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) l.buf.set(x + 1 - Math.floor(w / 2) + i, y - 36 - Math.floor(h / 2) + j, on ? c.trim[3] : c.cloth[0]);
      }
    });
  },
};

/** Paint one building in a house's colours, as it looks at that time of year. Its lot fills its footprint exactly. */
export function buildingArt(id: BuildingId, c: Livery, season: Season = 'summer'): LotArt {
  const { w, h } = building(id), lot = new Lot(w, h, c, season);
  RECIPES[id](lot);
  return lot.finish();
}

const LAMPLIT = [M.glass, shade(M.glass, 0.84)].flatMap((g) => [g, shade(g, 0.66)]);
/** The colours in a building that shine after dark: its windows, the forge's coals and the chapel's glass. */
export function litColours(id: BuildingId, c: Livery): ReadonlySet<number> {
  const more = id === 'smithy' ? [0xff9a2e, 0xffe07a, 0xd2401f] : id === 'chapel' ? [c.cloth[2], c.cloth[3], c.trim[2], c.trim[3], 0xfff6d8] : [];
  return new Set([...LAMPLIT, ...more]);
}
