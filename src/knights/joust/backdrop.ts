// src/knights/joust/backdrop.ts — the tiltyard, painted once per matchup: stands full of
// supporters in both houses' colours, banners, the two lanes, and the barrier between them.
import { assetUrl, livery, type HouseId } from '../../art/knights';
import { CREAM, GOLD, luma, SKIN, TAN, WOOD } from '../../art/knights/palette';
import { makeRng } from '../../utils/rng';
import { supporter } from '../../art/knights/iso';
import { PixelBuffer } from '../../art/pixel';
import { loadImage, toCanvas } from './canvas';
import type { SideLook } from './fields/types';

/** World pixels each side of the middle that have scenery, and the barrier's reach. */
export const YARD = 620;
export const BARRIER = 264;
/** Feet of the far and near riders, and of the barrier. Up is negative. */
export const LANE = { left: 2, right: -16, barrier: -7 } as const;
const STANDS_FOOT = -31, STANDS_TALL = 92;
/** Room under the stands for whatever stands in front of them. */
const PORCH = 8;
const FENCE_TALL = 24;

export const css = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
type Ctx = CanvasRenderingContext2D;
const sheet = (w: number, h: number, paint: (ctx: Ctx) => void): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!; ctx.imageSmoothingEnabled = false; paint(ctx);
  return c;
};
const box = (ctx: Ctx, color: number, x: number, y: number, w: number, h: number): void => { ctx.fillStyle = css(color); ctx.fillRect(x, y, w, h); };

const HAIR = [0x3b2a26, 0x65493a, 0xc0803a, 0xe6c07a, 0x8a8494, 0x2a2230] as const;
const SMOCK = [0x7d5a48, 0x5d6b7a, 0x8a7a4a, 0x6b4a6a, 0xb8a99d] as const;

