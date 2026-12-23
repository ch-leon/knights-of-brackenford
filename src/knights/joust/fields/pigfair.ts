// src/knights/joust/fields/pigfair.ts — the Pig Fair Tilt: a field that was, until this morning, full
// of pigs. No stands, just hurdles with farmers leaning on them, and the previous occupants looking on.
import { surroundTexture } from '../../../art/grounds/tiles';
import { pmod } from '../../../art/grounds/iso3d';
import { haybale, oak, pavilion, pieStall, pig, shrub, silk, type PigPose } from '../../../art/knights/iso';
import { WOOD } from '../../../art/knights/palette';
import { mix, noise2 } from '../../../art/pixel';
import { SIDES } from '../../../match/joust';
import { toCanvas } from '../canvas';
import { built, floorTile, lawnWith, lay, patch, put, solidBarrier, stood, throng, type Built, type Piece } from './kit';
import { flag, PLAIN } from './tiltyard';
import type { Field } from './types';

const MUD = [0x4a2f1c, 0x5c3b24, 0x6b472b, 0x7a5434] as const, SHEEN = 0xa98a63;
/** Where the wallows are, along the lane from the middle. A falling rider can't miss. */
const WALLOW = { u: 118, v: 50, long: 150, deep: 46 } as const;
const wattle = (u: number, z: number): number => { const row = Math.floor(z / 3), post = pmod(u, 18) < 3; return post ? WOOD[pmod(u, 18) < 1 ? 1 : 3] : pmod(z, 3) < 1 ? WOOD[0] : WOOD[(Math.floor(u / 18) + row) % 2 ? 2 : 3]; };

/** A woven hurdle, the sort you lean on and give advice over. */
const hurdle = (long: number, tall = 18): Built => built(long, 4, tall + 6, [(l) => l.box(0, 0, long, 3, 0, tall, { top: WOOD[4], left: WOOD[2], right: WOOD[1] }, { left: wattle })]);
const wallow = (seed: number): Built => patch(WALLOW.long, WALLOW.deep, seed, (inward, u, v) => {
  const n = noise2(Math.floor(u), Math.floor(v), 92);
  if (inward < 0.1) return MUD[3];
  // Standing water in the deep end, catching the sky.
  if (inward > 0.5) return pmod(u - v * 2 + Math.floor(v / 4) * 7, 38) < 5 ? 0xb9c8c4 : n > 0.9 ? SHEEN : mix(MUD[1], 0x6f7f80, 0.35);
  return n < 0.12 ? MUD[0] : n > 0.93 ? SHEEN : MUD[1];
});
const smallholders = [silk(0x8a7a4a, 0x5c4a2a), silk(0x9a5a3a, 0xe0b94c), silk(0x5d6b7a, 0xd9d2c4)];

export const pigfair: Field = {
  surround: () => toCanvas(surroundTexture()),
  ground: () => lay(lawnWith(floorTile(MUD, 93, [0x3a2415, SHEEN]))),
  tilt: ({ houses }) => {
    // Hurdles do for a barrier. Each house has tied a rag to its half.
    const half = 211;
    return { art: solidBarrier(4, { top: WOOD[4], left: WOOD[2], right: WOOD[1] }, (u, z) => { const p = pmod(u, 54), c = u < half ? houses.left : houses.right; return p > 22 && p < 40 && z > 5 + (p % 3) ? c.cloth[z > 15 ? 3 : 2] : wattle(u, z); }), v: -2 };
  },
  floor: (_d, { beat, fell }) => [
    ...[[-250, 84, 70, 30, 4], [30, 92, 80, 26, 5], [-10, -60, 90, 26, 6], [230, -58, 60, 24, 7]].map(([u, v, long, deep, s]) => put(patch(long!, deep!, s!, (inward, a, b) => (inward < 0.15 ? MUD[3] : noise2(Math.floor(a), Math.floor(b), 94) > 0.9 ? SHEEN : MUD[2])), u!, v!)),
    ...SIDES.map((side) => put(wallow(side === 'left' ? 1 : 2), side === 'left' ? -WALLOW.u : WALLOW.u, side === 'left' ? WALLOW.v : -WALLOW.v)),
    // Two of them never left. They budge up when company drops in.
    stood(pig(fell === 'right' ? 'hop' : 'sit', beat, true, true), 168, -66), stood(pig(fell === 'left' ? 'hop' : 'sit', beat, false, true), -176, 54),
  ],
  far: (d, { beat, fell }) => {
    const c = d.houses, fence = hurdle(118), looking = (i: number): PigPose => (fell ? (i % 3 ? 'hop' : 'stand') : (['stand', 'root', 'sit'] as const)[i % 3]!);
    const pen = [[-46, -118], [-14, -108], [18, -120], [48, -106], [4, -132]].map(([u, v], i) => stood(pig(looking(i), ((beat + i) % 2) as 0 | 1, i % 2 === 0, i % 2 === 1), u!, v!));
    const crowd = (u: number, seed: number): Piece => put(throng(118, 30, seed, beat, (i, roll) => (roll < 0.3 ? (u < 0 ? c.left : c.right) : smallholders[i % 3]!)), u, -132);
    return [
      ...[-470, -330, -120, 90, 300, 440].map((u, i) => stood(oak(i), u, -236 + (i % 2) * 26)),
      stood(pieStall(c.left), -96, -176), stood(pieStall(smallholders[1]!), 150, -186), stood(haybale(), -190, -168), stood(haybale(), -168, -176), stood(haybale(), 250, -160),
      ...[-440, -316, -192].map((u, i) => crowd(u, 51 + i)), ...[74, 198, 322].map((u, i) => crowd(u, 61 + i)),
      ...pen,
      ...[-440, -316, -192, -62, 74, 198, 322].map((u) => put(fence, u, -96)),
      flag(d, 'left', -72, -92, beat), flag(d, 'right', 66, -92, beat),
      stood(pavilion(c.left), -440, -40), stood(pavilion(c.right), 420, -50), stood(pig('root', beat, true), 340, -56), stood(haybale(), 306, -70),
    ];
  },
  near: (d, { beat }) => [
    ...[-420, -296].map((u) => put(hurdle(118, 14), u, 92)), ...[130, 254].map((u) => put(hurdle(118, 14), u, 92)),
    stood(pavilion(d.houses.left, true), -372, 118), stood(haybale(), -196, 104), stood(shrub(2), 20, 128), stood(pig('root', beat, false, true), 70, 100), stood(pig('stand', beat, true), -52, 112), stood(oak(4), 236, 186), stood(haybale(), 118, 108),
  ],
  landing: { splash: ['#5c3b24', '#7a5434', '#4a2f1c', '#a98a63'], across: { left: 60, right: -60 }, drop: 0, wet: false },
  side: {
    ...PLAIN, lane: [0x6b472b, 0x4a2f1c, 0x5c3b24], grit: [0x4a2f1c, 0x7a5434, 0xa98a63], hazard: [0x7a5434, 0x5c3b24, 0x8a8a7c], crowd: [WOOD[0], WOOD[2], WOOD[4]],
    props: (beat) => [[-430, 'root'], [-236, 'stand'], [-196, 'sit'], [52, 'root'], [262, 'stand'], [402, 'sit']].map(([x, pose], i) => ({ prop: pig(pose as PigPose, ((beat + i) % 2) as 0 | 1, i % 2 === 0, i % 3 === 0), x: x as number })),
  },
};
