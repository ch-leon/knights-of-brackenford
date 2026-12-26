import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KNIGHT_IDS, KNIGHTS, PORTRAITS, RESULT_PORTRAITS, PORTRAIT_SIZE } from '../../src/art/knights';
import { gestureAt, gesturePose } from '../../src/art/knights/gesture';
import { withReaction } from '../../src/art/knights/reaction';
import { likeness } from '../../src/knights/joust/hud';
import { StubNode, stubDocument } from '../ui/stubDom';

describe('the eight named knights', () => {
  beforeEach(() => {
    stubDocument();
    vi.spyOn(StubNode.prototype, 'getContext').mockReturnValue({
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: () => {},
    } as never);
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('ships three different, correctly sized pictures per knight and uses the right one under trait badges', () => {
    const unique = new Set<string>();
    for (const id of KNIGHT_IDS) {
      const knight = KNIGHTS[id];
      for (const reaction of [undefined, 'victory', 'defeat'] as const) {
        const url = reaction ? RESULT_PORTRAITS[reaction][id] : PORTRAITS[id];
        const art = readFileSync(new URL(`../../src/art/knights/assets/expressions/${reaction ?? 'ready'}-${id}.png`, import.meta.url));
        expect([art.readUInt32BE(16), art.readUInt32BE(20)]).toEqual([PORTRAIT_SIZE, PORTRAIT_SIZE]);
        unique.add(art.toString('base64'));
        const who = withReaction(knight, reaction);
        expect(likeness(who, knight.house).getAttribute('src')).toBe(url);
        const decorated = likeness({ ...who, traits: ['sunny', 'geese'] }, knight.house);
        expect(decorated.tagName).toBe('CANVAS');
        expect(decorated.style.background).toContain(url);
      }
    }
    expect(unique.size).toBe(3 * KNIGHT_IDS.length);
  });

  it('never freezes the defeat blink on the reduced motion frame', () => {
    for (const id of KNIGHT_IDS) {
      const still = gestureAt(0, true);
      expect(gesturePose(id, KNIGHTS[id], 'defeat', still, false).blink).toBe(false);
    }
  });
});
