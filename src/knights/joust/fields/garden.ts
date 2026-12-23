// src/knights/joust/fields/garden.ts — the Duke's Garden Party: gravel, topiary, and rose beds exactly
// where a rider comes down. The Duke takes it badly.
import { surroundTexture } from '../../../art/grounds/tiles';
import { pmod } from '../../../art/grounds/iso3d';
import { duke, oak, parasol, pavilion, roses, silk, topiary } from '../../../art/knights/iso';
import { CREAM } from '../../../art/knights/palette';
import { noise2 } from '../../../art/pixel';
import { SIDES } from '../../../match/joust';
import { toCanvas } from '../canvas';
import { built, floorTile, lawnWith, lay, patch, put, solidBarrier, stood, throng, type Built, type Tiles } from './kit';
import { flag, PLAIN } from './tiltyard';
import type { Field } from './types';

const GRAVEL = [0xcdbb98, 0xdccba8, 0xe6d8b8, 0xefe4c8] as const, STRIPE = [[0x5cad3b, 0x62b340, 0x69ba46], [0x6fc04b, 0x77c853, 0x80cf5b]] as const;
const LEAF = [0x1c4c2b, 0x2a6a33, 0x3a8440, 0x5aa34b] as const;
const BLOOM = [0xd6304a, 0xf08fb0, 0xfff1e6] as const;
const finery = [silk(0xe9a6c4, 0xffffff), silk(0xa9c8ee, 0xf4c653), silk(0xf2dfa0, 0xd6604a), silk(0xb8e0c0, 0x7a5ab0), silk(0xc7b0ea, 0xf4e3b0)];
/** Leaves with a rose here and there. */
const leaves = (a: number, b: number): number => { const n = noise2(Math.floor(a / 2), Math.floor(b / 2), 96); return n > 0.95 ? BLOOM[Math.floor(a / 2) % 3 === 0 ? 0 : 1] : LEAF[n < 0.2 ? 0 : n < 0.55 ? 1 : n < 0.85 ? 2 : 3]!; };
const hedge = (long: number, tall: number): Built => built(long, 12, tall + 6, [(l) => l.box(0, 0, long, 11, 0, tall, { top: 0, left: 0, right: 0 }, { top: (u, v) => LEAF[noise2(Math.floor(u / 2), Math.floor(v / 2), 97) < 0.4 ? 2 : 3], left: leaves, right: (v, z) => LEAF[noise2(Math.floor(v / 2), Math.floor(z / 2), 98) < 0.5 ? 0 : 1] })]);

/** Mown by someone with a ruler: broad stripes across the whole lawn. */
const mown = (): Tiles => {
  const lane = floorTile(GRAVEL, 95, [0xb09c78, 0xffffff]), bands = STRIPE.map((s, i) => floorTile(s, 99 + i, [s[0], s[2]])), wild = lawnWith(lane);
  return (gx, gy) => (gy === 0 || gy === -1 ? lane : Math.abs(gy) > 8 ? wild(gx, gy) : bands[pmod(gx, 2)]!);
};
const bed = (): Built => patch(170, 44, 8, (inward, u, v) => (inward < 0.12 ? CREAM[1] : noise2(Math.floor(u), Math.floor(v), 91) < 0.3 ? 0x4a2f1c : 0x5f4028));

