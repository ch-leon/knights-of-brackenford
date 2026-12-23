// src/labs/knights/joust/isoYard.ts — the lists laid out on the village's grid: its lawn and dirt
// tiles, the barrier down the middle, the stands beyond it, and each house's camp at its own end.
//
// Measured in the grounds painter's units (src/art/grounds/iso3d.ts): u runs down the lane and v
// toward the viewer, 32 to a tile, with (0, 0) at the middle of the barrier.
import { dirtEdge, dirtTile, grassTile, surroundTexture } from '../../../art/grounds/tiles';
import { IsoPainter, pmod, UNIT } from '../../../art/grounds/iso3d';
import { OUTLINE } from '../../../art/grounds/palette';
import { KNIGHTS, lawnVariant, livery, type KnightId, type Livery } from '../../../art/knights';
import { GROUND, oak, pavilion, shrub, standard, supporter, type Prop } from '../../../art/knights/iso';
import { CREAM, GOLD, luma, WOOD } from '../../../art/knights/palette';
import { mix, PixelBuffer } from '../../../art/pixel';
import type { Side } from '../../../match/joust';
import { makeRng } from '../../../utils/rng';
import { gridToScreen } from '../../../world/iso';
import { toCanvas } from '../canvas';
import { BARRIER } from './backdrop';
import { START } from './script';
import type { Cast } from './view';

/** How far each lane sits from the barrier, toward the viewer. In the film's units, like everything along the lane. */
export const ISO_LANE = { left: 24, right: -24 } as const;
/** Half the barrier's length, and its height. */
const TILT = BARRIER * GROUND.x, FENCE_TALL = 22;
const STAND = { long: 140, front: -98, step: 18, rows: 3 } as const;
const STANDS = [-332, -166, 0, 166, 332] as const;
/** The mown lawn, in tiles either way of the middle, and half the picture it fills. Past it is rough grass, as round the village. */
const LAWN = { gx: 18, back: 10, front: 9, x: 900, y: 450 } as const;

const SHADE = 0x26224a;

type Ctx = CanvasRenderingContext2D;
interface Piece { image: HTMLCanvasElement; x: number; y: number }
/** Put a prop's foot, or a painter's origin, on a point of the yard. */
const put = (art: HTMLCanvasElement, foot: { x: number; y: number }, u: number, v: number): Piece => ({ image: art, x: Math.round(u - v - foot.x), y: Math.round((u + v) / 2 - foot.y) });
const stood = (p: Prop, u: number, v: number): Piece => put(toCanvas(p.buf), p, u, v);

/** Paint something `long` by `deep` on its own layer, outlined. Its far corner is its origin. */
function built(long: number, deep: number, tall: number, layers: readonly ((l: IsoPainter) => void)[]): { image: HTMLCanvasElement; x: number; y: number } {
  const w = long + deep + 16, h = tall + (long + deep) / 2 + 12, buf = new PixelBuffer(w, h), x = deep + 8, y = tall + 4;
  for (const paint of layers) { const l = new PixelBuffer(w, h); paint(new IsoPainter(l, x, y)); l.outline(OUTLINE); buf.blit(l); }
  return { image: toCanvas(buf), x, y };
}

const plank = { top: mix(WOOD[3], 0xffffff, 0.12), left: WOOD[2], right: WOOD[1] };

