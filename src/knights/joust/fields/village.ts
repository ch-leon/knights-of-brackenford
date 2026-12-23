// src/knights/joust/fields/village.ts — the small competitions that turn up in a village and stay all
// afternoon: the Squeaky Boots Cup, Trial by Joust, a Neighbourly Disagreement and the Cheese Round.
import { surroundTexture } from '../../../art/grounds/tiles';
import { pmod } from '../../../art/grounds/iso3d';
import { cabbage, cheeseWheel, cottage, cow, farmer, goose, haybale, haystack, hobbyHorse, magistrate, oak, parent, pavilion, pieStall, pillow, shrub, silk, washing, CHEESE } from '../../../art/knights/iso';
import { CREAM, WOOD } from '../../../art/knights/palette';
import { mix, noise2 } from '../../../art/pixel';
import { toCanvas } from '../canvas';
import { atBothEnds, barrier, built, FALL, floorTile, lawnWith, lay, patch, put, railing, solidBarrier, stood, strewn, throng, type Built, type Piece } from './kit';
import { flag, PLAIN } from './tiltyard';
import type { Dressing, Field, Mood } from './types';

const homespun = [silk(0x8a7a4a, 0x5c4a2a), silk(0x9a5a3a, 0xe0b94c), silk(0x5d6b7a, 0xd9d2c4), silk(0x7a5a8a, 0xe9dcff)];
const HALF = 211;
/** Everyone the village can spare, some of them in your colours. Two lots each side, with a gap in the middle. */
const villagers = ({ houses }: Dressing, { beat }: Mood, seed: number, v = -134): Piece[] =>
  [-430, -308, -186, 76, 198, 320].map((u, i) => put(throng(112, 30, seed + i, beat, (k, roll) => (roll < 0.35 ? (u < 0 ? houses.left : houses.right) : homespun[k % 4]!)), u, v));
const trees = (seed: number): Piece[] => [-500, -400, -300, -120, 90, 210, 330, 450].map((u, i) => stood(oak(i + seed), u, -232 - (i % 3) * 22));
const speckled = (a: number, b: number, tones: readonly number[], seed: number, size = 2): number => tones[Math.floor(noise2(Math.floor(a / size), Math.floor(b / size), seed) * tones.length)]!;
const scatter = (seed: number, tones: readonly number[], size = 2): Built => patch(FALL.long, FALL.deep, seed, (inward, a, b) => (inward < 0.12 ? tones[0]! : speckled(a, b, tones, seed, size)));

// ── The Squeaky Boots Cup ───────────────────────────────────────────────────

