// src/labs/knights/stage.ts — the knight on their ground: a castle yard, or the lists.
import { assetUrl, CLIPS, SIZES, type Mode, type State } from '../../art/knights';
import { applyFit, fitPixels, loadImage, type Fit, type FrameCache } from './canvas';
import type { LabState } from './state';

/** Art pixels above the ground line that have to be on screen, and below it. */
const ROOM: Readonly<Record<Mode, { w: number; above: number }>> = { foot: { w: 132, above: 91 }, mounted: { w: 176, above: 124 } };
const BELOW = 15;
/** Lists for what happens at a tourney; the yard for everything else. */
const LISTS: Readonly<Record<State, boolean>> = { idle: false, walk: false, cheer: true, slash: false, lanceCharge: true };

const TILES = ['cloud', 'trees', 'wall', 'stands', 'grass', 'lane', 'fence', 'tent-red', 'tent-blue'] as const;
type Tile = (typeof TILES)[number];

export class KnightStage {
  private readonly tiles = new Map<Tile, CanvasImageSource & { width: number; height: number }>();
  private fit: Fit = { zoom: 1, w: 1, h: 1, cssW: 1, cssH: 1 };
  /** How far the ground has slid, in art pixels. */
  private slid = 0;

  constructor(readonly canvas: HTMLCanvasElement, private readonly frames: FrameCache, private readonly ready: () => void) {
    for (const t of TILES) {
      void loadImage(assetUrl('scenery', t)).then((img) => {
        if (!img) return;
        // The prototype saved its scenery at double size; back to one pixel per pixel.
        const c = document.createElement('canvas');
        c.width = img.width / 2; c.height = img.height / 2;
        const ctx = c.getContext('2d')!; ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, 0, 0, c.width, c.height);
        this.tiles.set(t, c); this.ready();
      });
    }
  }

  resize(boxW: number, boxH: number, dpr: number, mode: Mode): void {
    const r = ROOM[mode];
    this.fit = fitPixels(boxW, boxH, dpr, { w: r.w, h: r.above + BELOW });
    applyFit(this.canvas, this.fit);
  }

  /** Slide the ground by `frames` frames of this clip. */
  travel(s: LabState, frames: number): void { this.slid += CLIPS[s.state].travel[s.mode] * frames; }

  draw(s: LabState): void {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    const { w, h } = this.fit, ground = h - BELOW, horizon = ground - 17, lists = LISTS[s.state];
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#7cc4ea'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a3d8f0'; ctx.fillRect(0, Math.max(0, horizon - 70), w, 40);
    ctx.fillStyle = '#c9eaf5'; ctx.fillRect(0, Math.max(0, horizon - 42), w, 42);
    this.row(ctx, 'cloud', 10, w, 0.08, 74); this.row(ctx, 'cloud', 30, w, 0.05, 104, 40);
    this.row(ctx, 'trees', horizon - (lists ? 34 : 30), w, 0.3);
    if (lists) this.row(ctx, 'stands', horizon - 32, w, 0.6);
    else {
      this.row(ctx, 'wall', horizon - 26, w, 0.45);
      this.row(ctx, 'tent-red', horizon - 34, w, 0.6, 150, 14); this.row(ctx, 'tent-blue', horizon - 34, w, 0.6, 150, 104);
    }
    ctx.fillStyle = '#6bbd45'; ctx.fillRect(0, horizon, w, h - horizon);
    this.row(ctx, 'grass', horizon, w, 1);
    ctx.fillStyle = '#dcbf86'; ctx.fillRect(0, ground - 6, w, 14);
    this.row(ctx, 'lane', ground - 5, w, 1);
    ctx.fillStyle = '#b8975e'; ctx.fillRect(0, ground - 6, w, 1); ctx.fillRect(0, ground + 7, w, 1);
    if (lists) this.row(ctx, 'fence', ground - 20, w, 1);

    const size = SIZES[s.mode], x = Math.round(w / 2 - (s.mode === 'mounted' ? 4 : 2));
    ctx.fillStyle = 'rgba(48, 34, 30, 0.32)';
    const half = s.mode === 'mounted' ? 34 : 15;
    ctx.fillRect(x - half, ground - 1, half * 2, 3); ctx.fillRect(x - half + 3, ground - 2, half * 2 - 6, 5);
    ctx.drawImage(this.frames.knight(s), x - size.x, ground - size.y);
  }

  /** Repeat a tile across the stage at a given depth. */
  private row(ctx: CanvasRenderingContext2D, name: Tile, y: number, w: number, depth: number, gap = 0, shift = 0): void {
    const t = this.tiles.get(name);
    if (!t) return;
    const every = gap || t.width, rows = name === 'grass' ? 2 : 1;
    const start = -(((Math.round(this.slid * depth) - shift) % every) + every) % every;
    for (let r = 0; r < rows; r++) for (let x = start; x < w; x += every) ctx.drawImage(t, x, y + r * t.height);
  }
}