function stand(c: Livery, royal: boolean, seed: number, beat: 0 | 1): { image: HTMLCanvasElement; x: number; y: number } {
  const { long, step, rows } = STAND, deep = step * rows, rng = makeRng(seed), top = (row: number): number => 12 + (rows - 1 - row) * 14, awning = royal ? GOLD : c.cloth;
  const seats = (l: IsoPainter): void => {
    for (let row = 0; row < rows; row++) {
      l.box(0, row * step, long, (row + 1) * step, 0, top(row), plank, { left: (u) => (pmod(u, 20) < 1 ? WOOD[0] : WOOD[2]) });
      for (let u = 9 + (row % 2) * 6; u < long - 5; u += 13) {
        const seat = rng.next(), pick = [rng.next(), rng.next(), rng.next()] as const, loyal = rng.next() < 0.6, up = rng.next() < 0.55;
        if (seat < 0.08) continue;
        const at = l.p(u, row * step + step * 0.55, top(row));
        supporter(l.buf, at.x, at.y, loyal ? c : null, pick, beat === 1 && up);
      }
    }
    // Under the awning is in shade, so the riders stay the brightest thing in the yard.
    const { buf } = l;
    for (let y = 0; y < buf.h; y++) for (let x = 0; x < buf.w; x++) { const px = buf.get(x, y); if (px.alpha) buf.set(x, y, mix(px.color, SHADE, 0.4)); }
  };
  const rail = (l: IsoPainter): void => {
    // The front, hung with cloth.
    l.box(0, deep, long, deep + 3, 0, 17, { top: WOOD[4], left: WOOD[2], right: WOOD[1] }, {
      left: (u, z) => { const p = pmod(u, 28); return z > 3 && z < 14 && p > 5 && p < 23 ? (z < 5.5 ? c.trim[3] : p > 12 && p < 16 ? c.trim[2] : c.cloth[2]) : WOOD[pmod(u, 14) < 1 ? 0 : 2]; },
    });
  };
  const back = 82, front = 72, lip = deep * 0.62;
  const posts = (l: IsoPainter): void => { for (const u of [2, long / 2, long - 2]) l.box(u - 1.5, lip - 1.5, u + 1.5, lip + 1.5, top(1), front, { top: WOOD[4], left: WOOD[3], right: WOOD[1] }); };
  const roof = (l: IsoPainter): void => {
    for (let u = 0, i = 0; u < long; u += 10, i++) {
      const r = i % 2 ? CREAM : awning;
      l.poly([[u, -4, back], [u + 10, -4, back], [u + 10, lip, front], [u, lip, front]], r[i % 2 ? 2 : 3]);
      l.wallV(lip, u, u + 10, front - 6, front, r[i % 2 ? 1 : 2]);
    }
    l.poly([[long, -4, back], [long, lip, front], [long, lip, front - 6], [long, -4, back - 6]], awning[1]);
  };
  return built(long, deep + 3, 90, [seats, rail, posts, roof]);
}

function barrier(houses: Readonly<Record<Side, Livery>>): { image: HTMLCanvasElement; x: number; y: number } {
  const long = TILT * 2, panel = 22;
  const cloth = (u: number, z: number): number => {
    const i = Math.floor(u / panel), p = pmod(u, panel) - panel / 2, c = u < TILT ? houses.left : houses.right, r = i % 2 ? CREAM : c.cloth;
    if (Math.abs(p) < 1.2 && z > 7 && z < 15 || Math.abs(p) < 4 && Math.abs(z - 11) < 1.1) return i % 2 ? (luma(c.cloth[2]) > 190 ? c.trim[1] : c.cloth[2]) : c.trim[luma(c.cloth[2]) > 190 ? 1 : 3];
    return r[z > 15 ? 3 : z < 6 ? 1 : 2];
  };
  return built(long, 6, 26, [
    (l) => l.box(0, 2, long, 4, 4, 18, { top: CREAM[3], left: CREAM[2], right: CREAM[1] }, { left: cloth }),
    (l) => l.box(0, 1, long, 5, 17, 20, { top: WOOD[4], left: WOOD[2], right: WOOD[1] }),
    ...Array.from({ length: Math.floor(long / 44) + 1 }, (_, i) => (l: IsoPainter): void => l.box(Math.min(i * 44, long - 5), 0, Math.min(i * 44, long - 5) + 5, 6, 0, FENCE_TALL, { top: WOOD[4], left: WOOD[2], right: WOOD[0] })),
  ]);
}

/** A low rail on our side, so the lane has two edges without hiding anything in it. */
const railing = (long: number): { image: HTMLCanvasElement; x: number; y: number } => built(long, 4, 18, [
  (l) => { for (const z of [5, 11]) l.box(0, 1, long, 3, z, z + 2.5, { top: WOOD[4], left: WOOD[3], right: WOOD[1] }); },
  (l) => { for (let u = 0; u <= long - 4; u += 34) l.box(u, 0, u + 4, 4, 0, 16, { top: WOOD[4], left: WOOD[2], right: WOOD[0] }); },
]);

export class IsoYard {
  private surround: HTMLCanvasElement | null = null;
  private ground: HTMLCanvasElement | null = null;
  private tilting: Piece | null = null;
  private far: readonly [Piece[], Piece[]] = [[], []];
  private near: readonly [Piece[], Piece[]] = [[], []];
  private worn = '';

