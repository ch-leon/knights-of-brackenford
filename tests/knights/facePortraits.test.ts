import { describe, expect, it } from 'vitest';
import { CLOSED, EXPRESSIONS, HEADGEAR, TEMPERS, type Face } from '../../src/art/knights/people/face';
import { faceShape } from '../../src/art/knights/people/faceShape';
import { portraitArt } from '../../src/art/knights/people/portrait';
import { makeRecruit } from '../../src/knights/people';

const recruit = makeRecruit(3, { order: 'Squire' });
const bare: Face = { ...recruit.look.face, headgear: 'none', beard: 'none', hair: 'crop', mark: 'none' };

function portraits(face: Face): Uint8ClampedArray[] {
  const look = { ...recruit.look, face };
  return [look, { ...look, reaction: 'victory' as const }, { ...look, reaction: 'defeat' as const }]
    .map((pose) => portraitArt(pose, recruit.house, recruit.traits).data);
}

const rows = (image: Uint8ClampedArray, from: number, to: number): string =>
  image.subarray(72 * 4 * from, 72 * 4 * to).join();

describe('generated portraits', () => {
  it('uses all four shapes without changing bones as a knight ages, changes hats or takes offence', () => {
    const shapes = new Set();
    for (let seed = 0; seed < 50; seed++) {
      const { face } = makeRecruit(seed).look;
      shapes.add(faceShape(face));
      expect(faceShape({ ...face, hairColour: 'grey', lined: true, headgear: 'pot', temper: 'furious' })).toBe(faceShape(face));
    }
    expect(shapes).toEqual(new Set(['angular', 'long', 'round', 'square']));
  });

  it('gives each personality its own ready, victory and defeat faces, through both eyes and mouth', () => {
    const eyes = new Set<string>();
    for (const expression of EXPRESSIONS) {
      const faces = portraits({ ...bare, expression });
      for (const image of faces) eyes.add(rows(image, 24, 37));
      expect(new Set(faces.map((p) => rows(p, 42, 50))).size, expression).toBe(3);
    }
    expect(eyes.size).toBe(EXPRESSIONS.length * 3);
  });

  it('keeps the result readable under every hat and restricts a closed helm to its visor', () => {
    for (const headgear of HEADGEAR) {
      const all = portraits({ ...bare, headgear });
      const closed = CLOSED.has(headgear);
      expect(new Set(all.map((p) => rows(p, 26, 38))).size, headgear).toBe(3);
      expect(new Set(all.map((p) => rows(p, 0, closed ? 26 : 22))).size, headgear).toBe(1);
      expect(new Set(all.map((p) => rows(p, closed ? 31 : 52, 72))).size, headgear).toBe(1);
    }
  });

  it('preserves rivalry and trait decorations across outcomes even if the rival has an eye patch', () => {
    for (const temper of TEMPERS) {
      const all = portraits({ ...bare, temper, mark: 'patch', beard: 'full' });
      expect(new Set(all.map((p) => rows(p, 42, 51))).size, temper).toBe(3);
      expect(new Set(all.map((p) => rows(p, 0, 22))).size).toBe(1);
      expect(new Set(all.map((p) => rows(p, 53, 72))).size).toBe(1);
    }
  });
});
