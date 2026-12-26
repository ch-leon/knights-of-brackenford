// src/art/knights/heads.ts — eight heads, one per knight. At this size the head is the person:
// each has its own outline, so they can be told apart as solid black shapes.
//
// Origin is the middle of the skull, facing right in three-quarter view.
import type { Brush, ToneAt } from './brush';
import { CREAM, GOLD, IRON, SILVER, SKIN, STEEL, TAN, type Livery, type Ramp } from './palette';
import type { Head } from './roster';

export interface Mood { blink: boolean; shout: boolean; sway: number }
type DrawHead = (b: Brush, c: Livery, m: Mood) => void;

export const BROWN: Ramp = [0x2f1a1a, 0x55301f, 0x7d4a29, 0xa9693a, 0xd29a5e];
export const WHITE_HAIR: Ramp = [0x6d6a80, 0xa9a8ba, 0xd7d6e0, 0xf3f2f6, 0xffffff];
export const GREY_HAIR: Ramp = [0x4a4658, 0x75718a, 0xa09cb0, 0xc6c3d0, 0xe8e6ee];
export const BONE: Ramp = [0x6b5648, 0xa8917a, 0xdccbaa, 0xf4e8cd, 0xffffff];
export const FLAME: Ramp = [0x6a1f2c, 0x9c2f35, 0xc9463c, 0xe8764f, 0xffb184];

/** Eyes, cheeks and a mouth on the right-hand side of an open face. */
function face(b: Brush, m: Mood, skin: Ramp, brow: number, kind: 'bright' | 'stern' | 'fierce' = 'bright'): void {
  const e = { k: 0x2a1c2c, w: 0xffffff, i: 0x5b3a34, s: skin[1], p: skin[1], b: brow };
  const eyes = m.blink ? ['.....', 'kk.kk', '.....'] : kind === 'bright' ? ['kw.kw', 'kk.kk', 'ki.ki'] : ['bb.bb', 'kw.kw', 'kk.kk'];
  // Two pixels a side, three apart; the far eye sits closer to the edge of the face.
  b.grid(eyes.map((r) => r.replace('.', '...')), e, 5.5, 2);
  if (kind === 'fierce') b.grid(['b......b', '.bb..bb.'], e, 5.5, -1.5);
  if (kind === 'stern') b.grid(['bbb..bb'], e, 5.5, -1);
  if (kind === 'bright') { b.dot(skin[1], 1.5, 5.5); b.dot(skin[1], 10, 5.5); }
  b.dot(skin[1], 6.5, 5);
}
function mouth(b: Brush, m: Mood, skin: Ramp): void {
  if (m.shout) b.grid(['kkkkk', 'krrrk', '.kkk.'], { k: 0x4a1a24, r: 0xe0605a }, 6, 8.5);
  else b.grid(['s...', '.sss'], { s: skin[0] }, 6, 8);
}

/** A crest of feathers streaming back from a point on the crown. */
function plume(b: Brush, ramp: Ramp, x: number, y: number, sway: number, size = 1): void {
  const s = sway * 1.6;
  b.limb(ramp, [x, y], [x - 3 * size, y - 7 * size], 2.2, 3 * size);
  b.limb(ramp, [x - 3 * size, y - 7 * size], [x - 10 * size, y - 8 * size + s * 0.4], 3.2 * size, 3 * size);
  b.limb(ramp, [x - 10 * size, y - 8 * size + s * 0.4], [x - 15 * size, y - 3 * size + s], 3 * size, 1.4);
  b.stamp();
  b.line(ramp[1], x - 2, y - 4 * size, x - 6 * size, y - 7 * size, x - 12 * size, y - 5 * size + s * 0.7);
  b.line(ramp[4], x - 5 * size, y - 10 * size, x - 9 * size, y - 10 * size + s * 0.3);
  b.stamp(null);
}

const barrel: ToneAt = (x) => (x < -10 ? 1 : x < -7 ? 2 : x < -2 ? 3 : x < 7 ? 2 : x < 10 ? 1 : 0);

