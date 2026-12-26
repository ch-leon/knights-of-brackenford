// src/art/knights/helmet.ts — a helmet knocked off its owner, and the owner without it.
//
// Drawn on its own so the joust can send it rolling. The caller moves it; this only turns it.
import { PixelBuffer } from '../pixel';
import { Brush } from './brush';
import { drawHat, losesHat, type Mood } from './heads';
import { livery, type HouseId } from './palette';
import { COMES_OFF, drawHeadgear } from './people/head';
import { UNDER } from './people/under';
import { figureOf, type Figure, type Look, type Someone } from './roster';

/** (x, y) is the middle of the head it came off, which it turns about. */
export const HELMET_SIZE = { w: 76, h: 76, x: 38, y: 38 } as const;
export const HELMET_STEPS = 16;
const EMPTY: Mood = { blink: false, shout: false, sway: 0 };

const comesOff = ({ face, head, keepsHat }: Look): boolean => !keepsHat && (face ? COMES_OFF.has(face.headgear) : losesHat(head));

const bare = new WeakMap<Figure, Figure>();
/** The same person with nothing on their head. The very same figure back if theirs doesn't come off. */
export function bareheaded(who: Someone): Figure {
  const figure = figureOf(who), { look } = figure;
  if (!comesOff(look)) return figure;
  let without = bare.get(figure);
  if (!without) { without = { ...figure, look: { ...look, face: look.face ? { ...look.face, headgear: 'none' } : UNDER[look.head] } }; bare.set(figure, without); }
  return without;
}

/** Which of the pictures shows a helmet this many degrees round. */
export const helmetTurn = (degrees: number): number => (((Math.round((degrees * HELMET_STEPS) / 360) % HELMET_STEPS) + HELMET_STEPS) % HELMET_STEPS);

/** Their helmet, tipping over backwards. `mirror` for someone facing left. Blank if theirs doesn't come off. */
export function helmetFrame(who: Someone, house: HouseId, step: number, mirror = false): PixelBuffer {
  const { look } = figureOf(who), { w, h, x, y } = HELMET_SIZE, b = new Brush(w, h, x, y), c = livery(house);
  if (!comesOff(look)) return b.out;
  b.at(0, 0, (-360 * step) / HELMET_STEPS, () => {
    if (!look.face) drawHat(b, look.head, c, EMPTY);
    else drawHeadgear(b, look.face, look.metal, c, EMPTY);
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
