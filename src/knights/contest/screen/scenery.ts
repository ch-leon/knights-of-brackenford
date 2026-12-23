// src/knights/contest/screen/scenery.ts — where each odd contest happens, painted once for the size of the screen.
import { assetUrl, HOUSES, type HouseId } from '../../../art/knights';
import { CREAM, GOLD, WOOD } from '../../../art/knights/palette';
import { makeRng } from '../../../utils/rng';
import { loadImage } from '../../../labs/knights/canvas';
import type { ContestId } from '../content';

type Ctx = CanvasRenderingContext2D;
export const css = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
const box = (ctx: Ctx, color: number, x: number, y: number, w: number, h: number): void => { ctx.fillStyle = css(color); ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const FLOWERS = [0xffffff, 0xf4c653, 0xe58fb0] as const;

const PICTURES = ['cloud', 'trees', 'fence', 'tent-red', 'tent-blue'] as const;
type Picture = (typeof PICTURES)[number];

export class Scenery {
  private readonly pictures = new Map<Picture, HTMLImageElement>();
  /** `changed` is called as each picture arrives, so the scene can be painted again with it in. */
  constructor(private readonly id: ContestId, changed: () => void) {
    for (const p of PICTURES) void loadImage(assetUrl('scenery', p)).then((img) => { if (img) { this.pictures.set(p, img); changed(); } });
  }

  /** `horizon` is where the ground starts. The clouds are left out of the dragons' sky, because there they move. */
  paint(ctx: Ctx, w: number, h: number, horizon: number, houses: readonly HouseId[]): void {
    if (this.id === 'poetry') return this.tent(ctx, w, h, horizon, houses);
    box(ctx, 0x7cc4ea, 0, 0, w, h); box(ctx, 0xa3d8f0, 0, horizon - 70, w, 70); box(ctx, 0xc9eaf5, 0, horizon - 36, w, 36);
    if (this.id === 'dragons') { box(ctx, 0x8fce74, 0, h - 26, w, 26); for (let x = -20; x < w; x += 46) box(ctx, 0x7dbd64, x, h - 32 + (x % 3) * 3, 40, 40); return; }
    for (let x = 14, i = 0; x < w; x += 96, i++) this.put(ctx, 'cloud', x, horizon - 88 + (i % 2) * 16);
    for (let x = -8; x < w; x += 60) this.put(ctx, 'trees', x, horizon - 22);
    const rng = makeRng(23);
    box(ctx, 0x6bbd45, 0, horizon, w, h - horizon);
    for (let x = 0; x < w; x += 80) box(ctx, 0x63b041, x, horizon, 40, h - horizon);
    for (let i = 0; i < w; i++) box(ctx, rng.pick([0x57a038, 0x7dcb55]), rng.int(0, w), rng.int(horizon + 2, h), rng.int(1, 3), 1);
    for (let i = 0; i < w / 9; i++) box(ctx, rng.pick(FLOWERS), rng.int(0, w), rng.int(horizon + 6, h), 2, 2);
    box(ctx, 0x4f8f35, 0, horizon, w, 2);
    if (this.id === 'hats') { for (let x = 0; x < w; x += 46) this.put(ctx, 'fence', x, horizon - 18); return; }
    for (let x = 6, i = 0; x < w; x += 118, i++) this.put(ctx, i % 2 ? 'tent-blue' : 'tent-red', x, horizon - 66);
    this.bunting(ctx, w, horizon - 62, houses);
  }

  private put(ctx: Ctx, name: Picture, x: number, y: number): void { const p = this.pictures.get(name); if (p) ctx.drawImage(p, Math.round(x), Math.round(y)); }

  private bunting(ctx: Ctx, w: number, y: number, houses: readonly HouseId[]): void {
    for (let x = 0, i = 0; x < w; x += 9, i++) {
      const sag = Math.round(Math.sin(((x % 90) / 90) * Math.PI) * 9), c = i % 3 === 2 ? CREAM[3] : HOUSES[houses[i % houses.length]!].cloth;
      box(ctx, WOOD[0], x, y + sag, 9, 1);
      for (let r = 0; r < 4; r++) box(ctx, c, x + 1 + r, y + sag + 1 + r * 2, 7 - r * 2, 2);
    }
  }

  /** Inside: curtains, boards and lanterns. */
  private tent(ctx: Ctx, w: number, h: number, horizon: number, houses: readonly HouseId[]): void {
    box(ctx, 0x3a1f3c, 0, 0, w, h);
    for (let x = 0; x < w; x += 12) { box(ctx, 0x7c2c48, x, 0, 8, horizon); box(ctx, 0x96395a, x + 2, 0, 3, horizon); box(ctx, 0x5c2038, x + 8, 0, 4, horizon); }
    box(ctx, GOLD[1], 0, horizon - 7, w, 2); for (let x = 0; x < w; x += 4) box(ctx, GOLD[2], x, horizon - 5, 2, 4);
    box(ctx, WOOD[1], 0, horizon, w, h - horizon);
    for (let y = horizon, i = 0; y < h; y += 8, i++) { box(ctx, WOOD[2], 0, y + 1, w, 6); box(ctx, WOOD[3], 0, y + 1, w, 1); for (let x = (i % 3) * 31; x < w; x += 92) box(ctx, WOOD[1], x, y + 1, 1, 6); }
    this.bunting(ctx, w, Math.max(4, horizon - 66), houses);
  }
}
