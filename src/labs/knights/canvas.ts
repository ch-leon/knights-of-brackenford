// src/labs/knights/canvas.ts — pixels to the screen without blurring them.
import { knightFrame, spriteKey, type SpriteSpec } from '../../art/knights';
import { PixelBuffer } from '../../art/pixel';
import { FrameCache as Frames } from '../../knights/joust/canvas';

export { loadImage, toCanvas } from '../../knights/joust/canvas';

export class FrameCache extends Frames {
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

/** A picture without the empty space round it, and how far in it starts. A map draws hundreds of these every frame, and empty pixels cost as much as painted ones. */
export function trimmed(buf: PixelBuffer): { buf: PixelBuffer; x: number; y: number } {
  let x0 = buf.w, y0 = buf.h, x1 = 0, y1 = 0;
  for (let y = 0; y < buf.h; y++) for (let x = 0; x < buf.w; x++) if (buf.data[(y * buf.w + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  if (x1 <= x0) return { buf, x: 0, y: 0 };
  const out = new PixelBuffer(x1 - x0, y1 - y0);
  for (let y = y0; y < y1; y++) out.data.set(buf.data.subarray((y * buf.w + x0) * 4, (y * buf.w + x1) * 4), (y - y0) * out.w * 4);
  return { buf: out, x: x0, y: y0 };
}
