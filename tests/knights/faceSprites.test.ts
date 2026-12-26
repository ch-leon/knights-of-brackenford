// Read the painted pixels so gear hiding an expression cannot pass just because a key changed.
import { describe, expect, it } from 'vitest';
import { Brush } from '../../src/art/knights/brush';
import { faceGrid } from '../../src/art/knights/facePixels';
import { drawHat, drawHead, type Mood } from '../../src/art/knights/heads';
import { livery } from '../../src/art/knights/palette';
import { BEARDS, EXPRESSIONS, HEADGEAR, TEMPERS, type Face } from '../../src/art/knights/people/face';
import { drawFace } from '../../src/art/knights/people/head';
import { KNIGHTS } from '../../src/art/knights/roster';

const still: Mood = { blink: false, shout: false, sway: 0 };
const moods: Mood[] = [still, { ...still, reaction: 'victory' }, { ...still, reaction: 'defeat' }];
const recruit: Face = { skin: 'brown', hair: 'crop', hairColour: 'ginger', beard: 'none', iris: 'blue', mark: 'none', headgear: 'none', expression: 'bright' };
const colours = livery('emerald');

function pixels(draw: (b: Brush) => void): string {
  const b = new Brush(64, 64, 32, 32);
  draw(b);
  return Buffer.from(b.out.data).toString('base64');
}

function hired(face: Face, mood: Mood): string {
  return pixels(b => drawFace(b, face, 'steel', colours, mood));
}

describe('expressions at field size', () => {
  for (const { name, look: { head } } of Object.values(KNIGHTS)) {
    it(name + ' reacts to both outcomes without changing a loose hat', () => {
      const heads = moods.map(m => pixels(b => drawHead(b, head, colours, m)));
      const loose = moods.map(m => pixels(b => drawHat(b, head, colours, m)));
      expect(new Set(heads).size).toBe(3);
      expect(new Set(loose).size).toBe(1);
    });
  }

  it('keeps the five personalities distinct in each result, even with a beard', () => {
    for (const beard of BEARDS) for (const mood of moods) {
      const faces = EXPRESSIONS.map(expression => hired({ ...recruit, beard, expression }, mood));
      expect(new Set(faces).size, beard + ' ' + mood.reaction).toBe(EXPRESSIONS.length);
    }
  });

  it('reacts with every hat, even for rivals, and keeps the rivalry visible', () => {
    for (const headgear of HEADGEAR) {
      const plain = moods.map(m => hired({ ...recruit, headgear }, m));
      expect(new Set(plain).size, headgear).toBe(3);
      for (const temper of TEMPERS) {
        const rival = moods.map(m => hired({ ...recruit, headgear, temper }, m));
        expect(new Set(rival).size, headgear + ' ' + temper).toBe(3);
        expect(rival.every((art, i) => art !== plain[i])).toBe(true);
      }
    }
  });

  it('turns the pixels of a face sideways with a fallen knight', () => {
    const ink = { k: 0x241522, w: 0xffffff };
    const fallen = pixels(b => b.at(0, 0, -90, () => {
      faceGrid(b, ['kkw', 'kww'], ink, 0, 0);
      b.stamp(null);
    }));
    expect(fallen).toBe(pixels(b => {
      b.grid(['ww', 'kw', 'kk'], ink, 0, 0);
      b.stamp(null);
    }));
  });

  it('can still blink or shout, and a result takes precedence over the cheer animation', () => {
    for (const expression of EXPRESSIONS) {
      const face = { ...recruit, expression };
      expect(hired(face, { ...still, blink: true })).not.toBe(hired(face, still));
      expect(hired(face, { ...still, shout: true })).not.toBe(hired(face, still));
      for (const mood of moods.slice(1)) expect(hired(face, { ...mood, shout: true })).toBe(hired(face, mood));
    }
  });
});