/** The stands with everyone sitting (0) or half of them on their feet (1). */
function paintStands(ctx: Ctx, houses: { left: HouseId; right: HouseId }, beat: 0 | 1): void {
  const rng = makeRng(77), blocks = [-520, -330, -86, 104, 294].map((x, i) => ({ x, w: 172, royal: i === 2 }));
  // Tall house banners in the gaps.
  for (const x of [-560, -339, -96, 95, 285, 480, 560]) {
    const c = livery(x < 0 ? houses.left : houses.right), at = x + YARD;
    box(ctx, WOOD[1], at, 6, 2, STANDS_TALL - 6); box(ctx, GOLD[2], at - 1, 4, 4, 3);
    const drift = beat ? 1 : 0;
    box(ctx, c.cloth[1], at - 7 + drift, 10, 16, 34); box(ctx, c.cloth[2], at - 6 + drift, 10, 13, 33);
    box(ctx, c.trim[3], at - 1 + drift, 14, 3, 22); box(ctx, c.trim[3], at - 5 + drift, 21, 11, 3);
    box(ctx, c.cloth[2], at - 7 + drift, 44, 5, 5); box(ctx, c.cloth[1], at + 4 + drift, 44, 5, 5);
  }
  for (const { x, w, royal } of blocks) {
    const at = x + YARD, side = (px: number): HouseId => (px - YARD < 0 ? houses.left : houses.right), top = royal ? 6 : 16;
    box(ctx, WOOD[0], at, top + 12, w, STANDS_TALL - top - 12);
    for (let row = 0; row < 4; row++) {
      const y = 33 + row * 13;
      box(ctx, WOOD[1], at + 2, y + 7, w - 4, 6); box(ctx, WOOD[2], at + 2, y + 7, w - 4, 1);
      for (let px = at + 5 + (row % 2) * 4; px < at + w - 8; px += 8) {
        const seat = rng.next(), up = rng.next() < 0.55, loyal = rng.next() < 0.6, skin = rng.next() < 0.5 ? SKIN : TAN, hair = rng.pick(HAIR), smock = rng.pick(SMOCK), waves = rng.next() < 0.45;
        if (seat < 0.07) continue;
        const lift = beat && up ? 3 : 0, c = livery(side(px)), coat = loyal ? c.cloth[2] : smock;
        box(ctx, coat, px - 1, y + 2 - lift, 7, 6 + lift); box(ctx, skin[2], px, y - 3 - lift, 5, 5); box(ctx, hair, px, y - 4 - lift, 5, 2);
        if (lift && waves) { box(ctx, skin[2], px - 2, y - 4 - lift, 1, 6); box(ctx, skin[2], px + 6, y - 4 - lift, 1, 6); }
        // A few have brought flags.
        if (loyal && seat > 0.86) { box(ctx, WOOD[3], px + 6, y - 9 - lift, 1, 11); box(ctx, c.trim[3], px + 7, y - 9 - lift, 6, 2); box(ctx, c.cloth[3], px + 7, y - 7 - lift, 6, 2); }
      }
    }
    // Front rail, hung with cloth.
    box(ctx, WOOD[2], at, STANDS_TALL - 9, w, 9); box(ctx, WOOD[3], at, STANDS_TALL - 9, w, 1);
    for (let px = at + 4; px < at + w - 12; px += 24) {
      const c = livery(side(px)); box(ctx, c.cloth[2], px, STANDS_TALL - 8, 14, 6); box(ctx, c.trim[2], px, STANDS_TALL - 2, 14, 1);
    }
    // Everything under the roof sits in shade, which also keeps the riders the brightest thing on screen.
    ctx.fillStyle = 'rgba(38, 34, 74, 0.34)'; ctx.fillRect(at, top + 12, w, STANDS_TALL - top - 21);
    for (const px of [at, at + w / 2 - 1, at + w - 3]) { box(ctx, WOOD[1], px, top + 8, 3, STANDS_TALL - top - 8); box(ctx, WOOD[3], px, top + 8, 1, STANDS_TALL - top - 8); }
    // Striped awning with a scalloped edge.
    for (let px = at - 4, i = 0; px < at + w + 4; px += 8, i++) {
      const c = royal ? GOLD : livery(side(px)).cloth, tone = i % 2 ? CREAM : c;
      box(ctx, tone[2], px, top, 8, 12); box(ctx, tone[3], px, top, 8, 2); box(ctx, tone[1], px, top + 10, 8, 2); box(ctx, tone[1], px + 1, top + 12, 6, 2);
    }
    if (royal) { box(ctx, GOLD[3], at + w / 2 - 4, 0, 8, 6); box(ctx, GOLD[4], at + w / 2 - 1, 0, 2, 3); }
  }
}

/** No stands: everyone leans on a fence instead. */
function paintFence(ctx: Ctx, houses: { left: HouseId; right: HouseId }, beat: 0 | 1, [dark, mid, light]: readonly [number, number, number]): void {
  const rng = makeRng(83), w = YARD * 2, folk = new PixelBuffer(w, STANDS_TALL);
  for (const y of [62, 74]) for (let x = 8 + rng.int(0, 8); x < w - 8; x += rng.int(13, 24)) {
    const gap = Math.abs(x - YARD) < 36, c = livery(x < YARD ? houses.left : houses.right), loyal = rng.next() < 0.4, up = rng.next() < 0.5, pick = [rng.next(), rng.next(), rng.next()] as const;
    if (!gap) supporter(folk, x, y + rng.int(0, 3), loyal ? c : null, pick, beat === 1 && up);
  }
  ctx.drawImage(toCanvas(folk), 0, 0);
  box(ctx, dark, 0, STANDS_TALL - 20, w, 20); box(ctx, mid, 0, STANDS_TALL - 19, w, 18); box(ctx, light, 0, STANDS_TALL - 19, w, 2);
  for (let i = 0; i < 700; i++) box(ctx, rng.pick([dark, light, mid]), rng.int(0, w), STANDS_TALL - rng.int(4, 16), rng.int(2, 7), 1);
}

