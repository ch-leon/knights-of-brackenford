// src/art/knights/people/head.ts — a hired knight's head at sprite size, built from the parts in
// face.ts. Same frame as ../heads.ts: the origin is the middle of the skull, facing right in
// three-quarter view.
import type { Brush, Vec } from '../brush';
import { drawHat, drawHead, type Mood } from '../heads';
import { CREAM, FUR, GOLD, IRON, livery, SILVER, type Livery, type Ramp } from '../palette';
import type { Metal } from '../roster';
import { BONE, CLOSED, HAIR_TONES, HAIR_UNDER, HANGS, hatPaint, IRIS_TONES, METAL_TONES, SHAVEN, SKIN_TONES, type Face, type Headgear } from './face';
import { BRUISE, complexion, smallBandage, smallTrimmings } from './temper';

interface Paint { b: Brush; face: Face; skin: Ramp; hair: Ramp; metal: Ramp; c: Livery; m: Mood }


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

function skull({ b, face, skin, hair }: Paint, hidden: boolean): void {
  if (hidden) { b.ball(skin, 3.5, 2, 9.4, 9.4, 0, 0.2); b.stamp(skin[0]); return; }
  if (SHAVEN.has(face.hair)) {
    if (face.hair === 'tonsure') { b.ball(hair, -3, 3, 11.8, 9.4); b.stamp(); }
    b.ball(skin, 1.5, 0, 11.4, 12, 0, 0.18); b.stamp(face.hair === 'tonsure' ? hair[0] : undefined);
    if (face.hair !== 'tonsure') { b.ball(skin, -7, 3.5, 2.4, 3.2); b.stamp(skin[0]); b.line(skin[4], -2, -8, 3, -9); b.stamp(null); }
    return;
  }
  b.ball(hair, -2, 0.5, 12.2, 11.4); b.ball(skin, -8, 4, 2.4, 3); b.stamp();
  b.ball(skin, 2.8, 2.5, 10.2, 9.8, 0, 0.22); b.stamp(hair[0]);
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

function features({ b, face, skin, hair, c, m }: Paint): void {
  const dark = 0x2a1c2c, brow = hair === HAIR_TONES.white ? hair[1] : hair[0], kind = face.temper ?? face.expression;
  const e = { k: dark, w: 0xffffff, i: IRIS_TONES[face.iris], s: skin[1], b: brow, g: skin[0] };
  if (face.mark === 'paint') { b.poly(c.cloth, 2, 0.5, 0.5, 13, 0.5, 13, 3, 0.5, 3); b.stamp(null); }
  if (face.mark === 'freckles') { for (const [x, y] of [[1, 5], [3, 6], [9, 6], [11, 5]]) b.dot(skin[1], x, y); b.stamp(null); }
  // Two pixels an eye, three apart; the far one sits closer to the edge of the face.
  const eyes: readonly string[] = m.blink ? ['.......', 'kk...kk', '.......']
    : kind === 'bright' ? ['kw...kw', 'ki...ki', 'kk...kk']
      : kind === 'sleepy' ? ['.......', 'kk...kk', 'iw...iw']
      : kind === 'smug' ? ['.......', 'kk...kk', 'wi...wi']
      : kind === 'nervous' ? ['ww...ww', 'wk...wk', 'ww...ww']
        : ['.......', 'kw...kw', 'ki...ki'];
  b.grid(eyes, e, 5.5, 2);
  if (kind === 'stern' || kind === 'sleepy') b.grid(['bbb..bbb'], e, 5.5, kind === 'stern' ? -0.6 : -2);
  if (kind === 'fierce') b.grid(['b......b', '.bb..bb.'], e, 5.5, -1.2);
  if (kind === 'wry') b.grid(['bbb.....', '......bb'], e, 5.5, -1.6);
  if (kind === 'bright') b.grid(['bb...bb'], e, 5.5, -2);
  if (kind === 'smug') b.grid(['.....bbb', '........', 'bbb.....'], e, 5.5, -1.6);
  if (kind === 'nervous') b.grid(['..b..b..', 'bb....bb'], e, 5.5, -2);
  if (kind === 'furious') b.grid(['bb.....bb', '.bbb.bbb.', '...b.b...'], e, 5.5, -0.8);
  if (kind === 'bruised') {
    // A black eye, swollen shut. It is the far one if the near one is under a patch.
    b.grid(['..bb', 'bb..'], e, face.mark === 'patch' ? 3 : 8.5, -2);
    b.grid(['.pp.', 'pppp', 'pkkp', '.pp.'], { p: BRUISE, k: dark }, face.mark === 'patch' ? 8 : 3, 2);
  }
  b.dot(skin[1], 6.5, 5); b.stamp(null);
  if (face.mark === 'patch') {
    b.line(dark, -7, -2, 4, 0, 13, -4); b.poly(IRON, 1, 0.5, -0.5, 5, -0.5, 4.6, 4, 2.6, 5.2, 0.8, 4); b.stamp(null);
  }
  if (face.mark === 'scar') { b.line(skin[4], 10, -4, 8, 6); b.dot(skin[0], 11, -4); b.dot(skin[0], 9, 6); b.stamp(null); }
  if (face.mark === 'plaster') { b.grid(['www.', 'wsww', '.www'], { w: 0xfff3d6, s: 0xcdb48d }, 1.5, 6.5); b.stamp(skin[0]); }
}

function mouthAndBeard({ b, face, skin, hair, m }: Paint): void {
  const lips = (): void => {
    if (m.shout) b.grid(['kkkkk', 'krrrk', '.kkk.'], { k: 0x4a1a24, r: 0xe0605a }, 6, 8.5);
    else if (face.temper === 'smug') b.grid(['....k', 'k..wk', '.kkk.'], { k: skin[0], w: 0xffffff }, 6.5, 8);
    else if (face.temper === 'nervous') b.grid(['.k.k.', 'k.k.k'], { k: skin[0] }, 6, 8.5);
    else if (face.temper === 'furious') b.grid(['kkkkk', 'wkwkw', 'kkkkk'], { k: 0x4a1a24, w: 0xffffff }, 6, 8.5);
    else if (face.temper === 'bruised') b.grid(['.kk..', 'k..kk'], { k: skin[0] }, 6, 8.5);
    else if (face.expression === 'bright') b.grid(['k...k', '.kkk.'], { k: skin[0] }, 6, 8);
    else if (face.expression === 'wry') b.grid(['...k', 'kkk.'], { k: skin[0] }, 6.5, 8);
    else b.grid(['.kkk'], { k: skin[0] }, 6, 8.5);
    b.stamp(null);
  };
  const tash = (): void => { b.limb(hair, [5.5, 6.5], [0.5, 8], 1.5, 0.8); b.limb(hair, [5.5, 6.5], [10.5, 8], 1.5, 0.8); b.stamp(null); };
  const swing = m.sway * 0.4;
  switch (face.beard) {
    case 'none': lips(); return;
    case 'stubble':
      for (let x = -2; x < 11; x += 2) for (let y = 7; y < 12; y += 2) if ((x + y) % 4 !== 1 && x * x * 0.03 + (y - 2) ** 2 < 96) b.dot(skin[1], x + (y % 4 ? 1 : 0), y);
      b.stamp(null); lips(); return;
    case 'moustache': lips(); b.limb(hair, [5.5, 6.6], [-1, 8.4], 2, 1); b.limb(hair, [5.5, 6.6], [11.5, 8.4], 2, 1); b.stamp(hair[0]); return;
    case 'goatee': b.limb(hair, [5.5, 11], [6 + swing, 15], 3, 1.2); b.stamp(); lips(); tash(); return;
    case 'full':
      b.limb(hair, [-5, 4], [0, 11], 2.8, 3.6); b.limb(hair, [11.5, 5], [8, 11], 2, 3); b.limb(hair, [4, 11], [5 + swing, 13], 4.6, 3.2); b.stamp();
      lips(); tash(); return;
    case 'long':
      b.limb(hair, [-5, 4], [0, 11], 2.8, 3.6); b.limb(hair, [11.5, 5], [8, 11], 2, 3); b.limb(hair, [4, 10], [5 + swing * 1.4, 20], 5.2, 1.6); b.stamp();
      b.line(hair[1], 3, 12, 4 + swing, 18); b.line(hair[3], 1, 11, 2, 15); b.stamp(null); lips(); tash(); return;
    case 'forked':
      b.limb(hair, [-5, 4], [0, 11], 2.8, 3.6); b.limb(hair, [11.5, 5], [8, 11], 2, 3);
      b.limb(hair, [2, 11], [-1 + swing, 18], 3.6, 1.4); b.limb(hair, [7, 11], [9 + swing, 18], 3.4, 1.4); b.stamp();
      b.limb(GOLD, [-1.5, 15.5], [1.5, 15.5], 1); b.limb(GOLD, [7, 15.5], [10, 15.5], 1); b.stamp(null); lips(); tash();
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
  if (CLOSED.has(face.headgear)) { drawHead(b, face.headgear === 'greathelm' ? 'greatHelm' : 'bascinet', face.hatHouse ? livery(face.hatHouse) : c, m); smallTrimmings(b, face, c, m); return; }
  const p: Paint = { b, face, skin: complexion(face), hair: HAIR_TONES[face.hairColour], metal: METAL_TONES[metal], c, m };
  const shows = HAIR_UNDER[face.headgear], hat = { ...p, ...hatPaint(face, p) };
  if (shows !== 'none') backHair(p);
  BEHIND[face.headgear]?.(hat);
  skull(p, shows === 'none');
  if (shows === 'all' || (shows === 'below' && HANGS.has(face.hair))) topHair(p);
  features(p); mouthAndBeard(p);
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
  const p: Paint = { b, face, skin: SKIN_TONES[face.skin], hair: HAIR_TONES[face.hairColour], metal: METAL_TONES[metal], c, m };
  const hat = { ...p, ...hatPaint(face, p) };
  BEHIND[face.headgear]?.(hat); HATS[face.headgear]?.(hat); b.stamp(null);
}
