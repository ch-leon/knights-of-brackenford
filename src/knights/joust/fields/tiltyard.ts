// src/knights/joust/fields/tiltyard.ts — the ordinary tiltyard: stands in both houses' colours, a camp at each end.
import { surroundTexture } from '../../../art/grounds/tiles';
import { oak, pavilion, shrub, standard } from '../../../art/knights/iso';
import { GOLD } from '../../../art/knights/palette';
import type { Side } from '../../../match/joust';
import { toCanvas } from '../canvas';
import { barrier, lawnWith, lay, put, railing, STAND, stand, stood, type Piece } from './kit';
import type { Dressing, Field, Landing, SideLook } from './types';

const STANDS = [-332, -166, 0, 166, 332] as const;
/** On the grass beside their own lane, clear of the barrier. */
export const ON_THE_GRASS: Landing = { splash: null, across: { left: 38.4, right: -38.4 }, drop: 0, wet: false };
export const PLAIN: SideLook = {
  turf: [0x6bbd45, 0x63b041], fleck: [0x57a038, 0x7dcb55, 0x57a038], flowers: true, lane: [0xdcbf86, 0xb8975e, 0xc4a469], grit: [0xc9a96c, 0xead2a0, 0xb8975e],
  hazard: null, crowd: 'stands', props: () => [],
};
export const flag = ({ houses, emblems }: Dressing, side: Side, u: number, v: number, beat: 0 | 1): Piece => stood(standard(houses[side], emblems[side], beat ? 1.6 : -0.6), u, v);

export const tiltyard: Field = {
  surround: () => toCanvas(surroundTexture()),
  ground: () => lay(lawnWith()),
  tilt: ({ houses }) => ({ art: barrier(houses), v: -3 }),
  floor: () => [],
  far: (d, { beat }) => {
    const c = d.houses, { long, front, step, rows } = STAND;
    return [
      ...[-470, -390, 420].map((u, i) => stood(oak(i), u, -190 + (i % 2) * 30)),
      ...STANDS.map((u, i) => { const l = u < 0 ? c.left : u > 0 ? c.right : c.left; return put(stand(l, u === 0 ? GOLD : l.cloth, 31 + i, beat), u - long / 2, front - step * rows); }),
      ...[-415, -249, -83].map((u) => flag(d, 'left', u, front - 8, beat)), ...[83, 249, 415].map((u) => flag(d, 'right', u, front - 8, beat)),
      stood(pavilion(c.left), -440, -36), stood(pavilion(c.right, true), 462, -70), stood(pavilion(c.right), 372, -74 + 20), stood(shrub(1), 322, -46), stood(shrub(2), -404, -66),
    ];
  },
  near: (d, { beat }) => {
    const rail = railing(170);
    return [
      ...[-352, -176, 0, 176].map((u) => put(rail, u, 78)),
      stood(pavilion(d.houses.left, true), -352, 104), stood(oak(3), -210, 150), stood(shrub(3), -150, 100), stood(shrub(4), 60, 104), stood(oak(4), 190, 170), stood(shrub(5), 330, 100),
      flag(d, 'left', -300, 84, beat), flag(d, 'right', 446, 110, beat),
    ];
  },
  landing: ON_THE_GRASS,
  side: PLAIN,
};
