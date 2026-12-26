// src/knights/joust/fields/bridge.ts — one stone bridge, a river to be knocked into, and a crowd that
// came by boat. The ogre's is the same bridge with worse upkeep and his things all over it.
import { surroundTexture } from '../../../art/grounds/tiles';
import { pmod } from '../../../art/grounds/iso3d';
import { boat, duck, oak, pavilion, pig, shrub, slipper, supporter, tollBooth } from '../../../art/knights/iso';
import { mix, noise2, PixelBuffer, shade } from '../../../art/pixel';
import { masonry } from '../../../art/knights/village/parts';
import { toCanvas } from '../canvas';
import { barrier, built, floorTile, lawnWith, lay, put, section, stood, throng, type Built, type Piece, type Tiles } from './kit';
import { flag, PLAIN } from './tiltyard';
import type { Field, Mood } from './types';

/** The river, in tiles either side of the middle, how far down it is, and half the bridge's width. */
const RIVER = 6, BANK = RIVER * 32, DROP = 24, HALF = 37;
interface Look { stone: number; water: readonly [number, number, number, number]; foam: number; ogre: boolean }

const flow = (s: Look): Tiles => {
  const water = floorTile(s.water, 141, [s.water[1], s.water[3]]), cobbles = floorTile([shade(s.stone, 0.84), shade(s.stone, 0.93), s.stone, shade(s.stone, 1.05)], 145, [shade(s.stone, 0.72), shade(s.stone, 1.14)]), land = lawnWith();
  return (gx, gy) => (gx >= -RIVER && gx < RIVER ? (gy === 0 || gy === -1 ? cobbles : water) : land(gx, gy));
};

/** The side of the bridge we can see: three arches and their dark insides, down to the water. */
const span = ({ stone, ogre }: Look): Built => {
  const long = BANK * 2, wall = masonry(stone), third = long / 3;
  return built(long, 4, 10, [(l) => {
    l.wallV(4, 0, long, -DROP, 0, stone, (u, z, x, y) => {
      const p = pmod(u, third) - third / 2, up = z + DROP, arch = Math.hypot(p / (third * 0.36), up / (DROP * 0.82));
      if (arch < 1) return mix(0x1d2436, 0x35506a, Math.max(0, 0.5 - up / DROP));
      if (arch < 1.16) return shade(stone, pmod(Math.atan2(up, p) * 9, 1.6) < 0.25 ? 0.66 : 1.08);
      if (up < 3) return 0x4f6b46;
      return ogre && noise2(Math.floor(u / 3), Math.floor(z / 3), 147) < 0.2 ? 0x5c7a3c : wall(u, up, x, y);
    });
    l.box(0, 0, long, 4, 0, 4, { top: shade(stone, 1.12), left: shade(stone, 0.95), right: shade(stone, 0.8) }, { left: (u) => (pmod(u, 22) < 1 ? shade(stone, 0.7) : shade(stone, 0.98)), top: (u) => (pmod(u, 22) < 1 ? shade(stone, 0.8) : shade(stone, 1.12)) });
  }], DROP + 4);
};
const kerb = (stone: number): Built => built(BANK * 2, 4, 10, [(l) => l.box(0, 0, BANK * 2, 4, 0, 5, { top: shade(stone, 1.12), left: shade(stone, 0.95), right: shade(stone, 0.8) }, { left: (u) => shade(stone, pmod(u, 22) < 1 ? 0.7 : 0.98), top: (u) => shade(stone, pmod(u, 22) < 1 ? 0.8 : 1.12) })]);
/** The left bank's edge faces us. */
const bank = (v0: number, v1: number): Built => built(4, v1 - v0, 6, [(l) => l.wallU(4, 0, v1 - v0, -DROP, 0, 0x7a5434, (v, z) => (z > -5 - noise2(Math.floor(v / 3), 1, 148) * 5 ? 0x4f9c35 : noise2(Math.floor(v / 4), Math.floor(z / 3), 149) < 0.3 ? 0x6b472b : z < -DROP + 3 ? 0x5a4630 : 0x855c38))], DROP + 4);

/** Light on the water. It runs toward us, so the streaks lie across the bridge. */
function glints(s: Look, beat: 0 | 1): Piece {
  const w = 1100, h = 640, buf = new PixelBuffer(w, h), ox = w / 2, oy = h / 2;
  for (let i = 0; i < 420; i++) {
    const u = -BANK + 6 + noise2(i, 1, 151) * (BANK * 2 - 12), v = -330 + noise2(i, 2, 151) * 640 + beat * 5, long = 5 + noise2(i, 3, 151) * 15, c = noise2(i, 4, 151) < 0.4 ? s.foam : s.water[3];
    if (Math.abs(v) < HALF + 8 || Math.abs(v + long) < HALF + 8) continue;
    for (let k = 0; k < long; k++) buf.set(ox + u - v - k, oy + (u + v + k) / 2, c, k < 2 || k > long - 3 ? 0.5 : 0.9);
  }
  return { image: toCanvas(buf), x: -ox, y: -oy };
}