const QUILT = [0xe58fb0, 0xa9c8ee, 0xf3d777, 0xb8e0c0, 0xf0a36a, 0xc7b0ea] as const;
/** Everything that could hurt anyone has been wrapped in somebody's quilt. */
const quilted = (a: number, b: number): number => { const i = Math.floor(a / 11), j = Math.floor(b / 9), stitch = pmod(a, 11) < 1 || pmod(b, 9) < 1; return stitch ? CREAM[2] : mix(QUILT[pmod(i * 5 + j * 3, 6)]!, 0xffffff, pmod(b, 9) > 6 ? 0.25 : 0); };
const rope = (long: number, seed: number): Built => built(long, 3, 22, [
  (l) => { for (let u = 0; u < long - 2; u++) { const z = 13 - 4 * Math.sin((pmod(u, 38) / 38) * Math.PI); l.box(u, 1, u + 1.4, 2, z, z + 2, { top: CREAM[3], left: pmod(u, 5) < 2 ? CREAM[1] : CREAM[2], right: CREAM[1] }); } },
  (l) => { for (let u = 0; u < long; u += 38) l.box(u, 0, u + 3, 3, 0, 17, { top: QUILT[pmod(u / 38 + seed, 6)]!, left: WOOD[3], right: WOOD[1] }); },
]);
export const novices: Field = {
  surround: () => toCanvas(surroundTexture()), ground: () => lay(lawnWith()),
  tilt: ({ houses }) => ({ art: solidBarrier(8, { top: CREAM[3], left: 0, right: 0 }, (u, z) => (z > 15 ? (u < HALF ? houses.left : houses.right).cloth[3] : quilted(u, z)), (u, v) => quilted(u, v + 40)), v: -4 }),
  floor: (_d, { fell }) => atBothEnds(fell, (u, v, hit) => [put(scatter(21, hit ? [0xffffff, CREAM[2], CREAM[3]] : QUILT, hit ? 3 : 9), u, v), ...strewn(9, 3, (i) => pillow([...QUILT, 0xffffff][i % 7]!, i, hit))(u, v)]),
  far: (d, m) => [
    ...trees(0), stood(pieStall(homespun[3]!), -80, -176), ...villagers(d, m, 201), ...[-430, -304, -178, -52, 74, 200, 326].map((u, i) => put(rope(116, i), u, -98)),
    ...[-24, 6, 34].map((u, i) => stood(hobbyHorse(i % 2 ? d.houses.left : d.houses.right), u, -112)),
    // Somebody's mother, as near as she can get. One fall and she is over the rope.
    stood(parent(m.beat), m.fell === 'right' ? 166 : 62, m.fell === 'right' ? -76 : -110), flag(d, 'left', -66, -92, m.beat), flag(d, 'right', 66, -92, m.beat),
    stood(pavilion(d.houses.left, true), -436, -42), stood(pavilion(d.houses.right, true), 410, -54),
  ],
  near: (d, m) => [...[-420, -290].map((u) => put(rope(116, 1), u, 92)), ...[20, 146, 272].map((u) => put(rope(116, 2), u, 92)), stood(parent(m.beat), m.fell === 'left' ? -196 : -262, m.fell === 'left' ? 74 : 106), stood(shrub(3), 60, 126), stood(hobbyHorse(d.houses.left), -36, 116), stood(oak(4), 236, 186)],
  landing: { splash: ['#ffffff', '#f9f2df', '#e8dcc3', '#a9c8ee'], across: { left: 62, right: -62 }, drop: 0, wet: false },
  side: { ...PLAIN, hazard: [CREAM[2], 0xe58fb0, 0xa9c8ee], crowd: [WOOD[0], WOOD[2], CREAM[3]], props: (beat) => [{ prop: parent(beat), x: -60 }, ...[-380, -210, 90, 260, 420].map((x, i) => ({ prop: i % 2 ? hobbyHorse(homespun[i % 4]!) : pillow(QUILT[i]!, i), x }))] },
};

// ── Trial by Joust ──────────────────────────────────────────────────────────

export const trial: Field = {
  surround: () => toCanvas(surroundTexture()), ground: () => lay(lawnWith()),
  tilt: ({ houses }) => ({ art: barrier(houses), v: -3 }),
  floor: (_d, { fell }) => atBothEnds(fell, (u, v, hit, side) => {
    const heap = [stood(haystack(hit), u - 30, v), stood(haystack(hit), u + 26, v + 2)];
    return [put(scatter(24, [0xd3a94f, 0xe7c35c, 0x9e7a3a, 0x5cad3b]), u, v), ...(side === 'right' || hit ? heap : [stood(haystack(), u - 34, v + 2), stood(haystack(), u + 20, v + 6)])];
  }),
  far: (d, m) => [
    ...trees(3), ...villagers(d, m, 211), ...[-430, -254, 76, 252].map((u) => put(railing(170), u, -98)),
    stood(magistrate(m.beat, m.fell !== null), 0, -128), stood(farmer(0x5d7a4a, m.fell ? m.beat : 0), -112, -104), stood(farmer(0x9a5a3a, m.fell ? m.beat : 0), 70, -104),
    // The goose is evidence. She would like it known that she is nobody's.
    put(built(34, 22, 14, [(l) => l.box(0, 0, 34, 22, 0, 9, { top: 0xb3233f, left: WOOD[2], right: WOOD[1] }, { top: (u, v) => (Math.min(u, v, 34 - u, 22 - v) < 3 ? 0xe3aa35 : 0xb3233f) })]), 16, -104), stood(goose(m.beat, m.fell !== null, true), 34, -92, 9),
    flag(d, 'left', -148, -90, m.beat), flag(d, 'right', 106, -90, m.beat), stood(pavilion(d.houses.left), -436, -42), stood(pavilion(d.houses.right), 410, -54), stood(haybale(), 320, -64),
  ],
  near: (d, { beat }) => [...[-420, -246, 40, 214].map((u) => put(railing(150), u, 92)), stood(haybale(), -240, 116), stood(goose(beat, false), 44, 118), stood(goose(beat ? 0 : 1, false, true), 78, 128), stood(shrub(5), 330, 110), stood(oak(4), 236, 186), stood(pavilion(d.houses.left, true), -372, 118)],
  landing: { splash: ['#f3d777', '#e0b94c', '#b8892f', '#fff0b0'], across: { left: 62, right: -62 }, drop: 0, wet: false },
  side: { ...PLAIN, hazard: [0x9e7a3a, 0xe7c35c, 0xfff0b0], crowd: [WOOD[0], WOOD[2], WOOD[4]], props: (beat) => [{ prop: magistrate(beat, false), x: 0 }, { prop: farmer(0x5d7a4a, beat), x: -76 }, { prop: farmer(0x9a5a3a, beat), x: 80 }, { prop: goose(beat, false), x: 128 }, { prop: haystack(), x: -260 }, { prop: haystack(), x: 270 }] },
};

