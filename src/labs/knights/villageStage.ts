// src/labs/knights/villageStage.ts — the village on a canvas: pan, zoom, tap a building.
//
// Buildings are painted a few at a time between frames, so opening the tab or changing house never
// freezes the page; until a new colour is ready the old one stays up.
import {
  BOUNDS, building, BUILDING_IDS, buildingArt, cornerOf, DECOR_PLACEMENTS, decorArt, drawOrder, FLAG_FRAMES, flagArt, frameCount,
  groundAt, groundEdges, lawnVariant, livery, PLACEMENTS, SAIL_FRAMES, sailsArt, SIZES, SMOKE_FRAMES, smokeArt, knightFrame,
  VILLAGE_H, VILLAGE_W, WALKS, walkAt, behind,
  type BuildingId, type Drawn, type HouseId, type KnightId, type Moving, type Placement,
} from '../../art/knights';
import { dirtEdge, dirtTile, grassTile, pathEdge, pathTile, SIDES, surroundTexture, type Side } from '../../art/grounds/tiles';
import { gridToScreen } from '../../world/iso';
import { reduce } from '../art/chibi/scale';
import type { PixelBuffer } from '../../art/pixel';
import { applyFit, toCanvas, type Fit } from './canvas';

/** Milliseconds of painting allowed per frame while buildings are being coloured. */
const PAINT_BUDGET = 9;
/** How far a finger can wander and still count as a tap, in CSS pixels. */
const TAP_SLOP = 8;

interface Still extends Drawn {
  image: HTMLCanvasElement;
  /** For buildings: which placement, its solid pixels for tapping, and what moves on it. */
  placement?: number; art?: PixelBuffer; moving?: Moving[];
}
interface Picture { image: HTMLCanvasElement; art: PixelBuffer; x: number; y: number; moving: Moving[] }

/** Which building's painted pixels are under a world point, front first. */
export function pickBuilding(stills: readonly Pick<Still, 'left' | 'top' | 'art' | 'placement'>[], x: number, y: number): number | null {
  for (let i = stills.length - 1; i >= 0; i--) {
    const s = stills[i];
    if (s.art && s.placement !== undefined && s.art.get(Math.floor(x - s.left), Math.floor(y - s.top)).alpha > 0) return s.placement;
  }
  return null;
}

/** Keep the view over the village, or centred when the whole width fits. */
export function clampView(x: number, y: number, viewW: number, viewH: number): { x: number; y: number } {
  const clamp = (v: number, lo: number, hi: number): number => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
  const left = -BOUNDS.originX, m = 24;
  return { x: clamp(x, left + viewW / 2 - m, left + BOUNDS.w - viewW / 2 + m), y: clamp(y, viewH / 2 - 90, BOUNDS.h - viewH / 2 + m) };
}

export class VillageStage {
  selected: number | null = null;
  onSelect: (index: number | null) => void = () => {};
  private fit: Fit = { zoom: 2, w: 1, h: 1, cssW: 1, cssH: 1 };
  private box = { w: 1, h: 1, dpr: 1 };
  /** World pixel in the middle of the view. */
  private at = { x: 0, y: 200 };
  private zoomStep = 0;
  private ground: HTMLCanvasElement | null = null;
  private surround: HTMLCanvasElement | null = null;
  private readonly pictures = new Map<string, Picture>();
  private readonly outlines = new Map<string, HTMLCanvasElement>();
  private readonly small = new Map<string, HTMLCanvasElement>();
  private readonly shown = new Map<BuildingId, HouseId>();
  private stills: Still[] = [];
  private house: HouseId;
  private queue: BuildingId[] = [];
  private overlays: { flag: HTMLCanvasElement[]; smoke: HTMLCanvasElement[]; sails: HTMLCanvasElement[] } | null = null;
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private moved = 0;
  private pinch = 0;

