// src/art/knights/people/head.ts — a hired knight's head at sprite size, built from the parts in
// face.ts. Same frame as ../heads.ts: the origin is the middle of the skull, facing right in
// three-quarter view.
import type { Brush, Vec } from '../brush';
import { eyes, faceGrid, mouth, nose } from '../facePixels';
import { faceShape, type FaceShape } from './faceShape';
import { drawHat, drawHead, type Mood } from '../heads';
import { CREAM, FUR, GOLD, IRON, livery, SILVER, type Livery, type Ramp } from '../palette';
import type { Metal } from '../roster';
import { BONE, CLOSED, HAIR_TONES, HAIR_UNDER, HANGS, hatPaint, IRIS_TONES, METAL_TONES, SHAVEN, SKIN_TONES, type Face, type Headgear } from './face';
import { BRUISE, complexion, smallBandage, smallTrimmings } from './temper';

interface Paint { shape: FaceShape; b: Brush; face: Face; skin: Ramp; hair: Ramp; metal: Ramp; c: Livery; m: Mood }


/** Hair that hangs behind the head and neck. */
function backHair({ b, face, hair, m }: Paint): void {
  const s = m.sway;
  if (face.hair === 'long') { b.limb(hair, [-7, 1], [-11, 15 + s * 0.4], 6, 3.4); b.stamp(); b.line(hair[1], -9, 6, -11, 15); b.stamp(null); }
  if (face.hair === 'bob') { b.limb(hair, [-7, 2], [-9, 10 + s * 0.2], 6, 4.6); b.stamp(); }
  if (face.hair === 'braids') {
    for (const [x, y, r] of [[-10, 8, 3.4], [-11.5, 13, 3], [-12.5, 17.5, 2.4]] as const) { b.ball(hair, x - s * 0.2, y, r); b.stamp(); }
    b.limb(GOLD, [-13.5, 20], [-11.5, 20.5], 1.1); b.stamp();
  }
}

function skull({ b, face, skin, hair, shape }: Paint, hidden: boolean): void {
  // Keep the temple and eye line fixed for hats, patches and scars. Only the
  // lower edge and the breadth of the cheeks change.
  const length = shape === 'long' ? 1.5 : 0;
  const width = shape === 'round' ? 0.6 : shape === 'angular' ? -0.6 : 0;
  const jaw = (): void => {
    if (shape === 'square') b.poly(skin, (x, y) => y > 10 || x > 9 ? 1 : x > 5 ? 2 : 3,
      -5, 4, 12, 2, 11, 10, 8, 12, 0, 12, -4, 9);
    if (shape === 'angular') b.poly(skin, (x, y) => y > 11 || x > 10 ? 1 : x > 6 ? 2 : 3,
      -4, 4, 12, 2, 10, 11, 7, 13, 1, 11);
  };
  if (hidden) { b.ball(skin, 3.5, 2, 9.6 + width, 9.8 + length, 0, 0.34); jaw(); b.stamp(skin[0]); return; }
  if (SHAVEN.has(face.hair)) {
    if (face.hair === 'tonsure') { b.ball(hair, -3, 3, 11.8, 9.4); b.stamp(); }
    b.ball(skin, 1.5, 0, 11.7 + width, 12 + length, 0, 0.32); jaw(); b.stamp(face.hair === 'tonsure' ? hair[0] : undefined);
    if (face.hair !== 'tonsure') { b.ball(skin, -7, 3.5, 2.4, 3.2); b.stamp(skin[0]); b.line(skin[4], -2, -8, 3, -9); b.stamp(null); }
    return;
  }
  b.ball(hair, -2, 0.5, 12.2, 11.4); b.ball(skin, -8, 4, 2.4, 3); b.stamp();
  b.ball(skin, 2.8, 2.5, 10.5 + width, 9.8 + length, 0, 0.34); jaw(); b.stamp(hair[0]);
}