// What sits on a head and can come off it.
function softCap(b: Brush, c: Livery, m: Mood): void {
  b.limb(FLAME, [-6, -9], [-14, -17 + m.sway], 1.4, 2.2); b.stamp();
  b.ball(c.cloth, -2, -8.5, 11.5, 6.4, -8);
  b.limb(c.cloth, [-11, -5], [12, -7], 2.4, 2);
  b.stamp();
  b.line(c.trim[2], -11, -4, 0, -5, 12, -6); b.line(c.cloth[1], -11, -7, 0, -8, 12, -8);
  b.stamp(null);
}
const FAR_BONE: Ramp = [BONE[0], BONE[0], BONE[1], BONE[2], BONE[3]];
function horn(b: Brush, x: number, s: number, r: Ramp): void {
  b.limb(r, [x, -5], [x + 7 * s, -8], 3.4, 2.8); b.limb(r, [x + 7 * s, -8], [x + 9 * s, -17], 2.8, 0.9);
  b.stamp();
}
function ironDome(b: Brush, c: Livery): void {
  b.poly(IRON, (x, y) => (y < -9 && x < 2 ? 4 : x < -5 ? 3 : x < 6 ? 2 : 1), -12.5, -3, -11.5, -8, -6, -13, 2, -14.5, 9, -12, 13, -7, 13.5, -3);
  b.stamp();
  b.poly(IRON, 3, 6, -3, 8.5, -3, 8, 4, 6.5, 4); b.stamp();
  b.poly(c.trim, (x) => (x < 0 ? 3 : x < 8 ? 2 : 1), -13, -5.4, 13.5, -5.4, 13.5, -2.8, -13, -2.8);
  for (const x of [-10, -5, 1, 10]) b.dot(c.trim[4], x, -4);
  b.line(IRON[4], 1, -13, 1, -6);
  b.stamp(null);
}
function crown(b: Brush, c: Livery): void {
  b.poly(GOLD, (x, y) => (y > -5 ? (x < -2 ? 3 : 1) : x < -5 ? 4 : x < 7 ? 3 : 2),
    -13, -3, -14, -14, -9, -9, -5.5, -17, -1.5, -10, 3, -19, 7, -10, 11, -16, 12, -9, 15, -13, 13.5, -3);
  b.stamp();
  b.line(GOLD[1], -12, -6, 13, -6); b.line(GOLD[4], -12, -4, -4, -4);
  for (const [x, y] of [[-6, -5], [10, -5]]) { b.dot(c.cloth[2], x, y); b.dot(c.cloth[3], x, y - 1); }
  b.grid(['.r.', 'rRr', '.d.'], { r: c.cloth[2], R: c.cloth[4], d: c.cloth[0] }, 3, -8);
  b.stamp(null);
}

