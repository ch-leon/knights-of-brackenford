// src/knights/joust/fields/serious.ts — the ones that take themselves seriously: the Immovable Cup, a
// Matter of Honour, the Masked Stranger and the Clash of Banners.
import { surroundTexture } from '../../../art/grounds/tiles';
import { pmod } from '../../../art/grounds/iso3d';
import { HOUSE_IDS, livery } from '../../../art/knights';
import { anvil, bakery, boulder, brokenCart, drum, drummer, flourSack, ironing, lantern, nettles, oak, pavilion, second, shrub, silk, standard, theHat } from '../../../art/knights/iso';
import { CREAM, GOLD, IRON, STEEL, WOOD, type Ramp } from '../../../art/knights/palette';
import { masonry } from '../../../art/knights/village/parts';
import { mix, noise2, PixelBuffer, shade } from '../../../art/pixel';
import { toCanvas } from '../canvas';
import { atBothEnds, barrier, built, FALL, floorTile, lay, lawnWith, moonlit, patch, pool, put, railing, solidBarrier, STAND, stand, stood, strewn, throng, type Built, type Piece, type Tiles } from './kit';
import { flag, PLAIN } from './tiltyard';
import type { Field } from './types';

const HALF = 211;
/** One lawn material everywhere, with a lane through it. */
const plain = (grass: PixelBuffer, lane: PixelBuffer): Tiles => (_gx, gy) => (gy === 0 || gy === -1 ? lane : grass);
/** The rough grass past the edge of the field, tinted to match it. */
const tinted = (color: number, t: number): HTMLCanvasElement => { const b = surroundTexture(); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) b.set(x, y, mix(b.get(x, y).color, color, t)); return toCanvas(b); };

// ── The Immovable Cup ───────────────────────────────────────────────────────

const ROCK = [0x7f8593, 0x8b909c, 0x979ca6, 0xa6abb5] as const, GRAVEL = [0x9a9484, 0xa8a291, 0xb5af9d, 0xc2bcaa] as const;
/** Where somebody very heavy has already landed. `fresh` ones go deeper. */
const crater = (fresh: boolean): Built => patch(FALL.long, FALL.deep + (fresh ? 8 : 0), 31, (inward, u, v) => {
  const spoke = Math.abs(pmod(Math.atan2(v, u) * 5 + noise2(Math.floor(inward * 9), 1, 181), 1) - 0.5);
  if (inward < 0.12) return 0xb5af9d;
  if (spoke < (fresh ? 0.09 : 0.05)) return 0x3a3d4d;
  return inward > (fresh ? 0.3 : 0.55) ? (noise2(Math.floor(u / 3), Math.floor(v / 3), 182) < 0.4 ? 0x5a5f70 : 0x6b7080) : ROCK[Math.floor(noise2(Math.floor(u / 4), Math.floor(v / 4), 183) * 4)]!;
});
export const heavies: Field = {
  surround: () => tinted(0x8b909c, 0.35),
  ground: () => lay(plain(floorTile(GRAVEL, 184, [0x7f7a6c, 0xd8d2c0]), floorTile(ROCK, 188, [0x5a5f70, 0xc3cbd9])), false),
  // The last three barriers were wood.
  tilt: ({ houses }) => { const stone = masonry(0xa8a291); return { art: solidBarrier(10, { top: 0xc2bcaa, left: 0xa8a291, right: 0x7f7a6c }, (u, z, x, y) => { const p = pmod(u, 54), c = u < HALF ? houses.left : houses.right; return p > 20 && p < 38 && z > 3 ? (p > 27 && p < 31 ? c.trim[2] : c.cloth[z > 15 ? 3 : 2]) : stone(u, z, x, y); }), v: -5 }; },
  floor: (_d, { fell }) => atBothEnds(fell, (u, v, hit) => [put(crater(hit), u, v), ...(hit ? [stood(boulder(3), u - 66, v - 4), stood(boulder(6), u + 64, v + 6)] : [stood(boulder(1), u - 62, v)])]),
  far: (d, { beat }) => {
    const c = d.houses, { long, front, step, rows } = STAND, iron: Ramp = IRON;
    return [
      ...[-470, -250, -84, 84, 250, 420].map((u, i) => stood(boulder(i + 10), u, -196)), ...[-332, -166, 0, 166, 332].map((u, i) => put(stand(u < 0 ? c.left : c.right, i % 2 ? iron : STEEL, 241 + i, beat), u - long / 2, front - step * rows)),
      ...[-249, -83].map((u) => flag(d, 'left', u, front - 8, beat)), ...[83, 249].map((u) => flag(d, 'right', u, front - 8, beat)),
      stood(anvil(), -40, -80), stood(boulder(2), 14, -82), stood(brokenCart(), 330, -66), stood(boulder(5), -300, -70), stood(anvil(), 282, -78), stood(pavilion(c.left), -440, -42), stood(pavilion(c.right), 420, -56),
    ];
  },
  near: (d, { beat }) => [...[-420, -246, 40, 214].map((u) => put(railing(150, IRON), u, 92)), stood(boulder(7), -250, 114), stood(anvil(), 34, 116), stood(boulder(8), 80, 128), stood(boulder(9), 300, 120), stood(brokenCart(), -330, 124), flag(d, 'left', -400, 96, beat)],
  landing: { splash: ['#7f8593', '#a6abb5', '#5a5f70', '#d2d5da'], across: { left: 62, right: -62 }, drop: 0, wet: false },
  side: { ...PLAIN, turf: [0xb5af9d, 0xa8a291], fleck: [0x8b8676, 0xc2bcaa], flowers: false, lane: [0x979ca6, 0x7f8593, 0x6b7080], grit: [0x7f8593, 0xb5bac3], hazard: [0x7f7a6c, 0x6b7080, 0x3a3d4d], props: () => [[-240, 1], [-90, 2], [230, 4], [390, 5]].map(([x, v], i) => ({ prop: i % 2 ? anvil() : boulder(v!), x: x! })) },
};