/** A boatful, best seats in the house. */
function boatful(paint: number, seed: number, loyal: Parameters<typeof supporter>[3], { beat }: Mood, u: number, v: number): Piece {
  return section(seed, beat, (phase) => {
    const b = boat(paint);
    b.seats.forEach(([x, y], i) => supporter(b.buf, b.x + x, b.y + y, (seed + i) % 2 ? loyal : null,
      [noise2(seed, i, 152), noise2(seed, i, 153), noise2(seed, i, 154)], phase === 2 ? i % 2 === 0 : phase === 1 && i === 0, 'bench'));
    return stood(b, u, v, -DROP - beat);
  });
}

const over = (s: Look): Field => ({
  surround: () => toCanvas(surroundTexture()),
  ground: () => lay(flow(s), false, 15),
  tilt: ({ houses }) => ({ art: barrier(houses), v: -3 }),
  floor: (d, m) => [
    glints(s, m.beat), put(bank(-480, -HALF), -BANK - 4, -480), put(bank(HALF, 288), -BANK - 4, HALF), put(span(s), -BANK, HALF - 4),
    ...[[-74, 120, 0], [-96, 134, 1], [40, 96, 1]].map(([u, v, f]) => stood(duck(m.fell === 'left' ? 1 : m.beat, f === 1), u!, v!, -DROP + (m.fell === 'left' ? 3 : 0))),
    boatful(0xc25a3d, 7, d.houses.left, m, -140, 150),
  ],
  far: (d, m) => {
    const c = d.houses, { beat } = m, crowd = (u: number, v: number, long: number, seed: number, side: 'left' | 'right'): Piece => put(throng(long, 44, seed, beat, (_i, roll) => (roll < 0.6 ? c[side] : null)), u, v);
    return [
      ...[-420, -330, -236, 236, 330, 420].map((u, i) => stood(oak(i), u, -210 - (i % 3) * 24)),
      ...[[-120, -210, 0x3a6ea5, 1], [70, -224, 0x4f8a4a, 2], [-60, -122, 0xc25a3d, 3], [52, -160, 0xe0b94c, 4], [140, -176, 0x8a5aa8, 5]].map(([u, v, paint, seed]) => boatful(paint!, seed!, seed! % 2 ? c.left : c.right, m, u!, v!)),
      ...[[-10, -92], [-150, -100], [8, -84]].map(([u, v], i) => stood(duck(((beat + i) % 2) as 0 | 1, i % 2 === 0), u!, v!, m.fell === 'right' ? 5 - DROP + ((beat + i) % 2) * 4 : -DROP)),
      crowd(-330, -128, 124, 161, 'left'), crowd(204, -128, 130, 162, 'right'), crowd(340, -120, 90, 163, 'right'),
      put(kerb(s.stone), -BANK, -HALF), flag(d, 'left', -BANK - 8, -48, beat), flag(d, 'right', BANK + 8, -48, beat),
      ...(s.ogre ? [stood(tollBooth(), 262, -62), stood(slipper(), 312, -50), stood(slipper(), 330, -42), stood(pig('stand', beat, true), 366, -58)] : [stood(shrub(1), 280, -60), stood(pavilion(c.right), 372, -56)]),
      stood(pavilion(c.left), -430, -40),
    ];
  },
  near: (d, { beat }) => [stood(shrub(3), -230, 60), stood(oak(3), -270, 130), stood(shrub(4), 236, 96), stood(oak(4), 250, 150), flag(d, 'left', -BANK - 10, 50, beat), stood(pavilion(d.houses.left, true), -380, 104)],
  landing: { splash: ['#ffffff', '#d6f1f7', '#8fd0e6', '#4fa3c8'], across: { left: 76, right: -116 }, drop: DROP, wet: true },
  side: {
    ...PLAIN, turf: [s.water[1], s.water[2]], fleck: [s.foam, s.water[3], s.water[0]], flowers: false, lane: [s.stone, shade(s.stone, 1.12), shade(s.stone, 0.72)], grit: [shade(s.stone, 0.84), shade(s.stone, 1.08)],
    crowd: [shade(s.stone, 0.6), shade(s.stone, 0.85), shade(s.stone, 1.1)], props: (beat) => [...[-380, -150, 60, 300].map((x, i) => ({ prop: duck(((beat + i) % 2) as 0 | 1, i % 2 === 0), x })), ...(s.ogre ? [{ prop: tollBooth(), x: 420 }, { prop: slipper(), x: 366 }] : [])],
  },
});

export const bridge = over({ stone: 0xc0b8a6, water: [0x2f7fae, 0x3a8dbb, 0x469bc6, 0x5aaed2], foam: 0xd6f1f7, ogre: false });
/** Greener water, mossier stone. He has been meaning to see to it. */
export const ogre = over({ stone: 0x9a9c86, water: [0x2f6f6a, 0x397d74, 0x458b7d, 0x5a9f8c], foam: 0xcfe6c8, ogre: true });