function paintGround(ctx: Ctx, foot: number, { turf, fleck, flowers, lane, grit, hazard }: SideLook): void {
  const rng = makeRng(19), w = YARD * 2;
  // Mown turf in broad bands, then the two dirt lanes.
  for (let x = 0; x < w; x += 40) { box(ctx, (x / 40) % 2 ? turf[1] : turf[0], x, 0, 40, 260); }
  for (let i = 0; i < 900; i++) { const x = rng.int(0, w), y = rng.int(0, 200); box(ctx, rng.pick(fleck), x, y, rng.int(1, 3), 1); }
  for (let i = 0; i < (flowers ? 90 : 0); i++) { const x = rng.int(0, w), y = foot + rng.int(18, 120); box(ctx, rng.pick([0xffffff, 0xf4c653, 0xe58fb0]), x, y, 2, 2); }
  // Where a rider comes down, on their own side of each lane.
  if (hazard) for (const [at, y, deep] of [[-150, foot + 9, 11], [150, foot + LANE.right - 9, 7]] as const) for (let row = -deep; row < deep; row++) {
    const half = Math.round(78 * Math.sqrt(1 - ((row + 0.5) / deep) ** 2)) + rng.int(-4, 4);
    box(ctx, hazard[0], YARD + at - half, y + row, half * 2, 1); box(ctx, hazard[1], YARD + at - half + 4, y + row, Math.max(0, half * 2 - 8), 1);
    for (let i = 0; i < 6; i++) box(ctx, hazard[2], YARD + at + rng.int(-half + 6, half - 6), y + row, rng.int(1, 5), 1);
  }
  for (const [y, h] of [[foot + LANE.right - 5, 11], [foot + LANE.left - 5, 14]] as const) {
    box(ctx, lane[0], 0, y, w, h); box(ctx, lane[1], 0, y, w, 1); box(ctx, lane[2], 0, y + h - 1, w, 1);
    for (let i = 0; i < 260; i++) box(ctx, rng.pick(grit), rng.int(0, w), y + rng.int(2, h - 3), rng.int(1, 4), 1);
    // Chalk marks where each rider starts, and one at the middle.
    for (const x of [YARD - 278, YARD + 276, YARD - 1]) box(ctx, 0xfaf1da, x, y + 1, 2, h - 2);
  }
}

function paintBarrier(ctx: Ctx, houses: { left: HouseId; right: HouseId }): void {
  const w = BARRIER * 2;
  ctx.fillStyle = 'rgba(48, 34, 30, 0.3)'; ctx.fillRect(0, FENCE_TALL - 1, w + 4, 3);
  for (let x = 0, i = 0; x < w; x += 24, i++) {
    const c = livery(x < BARRIER ? houses.left : houses.right), cloth = i % 2 ? CREAM : c.cloth;
    box(ctx, cloth[2], x, 5, 24, 14); box(ctx, cloth[3], x, 5, 24, 2); box(ctx, cloth[1], x, 17, 24, 2); box(ctx, cloth[1], x + 22, 5, 2, 14);
    const mark = i % 2 ? (luma(c.cloth[2]) > 190 ? c.trim[1] : c.cloth[2]) : c.trim[luma(c.cloth[2]) > 190 ? 1 : 3];
    box(ctx, mark, x + 11, 8, 2, 8); box(ctx, mark, x + 8, 11, 8, 2);
  }
  box(ctx, WOOD[1], 0, 2, w, 4); box(ctx, WOOD[3], 0, 2, w, 1); box(ctx, WOOD[2], 0, 3, w, 2);
  box(ctx, WOOD[1], 0, 19, w, 3); box(ctx, WOOD[2], 0, 19, w, 1);
  for (let x = 0; x <= w; x += 48) { const px = Math.min(x, w - 4); box(ctx, WOOD[0], px, 0, 5, FENCE_TALL); box(ctx, WOOD[2], px + 1, 0, 3, FENCE_TALL); box(ctx, WOOD[4], px + 1, 0, 1, FENCE_TALL); }
}

