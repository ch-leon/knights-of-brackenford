// src/labs/knights/canvas.ts — pixels to the screen without blurring them.
import { knightFrame, spriteKey, type SpriteSpec } from '../../art/knights';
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