  dress({ houses, knights }: Cast): void {
    const key = `${houses.left}/${houses.right}/${knights.left}/${knights.right}`;
    if (key === this.worn) return;
    this.worn = key;
    this.surround ??= toCanvas(surroundTexture()); this.ground ??= this.lay();
    const c = { left: livery(houses.left), right: livery(houses.right) }, arms = (id: KnightId) => KNIGHTS[id].look.emblem;
    const fence = barrier(c), rail = railing(170), { long, front, step, rows } = STAND;
    this.tilting = put(fence.image, fence, -TILT, -3);
    const flag = (side: Side, u: number, v: number, beat: 0 | 1): Piece => stood(standard(c[side], arms(knights[side]), beat ? 1.6 : -0.6), u, v);
    const set = (beat: 0 | 1): [Piece[], Piece[]] => [
      [
        ...[-470, -390, 420].map((u, i) => stood(oak(i), u, -190 + (i % 2) * 30)),
        ...STANDS.map((u, i) => { const s = stand(u < 0 ? c.left : u > 0 ? c.right : c[i % 2 ? 'left' : 'right'], u === 0, 31 + i, beat); return put(s.image, s, u - long / 2, front - step * rows); }),
        ...[-415, -249, -83].map((u) => flag('left', u, front - 8, beat)), ...[83, 249, 415].map((u) => flag('right', u, front - 8, beat)),
        stood(pavilion(c.left), -440, -36), stood(pavilion(c.right, true), 462, -70), stood(pavilion(c.right), 372, -74 + 20), stood(shrub(1), 322, -46), stood(shrub(2), -404, -66),
      ],
      [
        ...[-352, -176, 0, 176].map((u) => put(rail.image, rail, u, 78)),
        stood(pavilion(c.left, true), -352, 104), stood(oak(3), -210, 150), stood(shrub(3), -150, 100), stood(shrub(4), 60, 104), stood(oak(4), 190, 170), stood(shrub(5), 330, 100),
        flag('left', -300, 84, beat), flag('right', 446, 110, beat),
      ],
    ];
    const [a, b] = [set(0), set(1)];
    this.far = [a[0], b[0]]; this.near = [a[1], b[1]];
  }

  /** Lawn and lanes, tile by tile, as the village lays them. */
  private lay(): HTMLCanvasElement {
    const c = document.createElement('canvas'); c.width = LAWN.x * 2; c.height = LAWN.y * 2;
    const ctx = c.getContext('2d')!, grass = ([0, 1, 2] as const).map((v) => toCanvas(grassTile(v))), dirt = toCanvas(dirtTile()), fringe = { n: toCanvas(dirtEdge('n')), s: toCanvas(dirtEdge('s')) };
    ctx.translate(LAWN.x, LAWN.y);
    for (let gx = -LAWN.gx; gx < LAWN.gx; gx++) for (let gy = -LAWN.back; gy < LAWN.front; gy++) {
      const p = gridToScreen(gx, gy), lane = gy === 0 || gy === -1;
      ctx.drawImage(lane ? dirt : grass[lawnVariant(gx, gy)]!, p.x - 32, p.y);
      if (lane) ctx.drawImage(gy === 0 ? fringe.s : fringe.n, p.x - 32, p.y);
    }
    // Chalk where each rider starts.
    ctx.fillStyle = '#faf1da';
    for (const f of [-START, START]) for (let v = -UNIT + 5; v < UNIT - 5; v++) { const u = f * GROUND.x; ctx.fillRect(Math.round(u - v), Math.round((u + v) / 2), 3, 1); }
    return c;
  }

  behind(ctx: Ctx, w: number, h: number, ox: number, oy: number, beat: 0 | 1): void {
    const s = this.surround;
    if (!s || !this.ground) return;
    for (let y = pmod(oy, s.height) - s.height; y < h; y += s.height) for (let x = pmod(ox, s.width) - s.width; x < w; x += s.width) ctx.drawImage(s, x, y);
    ctx.drawImage(this.ground, ox - LAWN.x, oy - LAWN.y);
    this.show(ctx, this.far[beat], ox, oy);
  }
  tilt(ctx: Ctx, ox: number, oy: number): void { if (this.tilting) this.show(ctx, [this.tilting], ox, oy); }
  /** What stands between us and the near lane. Kept low, or well off to the side. */
  front(ctx: Ctx, ox: number, oy: number, beat: 0 | 1): void { this.show(ctx, this.near[beat], ox, oy); }

  private show(ctx: Ctx, pieces: readonly Piece[], ox: number, oy: number): void { for (const p of pieces) ctx.drawImage(p.image, ox + p.x, oy + p.y); }
}