const FAR = ['cloud', 'trees', 'wall'] as const;
type Far = (typeof FAR)[number];

export class Backdrop {
  private readonly far = new Map<Far, HTMLCanvasElement>();
  private stands: [HTMLCanvasElement, HTMLCanvasElement] | null = null;
  private barrier: HTMLCanvasElement | null = null;
  private ground: HTMLCanvasElement | null = null;
  private look: SideLook | null = null;

  constructor() {
    for (const t of FAR) void loadImage(assetUrl('scenery', t)).then((img) => {
      // The prototype saved its scenery at double size; back to one pixel per pixel.
      if (img) this.far.set(t, sheet(img.width / 2, img.height / 2, (ctx) => ctx.drawImage(img, 0, 0, img.width / 2, img.height / 2)));
    });
  }

  dress(left: HouseId, right: HouseId, look: SideLook): void {
    if (look !== this.look) { this.ground = sheet(YARD * 2, 260, (ctx) => paintGround(ctx, 40, look)); this.look = look; }
    const houses = { left, right }, stand = (beat: 0 | 1): HTMLCanvasElement => sheet(YARD * 2, STANDS_TALL + PORCH, (ctx) => {
      if (look.crowd === 'stands') paintStands(ctx, houses, beat); else paintFence(ctx, houses, beat, look.crowd);
      for (const { prop, x, up = 0 } of look.props(beat)) ctx.drawImage(toCanvas(prop.buf), YARD + x - prop.x, STANDS_TALL + 4 - up - prop.y);
    });
    this.stands = [stand(0), stand(1)];
    this.barrier = sheet(BARRIER * 2 + 4, FENCE_TALL + 2, (ctx) => paintBarrier(ctx, houses));
  }

  /** Everything behind the riders. (ox, foot) is where the world's (0, 0) falls on the canvas. */
  behind(ctx: Ctx, w: number, h: number, ox: number, foot: number, camera: number, beat: 0 | 1): void {
    const horizon = foot + STANDS_FOOT;
    const [high, mid, low] = this.look?.night ? ['#161c44', '#1e2856', '#2b3a6c'] : ['#7cc4ea', '#a3d8f0', '#c9eaf5'];
    ctx.fillStyle = high; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = mid; ctx.fillRect(0, horizon - 116, w, 116);
    ctx.fillStyle = low; ctx.fillRect(0, horizon - 84, w, 84);
    this.row(ctx, 'cloud', horizon - 142, w, camera * 0.12, 96, 20); this.row(ctx, 'cloud', horizon - 118, w, camera * 0.18, 142, 70);
    this.row(ctx, 'wall', horizon - 44, w, camera * 0.5); this.row(ctx, 'trees', horizon - 22, w, camera * 0.7);
    if (this.look?.night) { ctx.fillStyle = 'rgba(20, 26, 70, 0.6)'; ctx.fillRect(0, 0, w, foot - 40); }
    ctx.fillStyle = css(this.look?.turf[0] ?? 0x6bbd45); ctx.fillRect(0, foot - 40, w, h);
    if (this.ground) ctx.drawImage(this.ground, ox - YARD, foot - 40);
    ctx.fillStyle = 'rgba(40, 66, 34, 0.3)'; ctx.fillRect(0, horizon, w, 3);
    if (this.stands) ctx.drawImage(this.stands[beat], ox - YARD, horizon - STANDS_TALL);
  }

  tilt(ctx: Ctx, ox: number, foot: number): void {
    if (this.barrier) ctx.drawImage(this.barrier, ox - BARRIER, foot + LANE.barrier - FENCE_TALL);
  }

  private row(ctx: Ctx, name: Far, y: number, w: number, slid: number, gap = 0, shift = 0): void {
    const t = this.far.get(name);
    if (!t) return;
    const every = gap || t.width, start = -(((Math.round(slid) - shift) % every) + every) % every;
    for (let x = start; x < w; x += every) ctx.drawImage(t, x, y);
  }
}
