// Front and isometric riders wear the transparent head painted for their portrait.
// The body supplies the turn, tilt and bounce. Blink and shout affect the paint itself.
import type { PixelBuffer } from '../../pixel';
import type { Brush } from '../brush';
import type { Mood } from '../heads';
import type { Livery } from '../palette';
import type { Metal } from '../roster';
import type { Face, Headgear } from './face';
import { headArt } from './portrait';

/** Headgear that a hard fall knocks off. A hood, a coif and a wrap are tied on. */
export const COMES_OFF: ReadonlySet<Headgear> = new Set<Headgear>(['cap', 'kettle', 'nasal', 'sallet', 'crested', 'horned', 'antlers', 'winglet', 'circlet', 'chaplet', 'pot', 'greathelm', 'bascinet']);

// Up to 5 MiB of RGBA. Cache by what is painted, including borrowed hats and dyed
// cloth. Movement and facing need no extra entries.
const heads = new Map<string, PixelBuffer>();
const LIMIT = 240;

function draw(b: Brush, face: Face, metal: Metal, c: Livery, m: Mood, loose: boolean): void {
  const key = JSON.stringify([face, metal, c.cloth, c.trim, loose, m.blink, m.shout && !m.reaction, m.reaction]);
  let pixels = heads.get(key);
  if (!pixels) {
    pixels = headArt(face, metal, c, m, loose);
    if (heads.size >= LIMIT) heads.delete(heads.keys().next().value!);
    heads.set(key, pixels);
  }
  b.picture(pixels, 36, 32, 0.65);
}

export function drawFace(b: Brush, face: Face, metal: Metal, c: Livery, m: Mood): void {
  draw(b, face, metal, c, m, false);
}

export function drawHeadgear(b: Brush, face: Face, metal: Metal, c: Livery, m: Mood): void {
  draw(b, face, metal, c, m, true);
}
