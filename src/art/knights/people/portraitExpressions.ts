// A knight's usual expression decides how they take a win or loss. Rivalry still shows
// in their complexion, black eye, rosette etc. even in the instant of the result.
import { mix } from '../../pixel';
import { CREAM, IRON, type Ramp } from '../palette';
import { PORTRAIT_SIZE, type Easel } from './easel';
import { IRIS_TONES, type Expression, type Temper } from './face';
import type { Sitter } from './portrait';
import { BRUISE } from './temper';

const X = PORTRAIT_SIZE / 2, Y = 33;
const INK = 0x230f19, WHITE = 0xfff6e6;
const WIN = { bright: 'laugh', stern: 'grin', fierce: 'roar', sleepy: 'content', wry: 'wink' } as const;
const LOSS = { bright: 'tearful', stern: 'glum', fierce: 'snarl', sleepy: 'dismayed', wry: 'grimace' } as const;
type Mood = Expression | Temper | (typeof WIN)[Expression] | (typeof LOSS)[Expression];

function mood({ face, reaction }: Sitter): Mood {
  if (reaction === 'victory') return WIN[face.expression];
  if (reaction === 'defeat') return LOSS[face.expression];
  return face.temper ?? face.expression;
}

// Aperture, tilt and arch of the lid, then the inner and outer brow heights above the eye.
// A positive tilt pinches the inner corners. The brightest eyes get the tallest arches.
type Gaze = readonly [open: number, tilt: number, arch: number, inner: number, outer: number];
const EYES: Record<Mood, Gaze> = {
  bright:   [4.1, -0.3, 3.4, 8.2, 5.3],  stern: [2.6, 0.6, 0.3, 4.6, 5.9],
  fierce:   [2.9, 1.9, 0.3, 2.6, 7.7],  sleepy: [1.8, -0.2, 0, 5, 4.8],
  wry:      [2.6, 1.4, 0.3, 3.8, 6.5],  bruised: [3, -0.8, 1.6, 6.6, 4.5],
  smug:     [2.3,  1, 0, 3.4, 5],    nervous: [4.6, -0.8, 3.4, 8, 4.4],
  furious:  [3.1,  2.3, 0, 1.6, 7.6],
  laugh:    [0, 0, 0, 5, 5],         grin: [2.6, 0.4, 1.6, 5.6, 5.2],
  roar:     [3.6, 1.2, 1, 4.7, 7.3],   content: [0, 0, 0, 5.5, 3.8],
  wink:     [3.1, 1.3, 0.4, 3.8, 6],
  tearful:  [4.4, -0.7, 3.2, 8.5, 4.5],    glum: [2.5, -1.7, 0.6, 6.6, 2.6],
  snarl:    [3, 2.3, 0, 1.8, 7.6],   dismayed: [3.5, -1.4, 1.6, 7.4, 3],
  grimace:  [3.3, 1.9, 0.3, 2.6, 7],
};