/** The hairline and anything that sits on top. */
function topHair({ b, face, skin, hair, m }: Paint): void {
  const strands = (...v: number[]): void => { b.poly(hair, (x) => (x < -1 ? 3 : x < 7 ? 2 : 1), ...v); b.stamp(hair[0]); };
  switch (face.hair) {
    case 'bald': return;
    case 'tonsure':
      b.limb(hair, [-11, -1], [-6, -4], 2.6, 2.2); b.limb(hair, [-10, 3], [-11, 7], 2.6, 1.6); b.stamp(hair[0]);
      b.ball(skin, -7, 4, 2.4, 3.2); b.stamp(skin[0]);
      return;
    case 'crop': 
      strands(-9, 0, -10, -7, -4, -12, 3, -12.5, 7, -14.5, 11, -9, 13, -4, 10, -5.5, 7, -4, 3, -5.5, -3, -3.5, -5, 1);
      b.line(hair[3], 3, -11, 7, -8); b.line(hair[1], -7, -7, -4, -10); b.stamp(null); return;
    case 'shaggy':
      b.poly(hair, (x) => (x < -4 ? 3 : x < 7 ? 2 : 1), -13, -1, -16.5, -5, -12.5, -6, -14, -11.5, -8, -11, -7, -15.5, -1.5, -12.5, 2.5, -16, 5, -12.5, 10.5, -14, 10.5, -9, 14.5, -7.5, 12, -3, 0, -4); b.stamp();
      strands(-10, 1, -11, -6, -5, -12, 4, -12.5, 11, -9.5, 13.5, -2, 9.5, -4, 7, 0, 3.5, -4, 0, 0, -3, -3, -5, 3);
      return;
    case 'bob':
      strands(-10, 4, -12, -4, -6, -12, 4, -12.8, 11, -10, 14, -3, 13.5, 6, 11, 6, 11.5, -2, 6, -3, 0, -2.5, -3, -1, -4, 8, -9, 9);
      return;
    case 'long':
      // Parted, with a lock down the far cheek.
      strands(-10, 5, -12, -4, -6, -12, 3, -13, 10, -10.5, 14, -3, 14, 8, 11.5, 9, 11.5, 0, 8, -5, 3, -8, 0, -3, -4, 1, -5, 8);
      b.line(hair[4], -6, -9, 0, -11); b.stamp(null);
      return;
    case 'braids':
      strands(-9, 3, -11, -5, -5, -12, 4, -12.8, 11, -10, 13.5, -3, 9, -6, 4, -8, -1, -5, -4, 0);
      b.line(hair[1], 4, -12, 3, -8); b.line(hair[3], -8, -6, -2, -10); b.stamp(null);
      return;
    case 'bun':
      b.ball(hair, -7, -12.5, 5, 4.6); b.stamp(); b.line(hair[1], -10, -12, -6, -15, -4, -12); b.stamp(null);
      strands(-9, 2, -11, -5, -5, -12, 4, -12.6, 11, -9.5, 13, -4, 7, -7, 1, -7, -4, -3, -5, 1);
      return;
    case 'curls':
      for (const [x, y, r] of [[-11, 5, 3.6], [-12, -1, 4], [-9, -7, 4.4], [-3, -11, 4.6], [4, -11.5, 4.4], [10, -8, 4], [13, -3, 3]] as const) { b.ball(hair, x, y, r); b.stamp(hair[0]); }
      b.ball(hair, 1, -7, 4); b.ball(hair, 6, -6.5, 3); b.stamp(hair[0]);
      return;
    case 'topknot':
      b.limb(hair, [0, -11], [-7, -16 + m.sway * 0.3], 3.4, 3.8); b.limb(hair, [-7, -16 + m.sway * 0.3], [-14, -9 + m.sway], 3.2, 1.2); b.stamp();
      b.limb(GOLD, [-3, -14.5], [-1.5, -10.5], 1.3); b.stamp();
      b.line(hair[2], -7, -5, -4, -9); b.line(hair[2], -8, -2, -8, -4); b.stamp(null);
  }
}

