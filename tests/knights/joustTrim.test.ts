import { describe, expect, it } from 'vitest';
import { PixelBuffer } from '../../src/art/pixel';
import { isoKnightFrame } from '../../src/art/knights/iso';
import { sunShadow } from '../../src/knights/joust/isoView';
import { trimFrame } from '../../src/knights/joust/trim';

function check(source: PixelBuffer): number {
  const { pixels, x, y } = trimFrame(source);
  const restored = new PixelBuffer(source.w, source.h);
  restored.blit(pixels, x, y);
  expect(Buffer.from(restored.data).equals(Buffer.from(source.data))).toBe(true);
  return pixels.data.byteLength;
}

describe('Working space and cached poses', () => {
  it('keeps stray glints and the faintest edges on both axes', () => {
    const b = new PixelBuffer(11, 13);
    expect(check(b)).toBe(4);
    b.set(8, 9, 0xffffff, 0.01);
    expect(check(b)).toBe(4);
    b.set(10, 0, 0xff9900);
    b.set(0, 12, 0xff8800);
    expect(check(b)).toBe(b.data.byteLength);
  });

  it('restores both headings to their exact original positions for an entire charge', () => {
    let working = 0, cached = 0;
    for (const heading of ['toward', 'away'] as const) for (let frame = 0; frame < 10; frame++) {
      const body = isoKnightFrame({ knight: 'torra', house: 'emerald', heading, state: 'lanceCharge', frame });
      const shade = sunShadow(body);
      working += body.data.byteLength + shade.data.byteLength;
      cached += check(body) + check(shade);
    }
    expect(cached).toBeLessThan(working / 2);
  });
});