export function eyes(s: Sitter): void {
  const { e, face, skin, hair } = s, kind = mood(s);
  const [open, tilt, arch, inner, outer] = EYES[kind];
  const brow = mix(hair[0], INK, 0.42);
  for (const side of [-1, 1]) {
    if (side > 0 && face.mark === 'patch') continue;
    const x = X + side * 7.4;
    const swollen = side < 0 && face.temper === 'bruised';
    const closed = s.field?.blink || !open || (kind === 'wink' && side > 0);
    e.dot(skin[0], x, Y - 1.4, 5.8, 4.7); e.glaze(0.13);
    if (swollen) {
      e.dot(0x8a7a2e, x, Y + 1, 6.5, 5.6); e.glaze(0.4);
      e.dot(BRUISE, x, Y, 5.7, 4.6); e.glaze(0.8);
      e.dot(0x432052, x + 0.6, Y - 0.8, 4, 2.4); e.glaze(0.5);
    }
    if (closed || swollen) {
      const bend = swollen ? 1.4 : s.field?.blink ? 0.5 : -2.3;
      e.stroke(INK, 2.3, x - 4.3, Y + 1, x - 1.4, Y + bend, x + 1.4, Y + bend, x + 4.3, Y + 1);
      e.stamp(null);
    } else {
      // The pupil sits just under a heavy lid. Leave a crescent of white on the outside.
      const inside = x - side * 4.8, outside = x + side * 4.9;
      const top = Y - open, a = top + arch + tilt, b = top + arch - tilt;
      const lid = [inside, a, x - side * 1.8, top + tilt * 0.4, x + side * 1.6, top - tilt * 0.4, outside, b];
      e.shape(CREAM, 3.9, [...lid, x + side * 3.5, Y + open * 0.69, x, Y + open, x - side * 3.4, Y + open * 0.75], false);
      e.stamp(skin[0], 0.8);
      const glance = s.field ? 1.5 : kind === 'wry' || kind === 'smug' || kind === 'grimace' ? 1.3
        : kind === 'bright' ? 0.75 : 0;
      const px = x - side * 0.7 + glance, py = Y - (kind === 'dismayed' ? 1.9 : 0.2);
      const r = kind === 'nervous' ? 1.6 : open > 4 ? 2.9 : 2.3, h = Math.min(open - 0.1, r + 0.8);
      e.dot(INK, px, py, r, h);
      e.dot(IRIS_TONES[face.iris], px, py + h * 0.24, r * 0.82, h * 0.65);
      e.dot(INK, px, py - 0.3, r * 0.64, h * 0.74);
      e.stroke(INK, 1.6, ...lid);
      e.dot(WHITE, px - r * 0.36, py - h * 0.28, r * 0.33); e.stamp(null);
      if (kind === 'tearful') {
        e.dot(0x99d7ed, outside - side * 1.3, Y + 4, 1.6, 2.1); e.stamp(0x743a38, 0.45);
        e.dot(WHITE, outside - side * 1.7, Y + 3.4, 0.8); e.stamp(null);
      }
      if (face.lined || kind === 'sleepy' || kind === 'dismayed') {
        e.stroke(skin[0], 1.1, x - side * 3.4, Y + open, x, Y + open + 1.4, x + side * 3.8, Y + open + 0.2);
        e.glaze(0.64);
      }
    }
    // The raised eyebrow carries a smirk even at half size. White brows keep an ink rim.
    const up = (kind === 'wry' || kind === 'smug' || kind === 'wink') && side > 0 ? 2.2 : 0;
    const thick = face.lined || kind === 'furious' ? 3.4 : 2.3;
    const high = Math.abs(inner - outer) > 3 ? (inner + outer * 3) / 4 + 0.5 : Math.max(inner, outer) + 1;
    const points = [x - side * 4.6, Y - inner - up, x + side * 1.6, Y - high - up, x + side * 4.8, Y - outer - up + 0.6];
    e.stroke(brow, thick, ...points); e.stamp(null);
    if (face.lined || face.hairColour === 'grey' || face.hairColour === 'white') {
      e.stroke(hair[2], thick - 1.2, ...points); e.stamp(null);
    }
  }
}