// ── A Neighbourly Disagreement ──────────────────────────────────────────────

const SCRUFF = [0x23602f, 0x357f38, 0x4f8f3c, 0x7fae4e, 0x8a7a3a] as const;
export const neighbours: Field = {
  surround: () => toCanvas(surroundTexture()), ground: () => lay(lawnWith()),
  // The hedge. It was never about the hedge.
  tilt: ({ houses }) => ({ art: solidBarrier(12, { top: 0, left: 0, right: 0 }, (u, z) => { const n = noise2(Math.floor(u / 5), 1, 174), peg = pmod(u, 60); return z > 11 + n * 8 ? SCRUFF[3] : peg > 26 && peg < 31 && z < 14 ? (u < HALF ? houses.left : houses.right).cloth[2] : speckled(u, z, SCRUFF, 175); }, (u, v) => speckled(u, v, SCRUFF.slice(1), 176)), v: -6 }),
  floor: (_d, { fell }) => atBothEnds(fell, (u, v, hit) => [put(patch(FALL.long + 12, FALL.deep, 26, (inward, _a, b) => (inward < 0.1 ? 0x7a5434 : pmod(b, 12) < 5 ? 0x5c3b24 : 0x6b472b)), u, v), ...strewn(12, 7, (i) => cabbage(i, hit))(u, v)]),
  far: (d, m) => [
    ...trees(5), stood(cottage(0x3a6ea5, m.beat, 0), -176, -186), stood(cottage(0xc42a3c, m.beat ? 0 : 1, 1), 156, -186), stood(cottage(0x5d7a4a, m.beat, 1), -350, -196), stood(cottage(0xe0a030, m.beat, 0), 334, -196),
    ...[-430, -308, 198, 320].map((u, i) => put(throng(112, 26, 221 + i, m.beat, (k, roll) => (roll < 0.6 ? (u < 0 ? d.houses.left : d.houses.right) : homespun[k % 4]!)), u, -132)),
    stood(washing(m.beat), -74, -128), stood(washing(m.beat ? 0 : 1), 92, -126), stood(farmer(0x3a6ea5, m.fell === 'right' ? m.beat : 0), -14, -112), stood(farmer(0xc42a3c, m.fell === 'left' ? m.beat : 0), 26, -112),
    ...[-430, -254, 84, 260].map((u) => put(railing(170), u, -96)), flag(d, 'left', -84, -90, m.beat), flag(d, 'right', 78, -90, m.beat), ...[300, 322, 344].map((u, i) => stood(cabbage(i), u, -60)),
  ],
  near: (d, m) => [...[-420, -246, 40, 214].map((u) => put(railing(150), u, 92)), stood(washing(m.beat), -262, 124), stood(shrub(2), 60, 124), ...[-20, 2, 24].map((u, i) => stood(cabbage(i), u, 112)), stood(oak(4), 236, 186), flag(d, 'left', -330, 96, m.beat)],
  landing: { splash: ['#5aa34b', '#93cc64', '#cdec9a', '#5c3b24'], across: { left: 62, right: -62 }, drop: 0, wet: false },
  side: { ...PLAIN, hazard: [0x7a5434, 0x5c3b24, 0x93cc64], crowd: [SCRUFF[0], SCRUFF[1], SCRUFF[3]], props: (beat) => [{ prop: cottage(0x3a6ea5, beat, 0), x: -190 }, { prop: cottage(0xc42a3c, beat, 1), x: 200 }, { prop: washing(beat), x: -40 }, { prop: farmer(0xc42a3c, beat), x: 90 }] },
};

