import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { PixelBuffer } from '../../src/art/pixel';
import { Brush } from '../../src/art/knights/brush';
import atlas from '../../src/art/knights/fieldHeads.json';
import { drawHead } from '../../src/art/knights/heads';
import { livery } from '../../src/art/knights/palette';
import { KNIGHTS, KNIGHT_IDS } from '../../src/art/knights/roster';
import { figureFrame } from '../../src/art/knights/sprite';

const still = { blink: false, shout: false, sway: 0 };

describe('portrait registration', () => {
  it('puts the corresponding portrait on every foot and mounted figure', () => {
    const spy = vi.spyOn(Brush.prototype, 'picture');
    try {
      for (const id of KNIGHT_IDS) for (const reaction of [undefined, 'victory', 'defeat'] as const) {
        const state = reaction ?? 'ready', tile = atlas[id][state];
        const png = readFileSync(new URL(`../../src/art/knights/assets/expressions/${state}-${id}.png`, import.meta.url));
        expect(createHash('sha256').update(png).digest('hex'), 'Run tools/fieldHeads.mjs after changing portraits').toBe(tile.sha256);
        const knight = KNIGHTS[id], look = reaction ? { ...knight.look, reaction } : knight.look;
        const indices = Buffer.from(tile.pixels, 'base64');
        expect(indices.length).toBe(72 * 72);
        for (const mode of ['foot', 'mounted'] as const) {
          spy.mockClear();
          figureFrame({ ...knight, look }, { mode, state: 'idle', frame: 0, house: knight.house });
          expect(spy).toHaveBeenCalledOnce();
          const [{ data }] = spy.mock.calls[0];
          let opaque = 0;
          for (let i = 0; i < indices.length; i++) {
            const k = 4 * i;
            if (data[k + 3] === 0 && !indices[i]) continue;
            const colour = (data[k] << 16) | (data[k + 1] << 8) | data[k + 2];
            if (!indices[i] || data[k + 3] !== 255 || colour !== tile.palette[indices[i]]) throw Error(id + ' ' + state + ' incorrect pixel ' + i);
            opaque++;
          }
          expect(opaque).toBeGreaterThan(1200);
          expect(opaque).toBeLessThan(3600);
        }
      }
    } finally { spy.mockRestore(); }
  });

  it('keeps the painted result when a pose would blink or shout', () => {
    for (const id of ['pip', 'cael', 'osric', 'aldous', 'bram'] as const) {
      const { look, house } = KNIGHTS[id];
      const paint = (blink: boolean, shout: boolean, victory = false) => {
        const b = new Brush(64, 64, 32, 32);
        drawHead(b, look.head, livery(house), { ...still, blink, shout, ...(victory ? { reaction: 'victory' } : {}) });
        return b.out.data.join();
      };
      expect(new Set([paint(false, false), paint(true, false), paint(false, true)]).size).toBe(3);
      expect(paint(true, true, true)).toBe(paint(false, false, true));
    }
  });

  it('rotates around the neck, leaving the rest of the body visible through transparent pixels', () => {
    const b = new Brush(6, 6, 3, 3), image = new PixelBuffer(2, 2);
    b.out.set(3, 2, 0x00ff00);
    image.set(0, 0, 0xff0000); image.set(1, 0, 0x0000ff);
    b.at(0, 0, 90, () => b.picture(image, 0, 1, 1));
    const expected = new PixelBuffer(6, 6);
    expected.set(3, 2, 0x00ff00); expected.set(3, 3, 0xff0000); expected.set(3, 4, 0x0000ff);
    expect(b.out.data).toEqual(expected.data);
  });
});