const CAVITY: Ramp = [INK, 0x361322, 0x5e1f30, 0xae4441, 0xf68069];
export function mouth(s: Sitter): void {
  const { e, skin, face } = s, kind = s.field?.shout && !s.reaction ? 'roar' : mood(s);
  const y = face.beard === 'none' || face.beard === 'stubble' ? 44 : 45.6;
  // Local coordinates keep teeth, tongue and lip moving together under a moustache.
  const pts = (...v: number[]): number[] => v.map((n, i) => n + (i % 2 ? y : X));
  const smile = (rise: number, width: number): void => {
    e.stroke(INK, 1.8, ...pts(-width, -rise, -2.6, 0, 1.6, 0.2, width, -rise)); e.stamp(null);
  };
  // Leave a little of the upper lip visible against the darkest beards.
  if (face.beard === 'long' || face.beard === 'forked' || face.beard === 'full') {
    e.dot(skin[2], X, y + 1, 6.2, 2.5); e.stamp(null);
  }
  switch (kind) {
    case 'laugh':
    case 'roar': {
      const high = kind === 'roar' ? -2.6 : 0;
      e.shape(CAVITY, 1.2, pts(-7, -2, 0, high, 7, -2, 4, 4, 0, 5.4, -4, 4)); e.stamp(INK, 1.1);
      e.shape(CREAM, 3.8, pts(-6, -1.8, 0, high, 6, -1.8, 4.5, 0.8, 0, high + 2, -4.5, 0.8), false); e.stamp(null);
      e.dot(CAVITY[4], X, y + 3.6, 3.4, 1.3); e.stamp(null); break;
    }
    case 'bright':
    case 'grin':
      e.shape(CREAM, 3.9, pts(-6.9, -2, 0, -0.9, 6.8, -2.6, 3.5, 2, -1.8, 2.6, -5.2, 1.1)); e.stamp(INK, 1.4);
      e.stroke(CREAM[1], 0.9, ...pts(1, 2.3, 1, 1)); e.stamp(null); break;
    case 'wink':
    case 'smug':
      e.shape(CREAM, 3.8, pts(-5.6, -0.4, 1, 0, 7.4, -3.8, 5, 1.3, 1, 2.7)); e.stamp(INK, 1.2); break;
    case 'wry':
      e.stroke(INK, 1.8, ...pts(-5.6, 0.4, 0, 1, 4, -0.2, 6.6, -2.8)); e.stamp(null); break;
    case 'content': smile(1.8, 5.5); break;
    case 'nervous':
      e.stroke(INK, 1.7, ...pts(-5, 1.2, -3, -0.4, -1, 1.2, 1, -0.4, 3, 1.2, 5, -0.4)); e.stamp(null); break;
    case 'bruised':
      e.stroke(INK, 1.7, ...pts(-4.6, 1.6, -1.4, 0, 2, 0.8, 4.8, 0.4)); e.dot(0xb8323a, X + 4.6, y + 0.8, 1, 1.3); e.stamp(null); break;
    case 'fierce':
    case 'furious':
    case 'snarl':
    case 'grimace': {
      const angry = kind === 'snarl' || kind === 'furious';
      e.shape(CREAM, 3.7, kind === 'grimace' ? pts(-6, 1, -4, -2.6, -1, -2.8, 6, 1, 6, 2.4, -6, 2.4)
        : pts(-6, 1, -4, angry ? -3 : -1.6, 4, -1.6, 6, 1, 6, 2.7, -6, 2.7), false);
      e.stamp(INK, 1.2);
      if (angry) e.stroke(INK, 1.1, ...pts(-5.8, 0.2, 5.8, 1.4));
      for (const x of [-2, 2]) e.stroke(CREAM[1], 0.8, ...pts(x, 1.1, x, 2.6));
      e.stamp(null); break;
    }
    case 'sleepy': e.stroke(INK, 1.7, ...pts(-4, 0, 3.4, 0.3)); e.stamp(null); break;
    case 'tearful':
      e.stroke(INK, 1.9, ...pts(-5, 1.6, -3, -0.7, 0, 0.5, 2.2, -0.7, 5, 2.2)); e.stamp(null); break;
    case 'glum':
    case 'dismayed':
      e.stroke(INK, 2, ...pts(-5.4, 2.8, -2.5, -0.5, 0, -1, 2.5, -0.5, 5.4, 2.8)); e.stamp(null); break;
    case 'stern': smile(-1.9, 5.6); break;
  }
  if (face.beard === 'none' && kind !== 'laugh' && kind !== 'roar') {
    e.stroke(skin[1], 1.1, ...pts(-2, 4, 2, 4)); e.glaze(0.6);
  }
}

/** The visor stays down. A pair of crescents or a drooping stare fits in its slits. */
export function visor(e: Easel, result: 'victory' | 'defeat'): void {
  for (const side of [-1, 1]) {
    const x = X + side * 10.3;
    // Cover the rival's usual slit eyes without obscuring a dent or bandage.
    e.stroke(IRON[0], 2.9, x - side * 4, 28.5, x + side * 4, 28);
    if (result === 'victory') e.stroke(0xffe68a, 1.6, x - side * 3.8, 29.1, x, 27.3, x + side * 3.8, 28.4);
    else {
      e.dot(WHITE, x, 28.4, 3.4, 1.1);
      e.dot(INK, x - side, 29, 1.2);
      e.stroke(INK, 1.2, x - side * 4, 27.5, x + side * 4, 28.6);
    }
    e.stamp(null);
  }
}