function features({ b, face, skin, hair, c, m, shape }: Paint): void {
  const { mark, expression, temper } = face;
  if (mark === 'paint') b.poly(c.cloth, 2, -3, 0.5, 12, 0.5, 12, 4, -3, 4);
  if (mark === 'freckles') for (const [x, y] of [[-2, 5], [0, 6], [2, 5], [10, 6], [11, 5]]) b.dot(skin[1], x, y);
  if (mark === 'scar') { b.line(skin[4], 11, -4, 8, 6); b.dot(skin[0], 12, -4); b.dot(skin[0], 9, 6); }
  b.stamp(null);
  eyes(b, m, m.reaction ? expression : temper ?? expression, skin, hair[0], IRIS_TONES[face.iris]);
  if (temper === 'bruised') {
    // A patch moves the bruise to the far side.
    faceGrid(b, ['.ppp.', 'ppppp', 'pkkkp', 'ppppp', '.ppp.'], { p: BRUISE, k: IRON[0] }, mark === 'patch' ? 10 : 1, 2.5);
  }
  if (mark === 'patch') {
    b.line(IRON[0], -7, -2, 3, 0, 12, -4);
    faceGrid(b, ['.kkkkk.', 'kddhhdk', 'kdddddk', 'kdddddk', '.kdddk.', '..kkk..'], { k: IRON[0], d: IRON[1], h: IRON[2] }, 1, 2.5);
  }
  b.stamp(null);
  if (mark === 'plaster') { faceGrid(b, ['www.', 'wsww', '.www'], { w: 0xfff3d6, s: 0xcdb48d }, 0, 7); b.stamp(skin[0]); }
  nose(b, skin, shape);
}

function beard({ b, face, skin, hair, m }: Paint): void {
  const tash = (): void => { b.limb(hair, [5.5, 6.5], [0.5, 8], 1.5, 0.8); b.limb(hair, [5.5, 6.5], [10.5, 8], 1.5, 0.8); b.stamp(null); };
  const swing = m.sway * 0.4;
  switch (face.beard) {
    case 'none': return;
    case 'stubble':
      for (let x = -2; x < 11; x += 2) for (let y = 7; y < 12; y += 2) if ((x + y) % 4 !== 1 && x * x * 0.03 + (y - 2) ** 2 < 96) b.dot(skin[1], x + (y % 4 ? 1 : 0), y);
      b.stamp(null); return;
    case 'moustache': b.limb(hair, [5.5, 6.6], [-1, 8.4], 2, 1); b.limb(hair, [5.5, 6.6], [11.5, 8.4], 2, 1); b.stamp(hair[0]); return;
    case 'goatee': b.limb(hair, [5.5, 11], [6 + swing, 15], 3, 1.2); b.stamp(); tash(); return;
    case 'full':
      b.limb(hair, [-5, 4], [0, 11], 2.8, 3.6); b.limb(hair, [11.5, 5], [8, 11], 2, 3); b.limb(hair, [4, 11], [5 + swing, 13], 4.6, 3.2); b.stamp();
      tash(); return;
    case 'long':
      b.limb(hair, [-5, 4], [0, 11], 2.8, 3.6); b.limb(hair, [11.5, 5], [8, 11], 2, 3); b.limb(hair, [4, 10], [5 + swing * 1.4, 20], 5.2, 1.6); b.stamp();
      b.line(hair[1], 3, 12, 4 + swing, 18); b.line(hair[3], 1, 11, 2, 15); b.stamp(null); tash(); return;
    case 'forked':
      b.limb(hair, [-5, 4], [0, 11], 2.8, 3.6); b.limb(hair, [11.5, 5], [8, 11], 2, 3);
      b.limb(hair, [2, 11], [-1 + swing, 18], 3.6, 1.4); b.limb(hair, [7, 11], [9 + swing, 18], 3.4, 1.4); b.stamp();
      b.limb(GOLD, [-1.5, 15.5], [1.5, 15.5], 1); b.limb(GOLD, [7, 15.5], [10, 15.5], 1); b.stamp(null); tash();
  }
}

