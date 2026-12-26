// The lance needs a generous working area. Only keep the painted rectangle in the pose cache.
import { PixelBuffer } from '../../art/pixel';

export function trimFrame(source: PixelBuffer): { pixels: PixelBuffer; x: number; y: number } {
  const { data, w, h } = source;
  let left = w, right = -1, top = h, bottom = -1;
  for (let y = 0; y < h; y++) {
    const row = 4 * y * w + 3;
    let first = 0, last = w - 1;
    while (first < w && !data[row + 4 * first]) first++;
    if (first === w) continue;
    while (last > first && !data[row + 4 * last]) last--;
    left = Math.min(left, first); right = Math.max(right, last);
    top = Math.min(top, y); bottom = y;
  }
  if (right < 0) return { pixels: new PixelBuffer(1, 1), x: 0, y: 0 };
  const pixels = new PixelBuffer(right - left + 1, bottom - top + 1);
  for (let row = 0; row < pixels.h; row++) {
    const from = 4 * ((row + top) * w + left);
    pixels.data.set(data.subarray(from, from + 4 * pixels.w), 4 * row * pixels.w);
  }
  return { pixels, x: left, y: top };
}
