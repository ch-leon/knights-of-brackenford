// src/knights/joust/fields/grand.ts — the Grand Tourney: raked sand, gold everywhere, every house's
// banner, and the royal buffet, which somebody has put much too close to the lists.
import { surroundTexture } from '../../../art/grounds/tiles';
import { pmod, valueNoise } from '../../../art/grounds/iso3d';
import { HOUSE_IDS, livery } from '../../../art/knights';
import { dish, oak, pavilion, royals, silk, standard, trumpeter } from '../../../art/knights/iso';
import { CREAM, GOLD } from '../../../art/knights/palette';
import { noise2 } from '../../../art/pixel';
import { SIDES } from '../../../match/joust';
import { toCanvas } from '../canvas';
import { barrier, built, floorTile, lawnWith, lay, patch, put, railing, STAND, stand, stood, type Built, type Piece, type Tiles } from './kit';
import { flag, PLAIN } from './tiltyard';
import type { Field } from './types';

const SAND = [0xdcbb79, 0xe6c98b, 0xeed59b, 0xf4e0ae] as const, CHECK = [[0x4f9f38, 0x56a73c, 0x5cad3b], [0x68b944, 0x70c14c, 0x79c955]] as const;
const heralds = silk(0xc42a3c, 0xf4c653), EMBLEMS = ['cross', 'leaf', 'star', 'wing', 'sun', 'claw', 'lion'] as const;
/** Sand right out to the buffet, then a lawn mown in squares. */
const arena = (): Tiles => {
  const sand = floorTile(SAND, 111, [0xc9a562, 0xfff3cf]), squares = CHECK.map((s, i) => floorTile(s, 115 + i, [s[0], s[2]])), wild = lawnWith(sand);
  return (gx, gy) => (gy >= -2 && gy <= 1 ? sand : Math.abs(gy) > 8 ? wild(gx, gy) : squares[pmod(gx + gy, 2)]!);
};
const TABLE = { long: 132, deep: 22, tall: 8 } as const;
const tablecloth = (u: number, z: number): number => (z < 2 ? GOLD[2] : pmod(u, 14) < 1 ? CREAM[0] : pmod(u, 14) < 7 ? CREAM[2] : CREAM[3]);

/** One end of the buffet: laid, or with a knight-shaped hole in it. */
function buffet(u: number, v: number, wrecked: boolean, beat: 0 | 1): Piece[] {
  const { long, deep, tall } = TABLE, at = u - long / 2, table = (from: number, to: number): Built => built(to - from, deep, tall + 6, [(l) => l.box(0, 0, to - from, deep, 0, tall, { top: CREAM[3], left: CREAM[2], right: CREAM[1] }, { left: tablecloth, top: (a, b) => (Math.min(b, deep - b) < 2 ? GOLD[2] : noise2(Math.floor(a), Math.floor(b), 121) < 0.03 ? CREAM[1] : CREAM[3]) })]);
  const course = (['boar', 'pie', 'cake', 'jelly', 'pie'] as const).map((k, i) => ({ k, u: at + 14 + i * 26 }));
  if (!wrecked) return [put(table(0, long), at, v - deep / 2), ...course.map(({ k, u: x }) => stood(dish(k, beat), x, v, tall))];
  const mess = patch(118, 40, 12, (_in, a, b) => { const n = valueNoise(a + 200, b + 200, 5, 122), crumb = noise2(Math.floor(a), Math.floor(b), 123); return crumb < 0.06 ? 0xb06a2c : n < 0.52 ? CREAM[crumb > 0.7 ? 2 : 3] : n < 0.64 ? 0xf08fb0 : n < 0.76 ? 0xd9984a : 0x45b86a; });
  return [put(mess, u, v), put(table(0, 20), at - 6, v - deep / 2), put(table(0, 20), at + long - 14, v - deep / 2), stood(dish('pie'), at + 4, v, tall), stood(dish('jelly', beat), at + long - 2, v, tall), stood(dish('boar'), u - 22, v + 18)];
}

export const grand: Field = {
  surround: () => toCanvas(surroundTexture()),
  ground: () => lay(arena(), false),
  tilt: ({ houses }) => ({ art: barrier(houses, GOLD), v: -3 }),
  floor: (_d, { beat, fell }) => SIDES.flatMap((side) => buffet(side === 'left' ? -118 : 118, side === 'left' ? 54 : -54, fell === side, beat)),
  far: (d, { beat }) => {
    const c = d.houses, rows = 4, { long, step } = STAND, front = -104, v = front - step * rows;
    // Everyone who is anyone has hung a banner up. So has Rusty Hedge.
    const guests = HOUSE_IDS.map((id, i) => stood(standard(livery(id), EMBLEMS[i % EMBLEMS.length]!, beat ? 1.6 : -0.6), -418 + i * 76, v - 22, 30));
    return [
      ...[-500, 470].map((u, i) => stood(oak(i), u, -240)), ...guests,
      ...[-332, -166, 166, 332].map((u, i) => put(stand(u < 0 ? c.left : c.right, GOLD, 131 + i, beat, rows), u - long / 2, v)),
      put(stand(silk(0x8a1f3a, 0xf4c653), silk(0xb3233f, 0xf4c653).cloth, 137, beat, rows), -long / 2, v), stood(royals(beat), 2, front + 4, 14),
      ...[-249, -83].map((u) => flag(d, 'left', u, front - 8, beat)), ...[83, 249].map((u) => flag(d, 'right', u, front - 8, beat)),
      ...[-58, -36, 40, 62].map((u, i) => stood(trumpeter(heralds, ((beat + i) % 2) as 0 | 1), u, front + 22)),
      stood(pavilion(c.left), -440, -44), stood(pavilion(c.right), 392, -58), stood(pavilion(c.right, true), 470, -70),
    ];
  },
  near: (d, { beat }) => {
    const rail = railing(150, GOLD);
    return [...[-420, -264, 40, 196, 352].map((u) => put(rail, u, 92)), stood(trumpeter(heralds, beat), -236, 112), stood(pavilion(d.houses.left, true), -372, 118), flag(d, 'left', -282, 98, beat), flag(d, 'right', 430, 110, beat), stood(oak(4), 190, 176)];
  },
  landing: { splash: ['#fff1e6', '#f08fb0', '#45b86a', '#d9984a', '#d6304a'], across: { left: 66, right: -66 }, drop: 0, wet: false },
  side: {
    ...PLAIN, turf: [0x70c14c, 0x5cad3b], lane: [0xeed59b, 0xc9a562, 0xdcbb79], grit: [0xdcbb79, 0xfff3cf, 0xc9a562], hazard: [0xf9f2df, 0xe8dcc3, 0xf08fb0],
    props: (beat) => [{ prop: royals(beat), x: -9, up: 9 }, ...[-70, 52].map((x, i) => ({ prop: trumpeter(heralds, ((beat + i) % 2) as 0 | 1), x }))],
  },
};
