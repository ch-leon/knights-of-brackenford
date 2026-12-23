// src/labs/knights/canvas.ts — pixels to the screen without blurring them.
import { knightFrame, spriteKey, type SpriteSpec } from '../../art/knights';
import type { PixelBuffer } from '../../art/pixel';

export function toCanvas(buf: PixelBuffer): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = buf.w; c.height = buf.h;
  const ctx = c.getContext('2d')!, px = ctx.createImageData(buf.w, buf.h);
  px.data.set(buf.data); ctx.putImageData(px, 0, 0);
  return c;
}

/** Finished frames, least recently used dropped first. All 8 knights × 12 houses would be about 300 MB. */
export class FrameCache {
  private readonly kept = new Map<string, HTMLCanvasElement>();
  constructor(private readonly limit = 220) {}

  get(key: string, paint: () => PixelBuffer): HTMLCanvasElement {
    let c = this.kept.get(key);
    if (c) this.kept.delete(key); else c = toCanvas(paint());
    this.kept.set(key, c);
    if (this.kept.size > this.limit) this.kept.delete(this.kept.keys().next().value!);
    return c;
  }
  knight(s: SpriteSpec): HTMLCanvasElement { return this.get(spriteKey(s), () => knightFrame(s)); }
}

export interface Fit { zoom: number; w: number; h: number; cssW: number; cssH: number }

/**
 * Size a canvas so every art pixel is a whole number of device pixels. `need` is how much art has
 * to fit; the canvas is as many art pixels as fill the box at that zoom.
 */
export function fitPixels(boxW: number, boxH: number, dpr: number, need: { w: number; h: number }): Fit {
  const zoom = Math.max(1, Math.floor(Math.min((boxW * dpr) / need.w, (boxH * dpr) / need.h)));
  const w = Math.max(1, Math.floor((boxW * dpr) / zoom)), h = Math.max(1, Math.floor((boxH * dpr) / zoom));
  return { zoom, w, h, cssW: (w * zoom) / dpr, cssH: (h * zoom) / dpr };
}

export function applyFit(canvas: HTMLCanvasElement, f: Fit): void {
  if (canvas.width !== f.w) canvas.width = f.w;
  if (canvas.height !== f.h) canvas.height = f.h;
  canvas.style.width = `${f.cssW}px`; canvas.style.height = `${f.cssH}px`;
}

/** Load a picture, or null if it can't be: a missing backdrop must not stop the gallery. */
export function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((done) => {
    const img = new Image();
    img.onload = () => done(img); img.onerror = () => done(null);
    img.src = url;
  });
}