const HEADS: Readonly<Record<Head, DrawHead>> = {
  // Torra: a full helm with a crossed eye slit and a big house plume.
  bascinet(b, c, m) {
    plume(b, c.cloth, -3, -11, m.sway * 1.4, 1.35);
    b.ball(STEEL, 0, 0, 12.6, 13);
    b.poly(STEEL, 2, -7, 7, 9, 8, 7, 13, -5, 12.5);
    b.stamp();
    // The hinged visor, proud of the dome.
    b.poly(STEEL, (x, y) => (y < -2.5 ? 3 : x > 10 ? 1 : 2), 0, -5, 11, -5, 14, 1, 11, 9, 4, 12, 0, 8);
    b.stamp();
    b.poly(IRON, 0, 1, -2, 13, -2, 13, 1, 1, 1);
    b.poly(IRON, 0, 6, 1, 8, 1, 8, 9, 6, 9);
    for (const [x, y] of [[3, 4], [3, 6], [11, 4], [11, 6]]) b.dot(IRON[0], x, y);
    b.line(GOLD[1], 0, -3, 12, -3);
    b.line(GOLD[3], 0, -4, 11, -4);
    b.line(GOLD[2], 5, -5, 5, 9); b.line(GOLD[3], 8, -5, 8, 9);
    b.line(STEEL[4], 1, -5, 5, -5);
    b.line(GOLD[2], -1, -5, -1, 8); b.line(GOLD[3], -10, -7, -4, -11.5, 3, -12);
    b.dot(GOLD[4], -1, -4);
    b.stamp(null);
  },

  // Cael: a deep green hood, point falling back, one white feather.
  hood(b, c, m) {
    b.limb(c.cloth, [-7, -5], [-15, 1 + m.sway], 6, 1.6);
    b.ball(c.cloth, -1, -1, 13.4, 13.6);
    b.stamp();
    b.ball(TAN, 4, 2.5, 9.4, 9.6, 0, 0.22);
    b.stamp(c.cloth[0]);
    b.poly(BROWN, (x) => (x < 2 ? 2 : 3), -5, -2, -3, -7, 5, -9, 12, -5, 12.5, -1, 9, -3, 6, 0, 3, -3, 0, 1, -3, 3);
    b.stamp(null);
    face(b, m, TAN, BROWN[0]); mouth(b, m, TAN);
    b.stamp(null);
    b.line(c.cloth[3], -4, -11, 3, -12.5, 9, -10); b.line(c.cloth[1], -6, 5, -4, 10);
    b.stamp(null);
    b.limb(CREAM, [-5, -9], [-13, -20 + m.sway], 1.4, 2.6); b.limb(CREAM, [-13, -20 + m.sway], [-15, -23 + m.sway], 2, 0.8);
    b.stamp();
    b.line(CREAM[1], -6, -10, -14, -22 + m.sway); b.stamp(null);
  },

  // Pip: all face, tufts of brown hair and a soft feathered cap.
  cap(b, c, m) {
    b.ball(BROWN, -2, 1, 12.2, 11);
    b.ball(SKIN, -8.5, 4, 2.6, 3);
    b.stamp();
    b.ball(SKIN, 2.5, 2.5, 10.4, 9.8, 0, 0.22);
    b.stamp(BROWN[0]);
    b.poly(BROWN, 2, -8, -1, -7, -7, 12, -7, 12, -2, 9, -4, 7, -1, 4, -4, 0, -1, -2, -4, -5, 3);
    b.stamp(null);
    face(b, m, SKIN, BROWN[0]);
    if (m.shout) mouth(b, m, SKIN);
    else b.grid(['kwwwk', '.kkk.'], { k: SKIN[0], w: 0xffffff }, 6, 8.5);
    b.dot(SKIN[1], 3, 6.5); b.dot(SKIN[1], 9.5, 7);
    b.stamp(null);
    softCap(b, c, m);
  },

  // Iri: silver helm, tall white wings, eyes lit from inside.
  winged(b, c, m) {
    const wing = (x: number, k: number, far: boolean): void => {
      const r = far ? ([SILVER[0], SILVER[1], SILVER[1], SILVER[2], SILVER[3]] as Ramp) : SILVER;
      b.limb(r, [x, -3], [x - 4 * k, -21 - m.sway * 0.4], 3.2, 1.4);
      b.limb(r, [x - 1, -2], [x - 8 * k, -17], 3, 1.3);
      b.limb(r, [x - 1, 0], [x - 10 * k, -11 + m.sway * 0.4], 2.8, 1.2);
      b.stamp();
      if (!far) { b.line(SILVER[1], x - 3, -6, x - 6 * k, -15); b.line(SILVER[1], x - 4, -4, x - 8 * k, -11); b.stamp(null); }
    };
    wing(9, 0.35, true);
    b.ball(SILVER, 0, 0, 12.2, 12.8);
    b.poly(SILVER, 2, -6, 7, 9, 8, 6, 13, -4, 12);
    b.stamp();
    // Face opening, with the glow the sheet gives the Paladin.
    b.poly(IRON, 0, 0, -3, 6, -2, 13, -3, 12, 4, 9, 10, 4, 10, 1, 5);
    const glow = { a: 0x4fc3ff, w: 0xe9fbff };
    b.grid(m.blink ? ['aa...aa'] : ['ww...ww', 'aa...aa'], glow, 6.5, 1);
    b.stamp(SILVER[0]);
    b.poly(SILVER, (x) => (x < 6 ? 4 : 2), 4.5, -6, 8, -6, 7.6, 5, 5.4, 5);
    b.stamp();
    b.poly(c.trim, 3, -1, -11, 5, -13, 11, -9, 10, -6, 5, -8.5, 0, -7);
    b.dot(c.cloth[2], 5, -10); b.dot(c.cloth[3], 5, -11); b.dot(c.cloth[1], 6, -10);
    b.stamp(null);
    wing(-7, 1, false);
    b.ball(c.trim, -6, -1, 2.8); b.stamp();
  },

  // Hesper: the flat-topped great helm and its gold cross.
  greatHelm(b, c, m) {
    b.poly(STEEL, barrel, -12, -9, -9, -12.5, 9, -12.5, 12.5, -9, 13, 5, 10, 12, -8, 12, -12.5, 6);
    b.stamp();
    b.poly(STEEL, 3, -10.5, -9.5, -8, -12, 8, -12, 11, -9.5, 4, -7.8, -4, -7.8);
    b.line(STEEL[4], -7, -11.5, 5, -11.5);
    b.stamp(null);
    // Cross: the crossbar carries the eye slit.
    b.poly(GOLD, (x, y) => (y < -2 || x < 5 ? 3 : 2), 4, -8, 8, -8, 8, 11, 4, 11);
    b.poly(GOLD, (_x, y) => (y < -2 ? 3 : 2), -5, -3.5, 13, -3.5, 13, 2.5, -5, 2.5);
    b.poly(IRON, 0, -3, -1.6, 4, -1.6, 4, 0.6, -3, 0.6); b.poly(IRON, 0, 8, -1.6, 13, -1.6, 13, 0.6, 8, 0.6);
    for (const [x, y] of [[-4, 5], [-1, 5], [2, 5], [-4, 8], [-1, 8], [2, 8], [10, 5], [10, 8]]) b.dot(IRON[0], x, y);
    b.line(GOLD[1], 8, 3, 8, 11);
    b.stamp(null);
    // A twist of house cloth round the crown, tails loose behind.
    b.limb(c.cloth, [-12, -8], [-17, -3 + m.sway], 1.8, 1.4); b.limb(c.cloth, [-12, -7], [-16, 2 + m.sway], 1.6, 1.2);
    b.stamp();
    b.limb(c.cloth, [-11.5, -8.6], [4, -7], 1.7); b.limb(c.cloth, [4, -7], [12, -8.6], 1.7);
    b.stamp();
    for (const x of [-9, -5, -1, 3, 7]) b.line(c.trim[2], x, -9, x + 2, -7);
    b.stamp(null);
  },

  // Bram: horns, a nose guard, and mostly beard.
  horned(b, c, m) {
    horn(b, 9, 0.75, FAR_BONE);
    b.ball(BROWN, 1, 6, 12.5, 9.5); b.stamp();
    b.ball(TAN, 4, 1, 9, 8.5, 0, 0.2); b.stamp(BROWN[0]);
    face(b, { ...m, blink: m.blink }, TAN, BROWN[0], 'fierce');
    b.stamp(null);
    // Beard in three locks, swinging a beat behind the head.
    b.limb(BROWN, [-5, 7], [-3, 14 + m.sway * 0.4], 4.4, 2.2); b.limb(BROWN, [11, 7], [9, 13], 3.4, 2);
    b.limb(BROWN, [3, 8], [4 + m.sway * 0.5, 17], 5.6, 1.8);
    b.stamp();
    if (m.shout) b.grid(['kkkkkk', 'kwwwwk', 'krrrrk', '.kkkk.'], { k: 0x3a141c, r: 0xd2504c, w: 0xf6efe0 }, 6, 8);
    else b.line(BROWN[3], 1, 7, 5, 6, 9, 7);
    for (const [x, y] of [[-3, 9], [1, 12], [5, 13], [8, 10]]) b.line(BROWN[1], x, y, x, y + 2);
    b.stamp(null);
    ironDome(b, c);
    horn(b, -9, -1, BONE);
  },

  // Osric: a bald crown, a ring of grey, and patience.
  tonsure(b, c, m) {
    b.ball(GREY_HAIR, -3, 3, 11.8, 9.4); b.stamp();
    b.ball(SKIN, 1.5, 0, 11.4, 12.2, 0, 0.18); b.stamp(GREY_HAIR[0]);
    b.ball(SKIN, -7, 4, 2.4, 3.2); b.stamp(SKIN[0]);
    b.limb(GREY_HAIR, [-11, -1], [-6, -4], 2.6, 2.2); b.limb(GREY_HAIR, [-10, 3], [-11, 7], 2.6, 1.6);
    b.stamp(GREY_HAIR[0]);
    b.line(SKIN[4], -1, -9, 4, -10); b.line(SKIN[1], 2, -5, 10, -5); b.line(SKIN[1], 4, -7, 9, -7);
    face(b, m, SKIN, GREY_HAIR[1], 'stern'); mouth(b, m, SKIN);
    b.line(SKIN[1], 1, 5, 2, 7);
    b.stamp(null);
    // The cowl, down round his neck.
    b.limb(c.cloth, [-10, 10], [9, 11.5], 3.4, 3); b.limb(c.cloth, [-10, 9], [-14, 13 + m.sway * 0.5], 3.4, 1.6);
    b.stamp();
    b.line(c.trim[2], -8, 9, 0, 9.5, 9, 9.5); b.stamp(null);
  },

  // Aldous: the crown over a mail coif, and a white beard.
  crowned(b, c, m) {
    b.ball(STEEL, -1, 1, 12.6, 12.6);
    for (let y = -6; y < 12; y += 3) for (let x = -11; x < -2; x += 3) b.dot(STEEL[1], x + (y % 2 ? 1 : 0), y);
    b.stamp();
    b.ball(SKIN, 4, 1.5, 9, 9, 0, 0.22); b.stamp(STEEL[0]);
    face(b, m, SKIN, WHITE_HAIR[2], 'stern');
    b.stamp(null);
    b.limb(WHITE_HAIR, [-3, 6], [0, 11], 3, 2.6); b.limb(WHITE_HAIR, [11, 6], [8, 11], 2.4, 2.2);
    b.limb(WHITE_HAIR, [4, 8], [5 + m.sway * 0.4, 15], 5, 1.8);
    b.stamp(WHITE_HAIR[0]);
    if (m.shout) b.grid(['kkkkk', 'krrrk', '.kkk.'], { k: 0x4a1a24, r: 0xe0605a }, 6, 8.5);
    b.line(WHITE_HAIR[4], 1, 6, 5, 5.5, 10, 6); b.line(WHITE_HAIR[1], 3, 11, 4, 14);
    b.stamp(null);
    crown(b, c);
  },
};

/** Draw a head, its middle at (0, 0) of the current frame. */
export function drawHead(b: Brush, head: Head, colours: Livery, mood: Mood): void {
  HEADS[head](b, colours, mood);
}


/** The hat on its own, with nobody in it. A hood and a shaved head have nothing to lose. */
const LOOSE: Partial<Record<Head, DrawHead>> = {
  bascinet: HEADS.bascinet, greatHelm: HEADS.greatHelm, cap: softCap, crowned: crown,
  // No light behind the eyes once it is empty.
  winged(b, c, m) { HEADS.winged(b, c, { ...m, blink: true }); b.poly(IRON, 0, 1, -2, 13, -2, 12, 4, 9, 10, 5, 10, 2, 5); b.stamp(null); },
  horned(b, c) { horn(b, 9, 0.75, FAR_BONE); ironDome(b, c); horn(b, -9, -1, BONE); },
};
export const losesHat = (head: Head): boolean => head in LOOSE;
/** Draw that hat, where the head would be. */
export function drawHat(b: Brush, head: Head, colours: Livery, mood: Mood): void { LOOSE[head]?.(b, colours, mood); }