/** Drawn before the face, for things that wrap round it. */
const BEHIND: Partial<Record<Headgear, (p: Paint) => void>> = {
  hood({ b, c, m }) { b.limb(c.cloth, [-7, -5], [-15, 1 + m.sway], 6, 1.6); b.ball(c.cloth, -1, -1, 13.4, 13.6); b.stamp(); },
  coif({ b, metal }) {
    b.ball(metal, -1, 0.5, 12.8, 13);
    for (let y = -11; y < 13; y += 2) for (let x = -13; x < 13; x += 2) if ((x + 1) ** 2 + y * y < 135) b.dot(metal[1], x + (y % 4 ? 1 : 0), y);
    b.stamp();
  },
  antlers({ b }) { horns(b, [[9, -8], [13, -14], [11, -20]], [[13, -14], [17, -17]], 0.8); },
  horned({ b }) { b.limb(dull, [9, -5], [15, -8], 3.2, 2.6); b.limb(dull, [15, -8], [16, -16], 2.6, 0.9); b.stamp(); },
};
const dull: Ramp = [BONE[0], BONE[0], BONE[1], BONE[2], BONE[3]];
function horns(b: Brush, beam: readonly Vec[], tine: readonly [Vec, Vec], w: number): void {
  for (let i = 0; i + 1 < beam.length; i++) b.limb(FUR, beam[i]!, beam[i + 1]!, 2 * w, 1.5 * w);
  b.limb(FUR, tine[0], tine[1], 1.5 * w, 0.8); b.stamp();
}

const feather = (b: Brush, r: Ramp, from: Vec, to: Vec): void => { b.limb(r, from, to, 1.2, 2.4); b.stamp(); b.line(r[1], from[0], from[1], to[0], to[1]); b.stamp(null); };
/** A bowl over the crown, down to the brow. */
function dome(b: Brush, r: Ramp, top = -14.5): void {
  b.poly(r, (x, y) => (y < top + 5 && x < 2 ? 4 : x < -4 ? 3 : x < 7 ? 2 : 1), -12.8, -3, -12.4, -8, -7, top + 1.5, 1, top, 8, top + 2, 12.6, -8, 13.4, -3);
  b.stamp();
}
function band(b: Brush, r: Ramp, y = -4, h = 2.6): void {
  b.poly(r, (x) => (x < -2 ? 3 : x < 8 ? 2 : 1), -13.2, y - h / 2, 13.6, y - h / 2, 13.6, y + h / 2, -13.2, y + h / 2); b.stamp();
}