// ── The Cheese Round ────────────────────────────────────────────────────────

export const cheese: Field = {
  surround: () => toCanvas(surroundTexture()), ground: () => lay(lawnWith(floorTile([0xd9b97c, 0xe3c68c, 0xecd39c, 0xf3dfb0], 178, [0xc09c5c, 0xfff3cf]))),
  // One long cheese. Nobody is sure whether it is the barrier or the prize.
  tilt: ({ houses }) => ({ art: solidBarrier(9, { top: CHEESE[3], left: CHEESE[2], right: CHEESE[1] }, (u, z) => {
    const i = Math.floor(u / 17), hole = Math.hypot(pmod(u, 17) - 5 - noise2(i, 1, 179) * 7, z - 5 - noise2(i, 2, 179) * 8), r = 2 + noise2(i, 3, 179) * 2.4;
    return z > 15.5 ? (u < HALF ? houses.left : houses.right).cloth[2] : hole < r ? (hole < r - 1 ? CHEESE[0] : CHEESE[1]) : z < 2 ? CHEESE[1] : CHEESE[2];
  }), v: -5 }),
  floor: (_d, { fell }) => atBothEnds(fell, (u, v, hit) => [
    put(hit ? patch(FALL.long + 8, FALL.deep + 6, 29, (inward, a, b) => (inward < 0.1 ? CHEESE[1] : noise2(Math.floor(a / 3), Math.floor(b / 3), 180) > 0.85 ? CHEESE[4] : inward > 0.5 ? CHEESE[3] : CHEESE[2])) : scatter(28, [0xd3a94f, 0xe7c35c, 0x5cad3b]), u, v),
    ...(hit ? [stood(cheeseWheel('stack', true), u - 58, v), stood(cheeseWheel('wedge'), u + 56, v + 4)] : strewn(6, 11, (i) => cheeseWheel(i % 3 === 1 ? 'wedge' : 'stack', i % 3 === 0))(u, v)),
  ]),
  far: (d, m) => [
    ...trees(7), ...villagers(d, m, 231), stood(pieStall(silk(0xe0a030, 0xffffff)), -20, -184), ...[-430, -254, -78, 98, 274].map((u) => put(railing(170), u, -98)),
    // The suppliers. They only look up when somebody lands in the stock.
    ...[[-44, -124], [20, -118], [54, -138]].map(([u, v], i) => stood(cow(m.fell ? m.beat : ((i % 2) as 0 | 1), i % 2 === 1), u!, v!)),
    stood(cheeseWheel('edge'), -96, -84), stood(cheeseWheel('stack'), 88, -84), stood(cheeseWheel('edge'), 300, -62), stood(cheeseWheel('stack'), 334, -58), flag(d, 'left', -118, -90, m.beat), flag(d, 'right', 112, -90, m.beat), stood(pavilion(d.houses.right), 412, -54), stood(pavilion(d.houses.left), -436, -42),
  ],
  near: (d, m) => [...[-420, -246, 40, 214].map((u) => put(railing(150), u, 92)), stood(cow(m.beat), -262, 122), stood(cheeseWheel('edge'), 30, 120), stood(cheeseWheel('stack'), 70, 126), stood(oak(4), 236, 186), stood(pavilion(d.houses.left, true), -380, 118)],
  landing: { splash: ['#f2c14a', '#ffdd7a', '#fff2bd', '#d0932a'], across: { left: 62, right: -62 }, drop: 0, wet: false },
  side: { ...PLAIN, lane: [0xecd39c, 0xc09c5c, 0xd9b97c], grit: [0xd9b97c, 0xfff3cf, 0xc09c5c], hazard: [CHEESE[1], CHEESE[2], CHEESE[4]], crowd: [WOOD[0], WOOD[2], WOOD[4]], props: (beat) => [{ prop: cow(beat), x: -40 }, { prop: cow(beat ? 0 : 1, true), x: 290 }, ...[-330, -190, 130, 420].map((x, i) => ({ prop: cheeseWheel(i % 2 ? 'stack' : 'edge'), x }))] },
};