  constructor(readonly canvas: HTMLCanvasElement, house: HouseId) {
    this.house = house;
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    for (const end of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(end, (e) => this.up(e, end === 'pointerup'));
  }


  get dragging(): boolean { return this.pointers.size > 0; }

  setHouse(house: HouseId): void {
    if (house === this.house && this.shown.size) return;
    this.house = house; this.overlays = null; this.small.clear();
    this.outlines.clear();
    // What is on screen first: the keep, then the rest in order.
    this.queue = BUILDING_IDS.filter((id) => this.shown.get(id) !== house);
  }

  resize(boxW: number, boxH: number, dpr: number): void { this.box = { w: boxW, h: boxH, dpr }; this.refit(); }
  /** Zoom steps are whole device pixels per art pixel. Returns whether it changed. */
  zoom(by: 1 | -1): boolean {
    const before = this.fit.zoom; this.zoomStep += by; this.refit();
    // Don't bank steps past either end.
    if (this.fit.zoom === before) this.zoomStep -= by;
    return this.fit.zoom !== before;
  }
  home(): void { this.zoomStep = 0; this.refit(); this.focus(PLACEMENTS.findIndex((p) => p.id === 'keep')); }

  focus(index: number): void {
    const p = PLACEMENTS[index], { w, h } = building(p.id), c = gridToScreen(p.gx + w / 2, p.gy + h / 2);
    this.at = { x: c.x, y: c.y - 14 }; this.clamp();
  }

  private refit(): void {
    const { w, h, dpr } = this.box, usual = Math.max(1, Math.round(dpr * 0.75));
    const zoom = Math.max(1, Math.min(Math.ceil(dpr * 2), usual + this.zoomStep));
    const pw = Math.max(1, Math.floor((w * dpr) / zoom)), ph = Math.max(1, Math.floor((h * dpr) / zoom));
    this.fit = { zoom, w: pw, h: ph, cssW: (pw * zoom) / dpr, cssH: (ph * zoom) / dpr };
    applyFit(this.canvas, this.fit); this.clamp();
  }
  private clamp(): void { this.at = clampView(this.at.x, this.at.y, this.fit.w, this.fit.h); }

  // ── Touch ────────────────────────────────────────────────────────────────
  private down(e: PointerEvent): void {
    if (this.pointers.size === 0) this.moved = 0;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.canvas.setPointerCapture?.(e.pointerId);
    if (this.pointers.size === 2) { this.pinch = this.spread(); this.moved = Infinity; }
  }
  private spread(): number { const [a, b] = [...this.pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }
  private move(e: PointerEvent): void {
    const from = this.pointers.get(e.pointerId);
    if (!from) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    from.x = e.clientX; from.y = e.clientY;
    if (this.pointers.size === 2) {
      const now = this.spread();
      if (now > this.pinch * 1.25) { this.zoom(1); this.pinch = now; } else if (now < this.pinch * 0.8) { this.zoom(-1); this.pinch = now; }
      return;
    }
    this.moved += Math.hypot(dx, dy);
    if (this.moved < TAP_SLOP) return;
    // The ground stays under the finger.
    const k = this.box.dpr / this.fit.zoom;
    this.at.x -= dx * k; this.at.y -= dy * k; this.clamp();
  }
  private up(e: PointerEvent, tap: boolean): void {
    if (!this.pointers.delete(e.pointerId) || this.pointers.size || !tap || this.moved >= TAP_SLOP) return;
    const r = this.canvas.getBoundingClientRect(), k = this.box.dpr / this.fit.zoom, o = this.corner();
    this.selected = pickBuilding(this.stills, o.x + (e.clientX - r.left) * k, o.y + (e.clientY - r.top) * k);
    this.onSelect(this.selected);
  }
  private corner(): { x: number; y: number } { return { x: Math.round(this.at.x - this.fit.w / 2), y: Math.round(this.at.y - this.fit.h / 2) }; }

  // ── Painting ─────────────────────────────────────────────────────────────
  private paintGround(): void {
    const c = document.createElement('canvas'); c.width = BOUNDS.w; c.height = BOUNDS.h;
    const ctx = c.getContext('2d')!;
    const grass = ([0, 1, 2] as const).map((v) => toCanvas(grassTile(v))), dirt = toCanvas(dirtTile()), path = toCanvas(pathTile());
    const edges = (make: (s: Side) => PixelBuffer): Map<Side, HTMLCanvasElement> => new Map(SIDES.map((s) => [s, toCanvas(make(s))]));
    const curb = edges(pathEdge), fringe = edges(dirtEdge);
    for (let gy = 0; gy < VILLAGE_H; gy++) for (let gx = 0; gx < VILLAGE_W; gx++) {
      const p = cornerOf({ gx, gy }), x = p.x + BOUNDS.originX - 32, kind = groundAt(gx, gy);
      ctx.drawImage(kind === 'dirt' ? dirt : kind === 'cobble' ? path : grass[lawnVariant(gx, gy)], x, p.y);
      for (const s of groundEdges(gx, gy)) ctx.drawImage((kind === 'cobble' ? curb : fringe).get(s)!, x, p.y);
    }
    this.ground = c; this.surround = toCanvas(surroundTexture());
  }

  /** Do a slice of whatever painting is waiting. Returns true if the picture changed. */
  prepare(): boolean {
    if (!this.ground) { this.paintGround(); if (!this.shown.size) this.queue = [...BUILDING_IDS]; return true; }
    if (!this.queue.length) return false;
    const until = performance.now() + PAINT_BUDGET;
    do {
      const id = this.queue.shift()!, key = `${id}/${this.house}`;
      if (!this.pictures.has(key)) {
        const { buf, x, y, moving } = buildingArt(id, livery(this.house));
        this.pictures.set(key, { image: toCanvas(buf), art: buf, x, y, moving });
      }
      this.shown.set(id, this.house);
    } while (this.queue.length && performance.now() < until);
    // Keep only what is on screen.
    if (!this.queue.length) for (const k of this.pictures.keys()) if (!k.endsWith(`/${this.house}`)) this.pictures.delete(k);
    this.arrange();
    return true;
  }

  private arrange(): void {
    const c = livery(this.house), stills: Still[] = [];
    PLACEMENTS.forEach((p, placement) => {
      const pic = this.pictureOf(p), { w, h } = building(p.id);
      if (!pic) return;
      const o = cornerOf(p), left = o.x - pic.x, top = o.y - pic.y;
      stills.push({ ...p, w, h, left, top, right: left + pic.art.w, bottom: top + pic.art.h, image: pic.image, art: pic.art, moving: pic.moving, placement });
    });
    for (const d of DECOR_PLACEMENTS) {
      const key = `${d.id}/${d.variant}/${this.house}`;
      let image = this.small.get(key);
      if (!image) this.small.set(key, image = toCanvas(decorArt(d.id, c, d.variant).buf));
      const o = gridToScreen(d.gx, d.gy), left = o.x - 32, top = o.y - 64;
      stills.push({ gx: d.gx, gy: d.gy, w: 0, h: 0, left, top, right: left + 64, bottom: top + 72, image });
    }
    this.stills = drawOrder(stills);
  }
  private pictureOf(p: Placement): Picture | undefined { return this.pictures.get(`${p.id}/${this.shown.get(p.id)}`); }

  private villager(knight: KnightId, state: 'walk' | 'lanceCharge', frame: number, mounted: boolean): HTMLCanvasElement {
    const key = `${knight}/${state}/${frame}/${mounted}`;
    let c = this.small.get(key);
    // The chibi study's own reducer: half size, one original colour per pixel, edges kept dark.
    if (!c) this.small.set(key, c = toCanvas(reduce(knightFrame({ knight, house: this.house, state, frame, mode: mounted ? 'mounted' : 'foot' }), 2)));
    return c;
  }

  draw(ms: number): void {
    const ctx = this.canvas.getContext('2d');
    if (!ctx || !this.ground || !this.surround) return;
    const c = livery(this.house);
    this.overlays ??= {
      flag: Array.from({ length: FLAG_FRAMES }, (_, f) => toCanvas(flagArt(c, f).buf)),
      smoke: Array.from({ length: SMOKE_FRAMES }, (_, f) => toCanvas(smokeArt(f).buf)),
      sails: Array.from({ length: SAIL_FRAMES }, (_, f) => toCanvas(sailsArt(c, f).buf)),
    };
    const o = this.corner(), { w, h } = this.fit;
    ctx.imageSmoothingEnabled = false;
    const n = this.surround.width, wrap = (v: number): number => ((v % n) + n) % n;
    for (let y = -wrap(o.y); y < h; y += n) for (let x = -wrap(o.x); x < w; x += n) ctx.drawImage(this.surround, x, y);
    ctx.drawImage(this.ground, -BOUNDS.originX - o.x, -o.y);

    const extras: { after: number; draw: () => void }[] = [];
    WALKS.forEach((path, i) => {
      const knight = (['cael', 'osric', 'pip', 'hesper'] as const)[i], t = (ms / 1000) * 0.75 + i * 5, p = walkAt(path, t);
      extras.push(this.person(p, knight, 'walk', Math.floor(ms / 95) % frameCount('walk'), false, o));
    });
    // One rider practising along the near side of the tilt.
    const yard = PLACEMENTS.findIndex((p) => p.id === 'tiltyard'), tilt = PLACEMENTS[yard];
    const lap = (ms / 1000 / 5) % 2, back = lap > 1, u = back ? 2 - lap : lap;
    const rider = this.person({ gx: tilt.gx + 1.1 + u * 3.4, gy: tilt.gy + 2.12, right: !back }, 'torra', back ? 'walk' : 'lanceCharge', back ? Math.floor(ms / 95) % 8 : 2 + (Math.floor(ms / 65) % 8), true, o);
    extras.push({ ...rider, after: this.stills.findIndex((s) => s.placement === yard) });

    this.stills.forEach((s, i) => {
      const x = s.left - o.x, y = s.top - o.y;
      if (x < w && y < h && s.right > o.x && s.bottom > o.y) {
        if (s.placement !== undefined && s.placement === this.selected) ctx.drawImage(this.outlineOf(s), x - 1, y - 1);
        ctx.drawImage(s.image, x, y);
      }
      for (const m of s.moving ?? []) this.drawMoving(ctx, m, x + m.x, y + m.y, ms, i);
      for (const e of extras) if (e.after === i) e.draw();
    });
    if (this.selected !== null) this.drawTag(ctx, this.selected, o);
  }

  private person(p: { gx: number; gy: number; right: boolean }, knight: KnightId, state: 'walk' | 'lanceCharge', frame: number, mounted: boolean, o: { x: number; y: number }): { after: number; draw: () => void } {
    const image = this.villager(knight, state, frame, mounted), size = SIZES[mounted ? 'mounted' : 'foot'];
    const g = gridToScreen(p.gx, p.gy), x = Math.round(g.x), y = Math.round(g.y);
    const me: Drawn = { gx: p.gx, gy: p.gy, w: 0, h: 0, left: x - size.x / 2, top: y - size.y / 2, right: x + size.x / 2, bottom: y + 4 };
    let after = -1;
    this.stills.forEach((s, i) => { if (s.right > me.left && s.left < me.right && s.bottom > me.top && s.top < me.bottom && behind(s, me)) after = i; });
    return { after: Math.max(0, after), draw: () => {
      const ctx = this.canvas.getContext('2d')!;
      ctx.save(); ctx.translate(x - o.x, y - o.y); if (!p.right) ctx.scale(-1, 1);
      ctx.fillStyle = 'rgba(30, 40, 24, 0.3)'; const half = mounted ? 16 : 7; ctx.fillRect(-half, -1, half * 2, 3);
      ctx.drawImage(image, -Math.floor(size.x / 2), -Math.floor(size.y / 2)); ctx.restore();
    } };
  }

  private drawMoving(ctx: CanvasRenderingContext2D, m: Moving, x: number, y: number, ms: number, i: number): void {
    const set = this.overlays![m.kind];
    const f = m.kind === 'flag' ? Math.floor(ms / 160) + i : m.kind === 'smoke' ? Math.floor(ms / 170) + i : Math.floor(ms / 130);
    const [ax, ay] = m.kind === 'flag' ? [23, 4] : m.kind === 'smoke' ? [8, 32] : [42, 42];
    ctx.drawImage(set[f % set.length], x - ax, y - ay);
  }

  private outlineOf(s: Still): HTMLCanvasElement {
    const key = `${s.placement}`;
    let c = this.outlines.get(key);
    if (!c) {
      const src = s.image; c = document.createElement('canvas'); c.width = src.width + 2; c.height = src.height + 2;
      const g = c.getContext('2d')!;
      for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(src, dx, dy);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffe07a'; g.fillRect(0, 0, c.width, c.height);
      this.outlines.set(key, c);
    }
    return c;
  }

  /** A small arrow over the selected building, so it can be found when its outline is hidden. */
  private drawTag(ctx: CanvasRenderingContext2D, index: number, o: { x: number; y: number }): void {
    const s = this.stills.find((k) => k.placement === index);
    if (!s) return;
    const x = Math.round((s.left + s.right) / 2) - o.x, y = Math.max(2, s.top - o.y - 9);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = '#2a1d2b'; ctx.fillRect(x - 6 + i, y + i, 13 - i * 2, 1); if (i < 5) { ctx.fillStyle = '#ffe07a'; ctx.fillRect(x - 5 + i, y + i, 11 - i * 2, 1); } }
  }
}

