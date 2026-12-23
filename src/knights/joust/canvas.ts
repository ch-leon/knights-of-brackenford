// src/knights/joust/canvas.ts — pictures ready to stamp, painted once and kept while they are wanted.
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
  clear(): void { this.kept.clear(); }
}

/** Load a picture, or null if it can't be: a missing backdrop must not stop the show. */
export function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((done) => {
    const img = new Image();
    img.onload = () => done(img); img.onerror = () => done(null);
    img.src = url;
  });
}