const HATS: Partial<Record<Headgear, (p: Paint) => void>> = {
  hood({ b, c }) { b.line(c.cloth[3], -5, -9, 2, -11, 9, -9); b.line(c.trim[2], -6, 4, -6, -3, -2, -7.5, 4, -8.8, 10, -6.5, 13, -2); b.stamp(null); },
  cap({ b, c, m }) {
    feather(b, CREAM, [-6, -9], [-14, -18 + m.sway]);
    b.ball(c.cloth, -2, -8.5, 11.5, 6.4, -8); b.limb(c.cloth, [-11, -5], [12.5, -7], 2.4, 2); b.stamp();
    b.line(c.trim[2], -11, -4, 0, -5, 12, -6); b.stamp(null);
  },
  coif({ b, metal, c }) { b.line(metal[0], -6, 6, -6.5, -2, -2, -7, 4, -8.4, 10, -6.5, 13, -2); b.line(c.trim[2], -10, -7, -4, -11.5, 4, -12.5, 10, -9); b.stamp(null); },
  kettle({ b, metal, c }) {
    b.ball(metal, 0, -8, 9.8, 7.4); b.stamp(); b.line(metal[1], 2, -15, 2, -7); b.stamp(null);
    b.ball(metal, 0, -4.6, 16.4, 3.4, 3, 0.1); b.stamp(); b.line(c.trim[2], -8, -7.4, 0, -6.6, 9, -7); b.stamp(null);
  },
  nasal({ b, metal, c }) {
    b.poly(metal, (x, y) => (y < -10 && x < 1 ? 4 : x < -4 ? 3 : x < 5 ? 2 : 1), -12.8, -3, -11, -9, -5, -15, 1, -19, 7, -14.5, 12, -9, 13.4, -3); b.stamp();
    b.line(metal[1], 1, -18, 3, -5); b.stamp(null); band(b, c.trim);
    b.poly(metal, 3, 5.5, -3, 8.4, -3, 8, 5, 6.2, 5); b.stamp();
  },
  sallet({ b, metal, c }) {
    // The visor pushed up out of the way, and the long tail behind.
    b.poly(metal, (x, y) => (y < -10 ? 4 : x < -6 ? 3 : x < 6 ? 2 : 1), -18, 7, -13, -4, -10, -11, -2, -14.5, 7, -13, 12.5, -8, 13, -3, -2, -4, -7, 3); b.stamp();
    b.poly(metal, (_x, y) => (y < -10 ? 3 : 2), -3, -8, 2, -15.5, 12, -16, 17, -10, 13, -6, 4, -5.5); b.stamp();
    b.line(IRON[0], 5, -11, 13, -11); b.line(c.trim[2], 1, -7, 12, -7.5); b.stamp(null); b.ball(GOLD, -2, -6, 2.2); b.stamp();
  },
  crested({ b, metal, c, m }) {
    const s = m.sway;
    dome(b, metal);
    b.poly(metal, (x) => (x < -8 ? 3 : 2), -13, -4, -4, -4, -5, 8, -10, 9); b.stamp();
    // A stiff brush from brow to nape.
    b.poly(c.cloth, (x, y) => ((Math.floor(x / 2) & 1) ? 1 : y < -18 ? 3 : 2), 9, -12, 9, -19, 2, -22.5, -7, -21.5, -15, -15 + s * 0.5, -17, -5 + s, -12.5, -7, -8, -13, 0, -15.5); b.stamp();
    band(b, GOLD, -4, 2.2);
  },
  horned({ b, metal, c }) {
    dome(b, metal); band(b, c.trim); for (const x of [-9, -3, 3, 10]) b.dot(metal[4], x, -4); b.stamp(null);
    b.limb(BONE, [-9, -5], [-16, -8], 3.4, 2.8); b.limb(BONE, [-16, -8], [-18, -17], 2.8, 0.9); b.stamp();
  },
  antlers({ b, c }) {
    b.ball(FUR, -1, -8, 12.6, 6); b.limb(FUR, [-12, -4], [12.5, -5], 3, 2.6); b.stamp();
    for (const x of [-10, -5, 0, 5, 10]) b.line(FUR[1], x, -5, x + 1, -2); b.stamp(null);
    horns(b, [[-7, -9], [-12, -16], [-9, -24]], [[-12, -16], [-18, -19]], 1);
    b.ball(c.trim, 1, -7, 2.2); b.stamp();
  },
  winglet({ b, metal, c, m }) {
    dome(b, metal); b.poly(metal, 3, -13, -4, -5, -4, -6, 7, -10, 8); b.stamp(); band(b, GOLD, -4, 2.4);
    b.dot(c.cloth[3], 5, -4); b.dot(c.cloth[2], 6, -4); b.stamp(null);
    b.limb(SILVER, [-6, -4], [-11, -18 - m.sway * 0.4], 3, 1.3); b.limb(SILVER, [-7, -3], [-16, -13], 2.8, 1.2); b.limb(SILVER, [-7, -2], [-17, -7], 2.4, 1); b.stamp();
    b.ball(GOLD, -6, -3, 2.2); b.stamp();
  },
  circlet({ b, c }) {
    b.limb(GOLD, [-11.5, -5], [0, -6.4], 1.4); b.limb(GOLD, [0, -6.4], [12.4, -5], 1.4); b.ball(GOLD, 5, -8, 2.4, 2.8); b.stamp();
    b.dot(c.cloth[3], 4, -9); b.dot(c.cloth[2], 5, -8); b.dot(c.cloth[2], 4, -8); b.dot(c.cloth[1], 5, -7); b.stamp(null);
  },
  chaplet({ b, c }) {
    const leaf: Ramp = [0x1f4a2c, 0x2f6e3a, 0x4a9a48, 0x7cc562, 0xb8e890];
    b.limb(leaf, [-11, -5], [0, -7.5], 2); b.limb(leaf, [0, -7.5], [12, -5.5], 2); b.stamp();
    const bloom = (x: number, y: number, r: Ramp): void => { b.ball(r, x, y, 2.4); b.stamp(r[0]); b.dot(GOLD[3], x, y); b.stamp(null); };
    bloom(-9, -6, CREAM); bloom(-3, -8, c.cloth); bloom(3, -8.5, CREAM); bloom(9, -7, c.cloth);
  },
  wrap({ b, c, m }) {
    b.limb(c.cloth, [-11, -4], [-17, 1 + m.sway], 1.8, 1.4); b.limb(c.cloth, [-11, -4], [-16, 6 + m.sway], 1.7, 1.2); b.stamp();
    b.limb(c.cloth, [-11.5, -5], [0, -6.5], 2.2); b.limb(c.cloth, [0, -6.5], [12.5, -5], 2.2); b.stamp(); b.line(c.trim[2], -11, -5, 0, -6, 12, -5); b.stamp(null);
  },
  pot({ b }) {
    // Dinner's loss.
    b.limb(IRON, [-12, -10], [-21, -12], 1.6, 1.8); b.stamp();
    b.poly(IRON, (x) => (x < -8 ? 2 : x < -3 ? 4 : x < 5 ? 3 : x < 10 ? 2 : 1), -12, -4, -11, -15, -8, -17, 9, -17, 12, -15, 13, -4); b.stamp();
    b.poly(IRON, 3, -13.5, -5.6, 14, -5.6, 14, -2.8, -13.5, -2.8); b.stamp(); b.line(IRON[4], -9, -5, -2, -5); b.dot(IRON[1], 6, -11); b.dot(IRON[1], 7, -10); b.stamp(null);
  },
};

