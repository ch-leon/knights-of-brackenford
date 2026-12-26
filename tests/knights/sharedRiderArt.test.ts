// A change of livery follows the knight off the lists. Changing tack alone cannot change a face.
import { describe, expect, it } from 'vitest';
import { KNIGHTS, knightFrame, portraitArt, spriteKey } from '../../src/art/knights';
import { dressed } from '../../src/knights/armoury/dress';
import { reduce } from '../../src/labs/art/chibi/scale';
import { personOf } from '../../src/labs/knights/folk';
import { kitsFrom } from '../../src/labs/knights/joust/state';

const hired = personOf('r1z-solid-Archer')!;
const kits = kitsFrom('heavy.plate2.tower2.long2.high~steady.plate.tower.oak2.high')!;
const outfits = [kits.left, kits.right];
const houses = ['emerald', 'lastlight-ruby'] as const;
const pixels = (art: { data: Uint8ClampedArray }) => Buffer.from(art.data).toString('base64');

describe('the same rider in different houses and kit', () => {
  for (const who of [KNIGHTS.torra, KNIGHTS.iri, hired]) {
    it('redraws the mounted side view and half-size village walker for ' + who.id, () => {
      for (let frame = 0; frame < 8; frame++) {
        const looks = outfits.flatMap(kit => houses.map(house => {
          const knight = dressed(who, kit);
          const side = { knight, house, mode: 'mounted', state: 'lanceCharge', frame: frame + 2 } as const;
          const walk = knightFrame({ knight, house, mode: 'foot', state: 'walk', frame });
          return { key: spriteKey(side), ride: pixels(knightFrame(side)), village: pixels(reduce(walk, 2)) };
        }));
        expect(new Set(looks.map(x => x.key)).size).toBe(4);
        expect(new Set(looks.map(x => x.ride)).size).toBe(4);
        expect(new Set(looks.map(x => x.village)).size).toBe(4);
      }
    });
  }

  it('changes the hired portrait with the house and keeps it when only the riding kit changes', () => {
    const portraits = outfits.map(kit => {
      const { look } = dressed(hired, kit);
      expect(look.face).toEqual(hired.look.face);
      return houses.map(house => pixels(portraitArt({ ...look, face: look.face! }, house)));
    });
    expect(portraits[0][0]).not.toBe(portraits[0][1]);
    expect(portraits[0]).toEqual(portraits[1]);
  });
});