// ── A Matter of Honour ──────────────────────────────────────────────────────

const DEW = [0x4d8f62, 0x579b69, 0x62a672, 0x74b482] as const, PATH = [0x86705c, 0x947d67, 0xa28b73, 0xb29b82] as const;
/** Dawn, a wet meadow, and as few witnesses as possible. */
export const honour: Field = {
  surround: () => tinted(0x6f9aa0, 0.3),
  ground: () => lay(plain(floorTile(DEW, 191, [0x427f58, 0xc4e4d0]), floorTile(PATH, 195, [0x6b5846, 0xcbb79c]))),
  tilt: ({ houses }) => ({ art: barrier(houses), v: -3 }),
  floor: (_d, { fell }) => atBothEnds(fell, (u, v, hit) => [put(patch(FALL.long, FALL.deep, 34, (inward, a, b) => (inward < 0.12 ? DEW[0] : noise2(Math.floor(a / 2), Math.floor(b / 2), 192) < 0.4 ? 0x2f5e3a : 0x3a6e44)), u, v), ...strewn(12, 13, (i) => nettles(i, hit))(u, v)]),
  far: (d, { beat, fell }) => {
    const c = d.houses;
    return [
      ...[-500, -420, -350, -270, -200, -130, -60, 20, 90, 170, 240, 320, 400, 470].map((u, i) => stood(oak(i), u, -168 - (i % 3) * 30)),
      // Word got out. They have all agreed to say they were bird-watching.
      ...[[-300, -156], [-186, -150], [126, -152], [264, -150]].map(([u, v], i) => put(throng(44, 16, 251 + i, beat, (_k, roll) => (roll < 0.5 ? (u! < 0 ? c.left : c.right) : null)), u!, v!)),
      ...[-330, -210, 96, 236].map((u, i) => stood(shrub(i), u, -128)), ...[-300, -184, 130, 268].map((u, i) => stood(shrub(i + 1), u, -124)),
      stood(second(c.left, fell === 'left' ? beat : 0), -104, -98), stood(second(c.right, fell === 'right' ? beat : 0), 64, -98), stood(theHat(fell !== null, beat), 2, -98), ...(fell ? [stood(theHat(false, beat), 2, -98, 12 + beat * 6)] : []),
      ...[[-250, -120, 220], [30, -140, 260], [300, -110, 220]].map(([u, v, long]) => put(pool(long!, 60, 0xe6eef2, 0.62), u! + beat * 3, v!)), stood(pavilion(c.left), -440, -42), stood(pavilion(c.right), 420, -56),
    ];
  },
  near: (d, { beat }) => [stood(shrub(2), -250, 100), stood(shrub(5), 60, 118), stood(oak(3), -290, 170), stood(oak(4), 236, 186), stood(shrub(6), 300, 110), put(pool(240, 46, 0xe6eef2, 0.5), -300 - beat * 3, 108), put(pool(260, 40, 0xe6eef2, 0.5), 150 - beat * 3, 122), stood(second(d.houses.left, 0), -350, 100)],
  landing: { splash: ['#5aa34b', '#2f7238', '#93cc64', '#c4e4d0'], across: { left: 62, right: -62 }, drop: 0, wet: false },
  side: { ...PLAIN, turf: [0x62a672, 0x579b69], fleck: [0x427f58, 0xc4e4d0], lane: [0xa28b73, 0x86705c, 0x6b5846], grit: [0x86705c, 0xcbb79c], hazard: [0x4d8f62, 0x2f5e3a, 0x93cc64], crowd: [0x1f5230, 0x2f7238, 0x5aa34b], props: (beat) => [{ prop: theHat(false, beat), x: 0 }, { prop: second(silk(0x3b3643, 0xffffff), 0), x: -70 }, { prop: second(silk(0x3b3643, 0xffffff), 0), x: 74 }, ...[-400, -280, 290, 420].map((x, i) => ({ prop: oak(i), x }))] },
};

