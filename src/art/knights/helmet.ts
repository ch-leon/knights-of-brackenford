// src/art/knights/helmet.ts — a helmet knocked off its owner, and the owner without it.
//
// Drawn on its own so the joust can send it rolling. The caller moves it; this only turns it.
import { PixelBuffer } from '../pixel';
import { Brush } from './brush';
import { drawHat, losesHat, type Mood } from './heads';
import { livery, type HouseId } from './palette';
import type { Face } from './people/face';
import { COMES_OFF, drawHeadgear } from './people/head';
import { figureOf, type Figure, type Head, type Someone } from './roster';

/** (x, y) is the middle of the head it came off, which it turns about. */
export const HELMET_SIZE = { w: 64, h: 64, x: 32, y: 32 } as const;
const STEPS = 16, EMPTY: Mood = { blink: false, shout: false, sway: 0 };

/** Who is under the hat, for the named knights who wear one. Drafts: only a fall shows them. */
const UNDER: Partial<Record<Head, Face>> = {
  bascinet: { skin: 'fair', hair: 'bob', hairColour: 'chestnut', beard: 'none', expression: 'stern', iris: 'grey', mark: 'none', headgear: 'none' },
  cap: { skin: 'fair', hair: 'shaggy', hairColour: 'brown', beard: 'none', expression: 'bright', iris: 'brown', mark: 'freckles', headgear: 'none' },
  winged: { skin: 'pale', hair: 'long', hairColour: 'white', beard: 'none', expression: 'bright', iris: 'blue', mark: 'none', headgear: 'none' },
  greatHelm: { skin: 'brown', hair: 'braids', hairColour: 'black', beard: 'none', expression: 'stern', iris: 'amber', mark: 'none', headgear: 'none' },
  horned: { skin: 'tan', hair: 'shaggy', hairColour: 'brown', beard: 'full', expression: 'fierce', iris: 'brown', mark: 'none', headgear: 'none' },
  crowned: { skin: 'fair', hair: 'crop', hairColour: 'white', beard: 'long', expression: 'stern', iris: 'blue', mark: 'none', headgear: 'none' },
};

const bare = new WeakMap<Figure, Figure>();
/** The same person with nothing on their head. The very same figure back if theirs doesn't come off. */
export function bareheaded(who: Someone): Figure {
  const figure = figureOf(who), { look } = figure, off = look.face ? COMES_OFF.has(look.face.headgear) : losesHat(look.head);
  if (!off) return figure;
  let without = bare.get(figure);
  if (!without) { without = { ...figure, look: { ...look, face: look.face ? { ...look.face, headgear: 'none' } : UNDER[look.head]! } }; bare.set(figure, without); }
  return without;
}

/** Which of the pictures shows a helmet this many degrees round. */
export const helmetTurn = (degrees: number): number => (((Math.round((degrees * STEPS) / 360) % STEPS) + STEPS) % STEPS);

/** Their helmet, tipping over backwards. `mirror` for someone facing left. Blank if theirs doesn't come off. */
export function helmetFrame(who: Someone, house: HouseId, step: number, mirror = false): PixelBuffer {
  const { look } = figureOf(who), { w, h, x, y } = HELMET_SIZE, b = new Brush(w, h, x, y), c = livery(house);
  b.at(0, 0, (-360 * step) / STEPS, () => {
    if (!look.face) drawHat(b, look.head, c, EMPTY);
    else if (COMES_OFF.has(look.face.headgear)) drawHeadgear(b, look.face, look.metal, c, EMPTY);
  });
  return mirror ? mirrored(b.out) : b.out;
}

function mirrored(src: PixelBuffer): PixelBuffer {
  const out = new PixelBuffer(src.w, src.h);
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    const from = (y * src.w + x) * 4;
    out.data.set(src.data.subarray(from, from + 4), (y * src.w + src.w - 1 - x) * 4);
  }
  return out;
}