export const garden: Field = {
  surround: () => toCanvas(surroundTexture()),
  ground: () => lay(mown(), false),
  tilt: ({ houses }) => ({
    art: solidBarrier(9, { top: 0, left: 0, right: 0 }, (u, z) => {
      const p = pmod(u, 48), c = u < 211 ? houses.left : houses.right;
      // A ribbon in each house's colours, so nobody mistakes whose end it is.
      return p > 20 && p < 27 ? c.cloth[z > 12 ? 3 : 2] : p > 17 && p < 30 && z > 9 && z < 14 ? c.trim[3] : leaves(u, z);
    }, (u, v) => (pmod(u, 48) > 20 && pmod(u, 48) < 27 ? (u < 211 ? houses.left : houses.right).cloth[4] : LEAF[noise2(Math.floor(u / 2), Math.floor(v / 2), 97) < 0.4 ? 2 : 3])), v: -5,
  }),
  floor: (_d, { fell }) => SIDES.flatMap((side) => {
    const s = side === 'left' ? -1 : 1, v = side === 'left' ? 52 : -52;
    return [put(bed(), s * 118, v), ...[-62, -38, -14, 10, 34, 58].flatMap((du, i) => [stood(roses(i, fell === side), s * 118 + du, v - 8), stood(roses(i + 7, fell === side), s * 118 + du + 10, v + 8)])];
  }),
  far: (d, { beat, fell }) => {
    const c = d.houses, wall = hedge(124, 20), tall = hedge(180, 46);
    const hats = [0xffffff, 0xd6304a, 0x3a93e0, 0xf4c653, 0x9a5cc9];
    const guests = (u: number, seed: number): ReturnType<typeof put> => put(throng(110, 30, seed, beat, (i, roll) => (roll < 0.2 ? (u < 0 ? c.left : c.right) : finery[i % finery.length]!), (l, at, i, up) => {
      // A hat each. The competition between hats is fiercer than the jousting.
      const x = Math.round(at.x), y = Math.round(at.y) - 19 - (up ? 4 : 0), h = hats[i % hats.length]!;
      l.buf.fillRect(x - 8, y, 16, 2, h); l.buf.fillRect(x - 4, y - 4, 8, 4, h); if (i % 2) { l.buf.fillRect(x + 3, y - 9, 2, 7, hats[(i + 2) % 5]!); l.buf.fillRect(x + 5, y - 10, 2, 4, hats[(i + 2) % 5]!); }
    }), u, -134);
    return [
      ...[-430, -250, -70, 110, 290].map((u) => put(tall, u, -222)), ...[-480, 200, 470].map((u, i) => stood(oak(i), u, -256)),
      stood(topiary('goose'), -160, -170), stood(topiary('cone'), -286, -170), stood(topiary('balls'), 150, -170), stood(topiary('cone'), 266, -170),
      stood(parasol(finery[0]!), -226, -150), stood(parasol(c.right), 214, -152), stood(parasol(finery[3]!), 96, -160), stood(parasol(c.left), -92, -160),
      ...[-420, -300, -180].map((u, i) => guests(u, 71 + i)), ...[72, 192, 312].map((u, i) => guests(u, 81 + i)),
      ...[-436, -310, -184, 58, 184, 310].map((u) => put(wall, u, -98)),
      // His Grace has the middle to himself, on a dais.
      put(built(96, 40, 12, [(l) => l.box(0, 0, 96, 40, 0, 9, { top: 0xb3233f, left: CREAM[2], right: CREAM[1] }, { top: (u, v) => (Math.min(u, v, 96 - u, 40 - v) < 4 ? 0xe3aa35 : 0xb3233f), left: (u, z) => (z > 7 ? 0xf9d765 : pmod(u, 16) < 1 ? CREAM[0] : CREAM[2]) })]), -48, -126),
      stood(duke(beat, fell !== null), 4, -102, 9), stood(topiary('balls'), -62, -92), stood(topiary('balls'), 62, -92),
      flag(d, 'left', -186, -90, beat), flag(d, 'right', 186, -90, beat), stood(pavilion(c.left, true), -440, -40), stood(pavilion(c.right, true), 410, -56),
    ];
  },
  near: (d, { beat }) => [
    ...[-436, -310].map((u) => put(hedge(124, 13), u, 88)), ...[36, 162, 288].map((u) => put(hedge(124, 13), u, 88)),
    stood(topiary('cone'), -186, 112), stood(topiary('cone'), 28, 98), stood(parasol(d.houses.left), -300, 122), stood(topiary('goose'), 170, 134), flag(d, 'left', -330, 92, beat),
  ],
  landing: { splash: ['#d6304a', '#f08fb0', '#fff1e6', '#3a8440'], across: { left: 62, right: -62 }, drop: 0, wet: false },
  side: {
    ...PLAIN, turf: [0x77c853, 0x62b340], lane: [0xe6d8b8, 0xb09c78, 0xcdbb98], grit: [0xcdbb98, 0xffffff, 0xb09c78], hazard: [0xb8a99d, 0x2a6a33, 0xd6304a], crowd: [LEAF[0], LEAF[1], LEAF[3]],
    props: (beat) => [{ prop: duke(beat, false), x: 0 }, { prop: topiary('goose'), x: -120 }, { prop: topiary('goose'), x: 130 }, ...[-440, -250, 240, 450].map((x, i) => ({ prop: topiary(i % 2 ? 'balls' : 'cone'), x })), ...[-340, -60, 340].map((x, i) => ({ prop: parasol(finery[i]!), x }))],
  },
};