// ── The Masked Stranger ─────────────────────────────────────────────────────

const NIGHT = [0x24485a, 0x294f60, 0x2f5866, 0x37636d] as const, ROAD = [0x4c4a63, 0x56536c, 0x615d75, 0x6d687f] as const;
// One set of ground coordinates for each lamp and its light.
export const LAMPS = { far: [[-236, -84], [-118, -84], [118, -84], [236, -84]], near: [[-236, 110], [30, 118]] } as const;

/** A small amber halo around the flame, well above the larger pool at the post. */
function litLamp(u: number, v: number, beat: 0 | 1): Piece[] {
  const halo = new PixelBuffer(38, 38);
  for (let y = 0; y < 38; y++) for (let x = 0; x < 38; x++) {
    const r = Math.hypot(x - 19, y - 19);
    if (r < 18) halo.set(x, y, 0xffb438, Math.ceil((18 - r) / 4) * 0.075);
  }
  return [put({ image: toCanvas(halo), x: 19, y: 19 }, u, v, 54), stood(lantern(beat), u, v)];
}

/** Midnight, lanterns, and flour everywhere for no reason anyone will give. */
export const stranger: Field = {
  surround: () => tinted(0x1c2350, 0.62),
  ground: () => lay(plain(floorTile(NIGHT, 201, [0x1e3d50, 0x4f7f86]), floorTile(ROAD, 205, [0x3b3a55, 0x8f8a9e])), false),
  tilt: ({ houses }) => ({ art: barrier(houses), v: -3 }),
  floor: (_d, { beat, fell }) => [
    ...[...LAMPS.far, ...LAMPS.near].flatMap(([u, v]) => [
      put(pool(184 + beat * 4, 176, 0xffad43, 0.39), u, v),
      put(pool(88, 92, 0xffe596, 0.48), u, v),
    ]),
    ...atBothEnds(fell, (u, v, hit) => [put(patch(FALL.long + (hit ? 16 : -20), FALL.deep + (hit ? 8 : -10), 37, (inward, a, b) => (inward < 0.12 ? CREAM[1] : noise2(Math.floor(a / 2), Math.floor(b / 2), 202) < 0.3 ? CREAM[2] : CREAM[3])), u, v), ...strewn(hit ? 5 : 8, 17, () => flourSack(hit))(u, v)]),
  ],
  far: (d, { beat, fell }) => {
    const c = d.houses;
    return [
      ...moonlit([
        ...[-500, -400, -310, -220, -110, 100, 200, 300, 400, 480].map((u, i) => stood(oak(i), u, -186 - (i % 3) * 26)),
        ...[-430, -308, -186, 76, 198, 320].map((u, i) => put(throng(112, 30, 261 + i, beat, (_k, roll) => (roll < 0.35 ? (u < 0 ? c.left : c.right) : null)), u, -134)), ...[-430, -254, 84, 260].map((u) => put(railing(170), u, -98)), stood(pavilion(c.left), -440, -42), stood(pavilion(silk(0x2a2440, 0x6d687f)), 420, -56),
      ], 0.46),
      // The bakery is shut. The baker cannot be found. His hat can.
      ...moonlit([stood(bakery(), 0, -122)], 0.18), ...[-30, 50, 66].map((u, i) => stood(flourSack(fell !== null && i === 1), u, -104)), ...LAMPS.far.flatMap(([u, v], i) => litLamp(u, v, ((beat + i) % 2) as 0 | 1)), flag(d, 'left', -84, -92, beat),
    ];
  },
  near: (_d, { beat }) => [...moonlit([...[-420, -246, 40, 214].map((u) => put(railing(150), u, 92)), stood(oak(4), 236, 186), stood(shrub(2), 60, 124)], 0.46), ...LAMPS.near.flatMap(([u, v], i) => litLamp(u, v, ((beat + i) % 2) as 0 | 1)), stood(flourSack(), 60, 112)],
  landing: { splash: ['#ffffff', '#f9f2df', '#e8dcc3'], across: { left: 62, right: -62 }, drop: 0, wet: false },
  side: { ...PLAIN, turf: [0x2f5866, 0x294f60], fleck: [0x1e3d50, 0x4f7f86], flowers: false, lane: [0x615d75, 0x4c4a63, 0x3b3a55], grit: [0x4c4a63, 0x8f8a9e], hazard: [CREAM[1], CREAM[3], CREAM[2]], crowd: [0x1e2a4a, 0x2c3a5c, 0x55618a], night: true, props: (beat) => [{ prop: bakery(), x: 0 }, ...[-320, -160, 160, 320].map((x, i) => ({ prop: lantern(((beat + i) % 2) as 0 | 1), x })), { prop: flourSack(), x: 70 }, { prop: flourSack(), x: -74 }] },
};