/** Draw a hired knight's head, its middle at (0, 0) of the current frame. */
export function drawFace(b: Brush, face: Face, metal: Metal, c: Livery, m: Mood): void {
  if (CLOSED.has(face.headgear)) {
    drawHead(b, face.headgear === 'greathelm' ? 'greatHelm' : 'bascinet', face.hatHouse ? livery(face.hatHouse) : c, m);
    // During the result the visor carries the reaction, but keep the rival's adornments.
    smallTrimmings(b, face, c, m.reaction ? { ...m, blink: true } : m);
    return;
  }
  const p: Paint = { b, shape: faceShape(face), face, skin: complexion(face), hair: HAIR_TONES[face.hairColour], metal: METAL_TONES[metal], c, m };
  const shows = HAIR_UNDER[face.headgear], hat = { ...p, ...hatPaint(face, p) };
  if (shows !== 'none') backHair(p);
  BEHIND[face.headgear]?.(hat);
  skull(p, shows === 'none');
  if (shows === 'all' || (shows === 'below' && HANGS.has(face.hair))) topHair(p);
  features(p); beard(p); mouth(b, m, face.expression, face.temper);
  smallBandage(b, face, 'brow');
  HATS[face.headgear]?.(hat);
  smallTrimmings(b, face, c, m);
  b.stamp(null);
}

/** Headgear that a hard fall knocks off. A hood, a coif and a wrap are tied on. */
export const COMES_OFF: ReadonlySet<Headgear> = new Set<Headgear>(['cap', 'kettle', 'nasal', 'sallet', 'crested', 'horned', 'antlers', 'winglet', 'circlet', 'chaplet', 'pot', 'greathelm', 'bascinet']);
/** Draw a hired knight's headgear with nobody in it, where the head would be. */
export function drawHeadgear(b: Brush, face: Face, metal: Metal, c: Livery, m: Mood): void {
  if (CLOSED.has(face.headgear)) { drawHat(b, face.headgear === 'greathelm' ? 'greatHelm' : 'bascinet', face.hatHouse ? livery(face.hatHouse) : c, m); return; }
  const p: Paint = { b, shape: faceShape(face), face, skin: SKIN_TONES[face.skin], hair: HAIR_TONES[face.hairColour], metal: METAL_TONES[metal], c, m };
  const hat = { ...p, ...hatPaint(face, p) };
  BEHIND[face.headgear]?.(hat); HATS[face.headgear]?.(hat); b.stamp(null);
}
