// The transparent field layer should be the portrait itself, not just a similar silhouette.
import { describe, expect, it, vi } from 'vitest';
import { Brush } from '../../src/art/knights/brush';
import { livery } from '../../src/art/knights/palette';
import { HEADGEAR } from '../../src/art/knights/people/face';
import { COMES_OFF, drawFace, drawHeadgear } from '../../src/art/knights/people/head';
import { headArt, portraitArt } from '../../src/art/knights/people/portrait';
import { makeRecruit } from '../../src/knights/people';

const { look, house } = makeRecruit(174);
const colour = livery(house);
const still = { blink: false, shout: false, sway: 0 };
const face = { ...look.face, headgear: 'cap', expression: 'bright', beard: 'none', hair: 'crop' } as const;

describe('the portrait in a field pose', () => {
  it('keeps the same opaque pixels above the shoulders except for the direction of the eyes', () => {
    for (const reaction of ['victory', 'defeat'] as const) {
      const portrait = portraitArt({ ...look, face, reaction }, house);
      const head = headArt(face, look.metal, colour, { ...still, reaction }, false);
      let compared = 0, mismatch = 0;
      for (let i = 0; i < head.w * head.h; i++) {
        const y = Math.floor(i / head.w);
        if (y >= 28 && y <= 38 || y >= 51 || head.data[4 * i + 3] !== 255) continue;
        compared++;
        for (let j = 0; j < 3; j++) if (head.data[4 * i + j] !== portrait.data[4 * i + j]) mismatch++;
      }
      expect(compared).toBeGreaterThan(800);
      expect(mismatch).toBe(0);
      expect(head.data.slice(55 * head.w * 4).some(Boolean)).toBe(false);
      expect(head.data[3]).toBe(0);
    }
  });

  it('uses the same painted layer across poses and repaints when its wearer changes', () => {
    const b = new Brush(72, 72, 36, 36), picture = vi.spyOn(b, 'picture');
    drawFace(b, face, look.metal, colour, still);
    b.at(0, 0, 36, () => drawFace(b, { ...face }, look.metal, colour, { ...still, sway: 1 }));
    drawFace(b, { ...face, mark: 'scar' }, look.metal, colour, still);
    drawFace(b, face, look.metal, colour, { ...still, blink: true });
    drawFace(b, face, look.metal, colour, { ...still, reaction: 'defeat' });
    drawFace(b, face, look.metal, colour, { ...still, reaction: 'defeat', shout: true });
    const layers = picture.mock.calls.map(([layer]) => layer);
    expect(layers[1]).toBe(layers[0]);
    expect(layers[5]).toBe(layers[4]);
    expect(new Set(layers).size).toBe(4);
  });

  it('keeps all thirteen removable hats and never puts a face inside a loose one', () => {
    expect(HEADGEAR.filter((h) => !COMES_OFF.has(h))).toEqual(['none', 'hood', 'coif', 'wrap']);
    for (const headgear of COMES_OFF) {
      const a = new Brush(72, 72, 36, 36), b = new Brush(72, 72, 36, 36);
      drawHeadgear(a, { ...face, headgear }, 'silver', colour, still);
      drawHeadgear(b, { ...face, headgear, mark: 'patch', temper: 'furious' }, 'silver', colour, { ...still, reaction: 'victory' });
      expect(a.out.data.some(Boolean), headgear).toBe(true);
      expect(a.out.data.join(), headgear).toBe(b.out.data.join());
    }
  });
});