// ── The Clash of Banners ────────────────────────────────────────────────────

const FLAGS = [0xa8a090, 0xb4ac9b, 0xc0b8a6, 0xccc5b4] as const, SAND = [0xd3b47c, 0xdfc28a, 0xe8d09c, 0xf0dcb0] as const, EMBLEMS = ['cross', 'leaf', 'star', 'wing', 'sun', 'claw', 'lion'] as const;
/** The castle's own wall, with people who matter along the top of it. */
const curtain = (long: number, seed: number, cloth: readonly [Ramp, Ramp], beat: 0 | 1): Piece[] => {
  const stone = masonry(0xc0b8a6), tall = 62;
  const wall = built(long, 14, tall + 16, [(l) => l.box(0, 0, long, 14, 0, tall, { top: 0xb4ac9b, left: 0xc0b8a6, right: 0x968d7e }, { left: (u, z, x, y) => { const p = pmod(u, 46); return p > 12 && p < 30 && z > 12 + Math.abs(p - 21) * 0.7 && z < 54 ? cloth[Math.floor(u / 46) % 2]![p > 19 && p < 23 ? 4 : p < 15 ? 3 : 2] : stone(u, z, x, y); } })]);
  const teeth = built(long, 5, 24, Array.from({ length: Math.floor(long / 18) }, (_, i) => (l) => l.box(i * 18, 0, i * 18 + 10, 5, 0, 12, { top: 0xccc5b4, left: 0xc0b8a6, right: 0x968d7e })));
  return [put(wall, seed, -146), put(throng(long, 12, 271 + seed, beat, (k, roll) => (roll < 0.7 ? { cloth: cloth[k % 2]!, trim: GOLD } : null)), seed, -150, tall), put(teeth, seed, -137, tall)];
};
export const banners: Field = {
  surround: () => toCanvas(surroundTexture()),
  ground: () => { const court = floorTile(FLAGS, 211, [shade(0xa8a090, 0.8), 0xe0d8c2]), sand = floorTile(SAND, 215, [0xb8975e, 0xfff3cf]), wild = lawnWith(sand); return lay((gx, gy) => (gy >= -1 && gy <= 0 ? sand : Math.abs(gy) > 7 ? wild(gx, gy) : court), false); },
  tilt: ({ houses }) => ({ art: barrier(houses, STEEL), v: -3 }),
  floor: (d, { fell }) => atBothEnds(fell, (u, v, hit, side) => [
    ...(hit ? [put(patch(FALL.long - 20, FALL.deep - 8, 39, (_in, a, b) => { const n = noise2(Math.floor(a / 5), Math.floor(b / 4), 212); return n < 0.4 ? CREAM[3] : n < 0.6 ? d.houses[side].cloth[2] : n < 0.7 ? GOLD[2] : FLAGS[1]; }), u, v)] : []),
    ...[-56, -28, 0, 28, 56].filter((_x, i) => !hit || i % 4 === 0).map((du, i) => stood(drum(d.houses[side], hit ? 'burst' : 'whole'), u + du, v + (i % 2) * 6 - 3)),
  ]),
  far: (d, { beat, fell }) => {
    const c = d.houses;
    return [
      ...HOUSE_IDS.map((id, i) => stood(standard(livery(id), EMBLEMS[i % 7]!, beat ? 1.6 : -0.6), -420 + i * 76, -166, 40)),
      ...curtain(200, -444, [c.left.cloth, c.left.trim], beat), ...curtain(200, -244, [c.left.cloth, CREAM], beat), ...curtain(200, 44, [c.right.cloth, CREAM], beat), ...curtain(200, 244, [c.right.cloth, c.right.trim], beat), ...curtain(88, -44, [c.left.cloth, c.right.cloth], beat),
      // The band plays on, except when somebody is in it.
      ...[-124, -96].map((u, i) => stood(drummer(c.left, fell ? 0 : ((beat + i) % 2) as 0 | 1), u, -96)), ...[36, 64].map((u, i) => stood(drummer(c.right, fell ? 0 : ((beat + i) % 2) as 0 | 1), u, -96)), stood(ironing(c.right, beat), 238, -96), stood(ironing(c.left, beat), -238, -96),
      flag(d, 'left', -178, -90, beat), flag(d, 'right', 178, -90, beat), stood(pavilion(c.left), -440, -46), stood(pavilion(c.right), 412, -58),
    ];
  },
  near: (d, { beat }) => [...[-420, -246, 40, 214].map((u) => put(railing(150, STEEL), u, 92)), stood(drummer(d.houses.left, beat), -262, 114), stood(drum(d.houses.right, 'whole'), 40, 116), stood(pavilion(d.houses.left, true), -372, 124), stood(shrub(5), 320, 116)],
  landing: { splash: ['#f9f2df', '#e3aa35', '#bb8850', '#ffffff'], across: { left: 62, right: -62 }, drop: 0, wet: false },
  side: { ...PLAIN, turf: [0xc0b8a6, 0xb4ac9b], fleck: [0xa8a090, 0xe0d8c2], flowers: false, lane: [0xe8d09c, 0xb8975e, 0xd3b47c], grit: [0xd3b47c, 0xfff3cf], hazard: [WOOD[2], CREAM[3], GOLD[2]], crowd: [0x8a8173, 0xc0b8a6, 0xe0d8c2], props: (beat) => [[-260, 0xc42a3c], [-60, 0x2f4fb4], [60, 0xc42a3c], [270, 0x2f4fb4]].map(([x, k], i) => ({ prop: drummer(silk(k!, 0xf4c653), ((beat + i) % 2) as 0 | 1), x: x! })) },
};
