// src/art/knights/quests/beasts.ts — the monsters. Each stands at (0, 0) facing right, on a sheet of its
// own (Stage.put), so a scene can turn it round. None of them is as bad as it looks.
import type { Brush, Vec } from '../brush';
import { CREAM, GOLD, IRON, LEATHER, SKIN, type Livery, type Ramp } from '../palette';

export const EMBER: Ramp = [0x5e1a26, 0x9c2f2b, 0xd9552f, 0xf58a43, 0xffd08a];
export const MOSS: Ramp = [0x173d3a, 0x22655a, 0x35957a, 0x68c496, 0xc0efc0];
export const DUSK: Ramp = [0x2a2358, 0x463a8c, 0x6a5bc2, 0x9a8de6, 0xd9d2ff];
const BELLY: Ramp = [0xa06a44, 0xd29c5c, 0xf4cf86, 0xffe6ae, 0xfff8dc];
const HORN: Ramp = [0x6d5a52, 0xa8937c, 0xdccaa6, 0xf6ecd0, 0xffffff];
const DARK: Ramp = [0x2a0f1e, 0x2a0f1e, 0x4a1a2c, 0x7a2b3c, 0x7a2b3c];
const INK = 0x191629;

export type Mood = 'calm' | 'cross' | 'startled' | 'happy' | 'asleep';

/** One big eye. The lid does the acting. */
function eye(b: Brush, x: number, y: number, r: number, mood: Mood, lid: Ramp, look: Vec = [1, 0]): void {
  if (mood === 'asleep' || mood === 'happy') {
    const up = mood === 'happy' ? -1 : 1;
    b.line(INK, x - r, y, x - r * 0.5, y + r * 0.6 * up, x + r * 0.5, y + r * 0.6 * up, x + r, y); b.stamp(null); return;
  }
  b.ball([0xe8d9a8, 0xfff3c8, 0xffffff, 0xffffff, 0xffffff], x, y, r); b.stamp();
  b.ball([INK, INK, INK, INK, INK], x + look[0], y + look[1], mood === 'startled' ? r * 0.32 : r * 0.56); b.dot(0xffffff, x + look[0] - 1, y + look[1] - 1); b.stamp(null);
  if (mood === 'cross') { b.poly(lid, 1, x - r - 1, y - r - 1, x + r + 1, y - r - 1, x + r + 1, y, x - r - 1, y - r * 0.7); b.stamp(lid[0]); }
}

export interface DragonLook { skin: Ramp; size: number; mood: Mood; dress?: 'veil' | 'tie'; /** Breathing out. */ puff?: boolean }
/** A dragon sitting up like a dog. At size 1 it is about 75 tall. */
export function dragon(b: Brush, { skin, size: k, mood, dress, puff }: DragonLook): void {
  const q = (...v: number[]): number[] => v.map((n) => n * k), v = (x: number, y: number): Vec => [x * k, y * k];
  // Far wing, tail, near wing, then the front of it.
  b.poly(skin, 1, ...q(-2, -38, -4, -76, -14, -68, -24, -72, -28, -58, -18, -40)); b.stamp();
  b.limb(skin, v(-12, -8), v(-32, -4), 7 * k, 4.4 * k); b.limb(skin, v(-32, -4), v(-44, -14), 4.4 * k, 2 * k); b.poly(skin, 3, ...q(-40, -14, -50, -14, -47, -25, -40, -20)); b.stamp();
  b.poly(skin, (x, y) => (Math.floor((x * 0.9 - y * 0.5) / (7 * k)) % 2 ? 2 : 1), ...q(-6, -34, -26, -70, -34, -60, -46, -60, -46, -48, -54, -42, -42, -34, -34, -26, -16, -22)); b.stamp();
  b.limb(HORN, v(-6, -34), v(-26, -68), 1.6 * k, 1.1 * k); b.stamp();
  for (const [x, y] of [[-13, -34], [-4, -45], [2, -58]] as const) b.poly(HORN, 2, ...q(x - 5, y + 3, x - 7, y - 6, x + 3, y - 3));
  b.stamp();
  b.limb(skin, v(2, -30), v(9, -52), 12 * k, 8 * k); b.ball(skin, 0, -20 * k, 18 * k, 20 * k); b.stamp();
  b.ball(BELLY, 8 * k, -18 * k, 10 * k, 15 * k); b.limb(BELLY, v(10, -30), v(14, -46), 6 * k, 4 * k); b.stamp(BELLY[1]);
  for (let y = -8; y > -34; y -= 5) b.line(BELLY[1], ...q(1, y, 8, y + 1.5, 16, y));
  b.stamp(null);
  b.ball(skin, -5 * k, -9 * k, 13 * k, 10 * k); b.limb(skin, v(-2, -3), v(12, -2.4), 4 * k, 3.4 * k); b.stamp();
  b.limb(skin, v(6, -29), v(16, -20), 4 * k, 3 * k); b.stamp();
  // Head.
  b.limb(HORN, v(5, -66), v(-3, -77), 2.6 * k, 1.1 * k); b.stamp();
  const open = mood === 'startled' || puff;
  if (open) { b.ball(DARK, 24 * k, -48 * k, 8 * k, 6 * k); b.ball(skin, 21 * k, -44.5 * k, 9 * k, 3.6 * k); b.stamp(); }
  b.ball(skin, 13 * k, -58 * k, 12.4 * k, 11 * k); b.ball(skin, 25 * k, -54.5 * k, 9.4 * k, 6.4 * k); b.stamp();
  b.limb(HORN, v(12, -68), v(8, -80), 2.8 * k, 1.1 * k); b.stamp();
  if (!open) { b.line(skin[0], ...q(16, -50, 24, -49, 32, mood === 'cross' ? -48 : -52)); b.stamp(null); b.poly(HORN, 3, ...q(27, -50, 30, -50, 28.5, -46)); b.stamp(); }
  b.ball([skin[0], skin[0], skin[0], skin[0], skin[0]], 31 * k, -57 * k, 1.5 * k); b.stamp(null);
  eye(b, 15 * k, -60 * k, 5 * k, mood, skin, [1.6 * k, 0.6 * k]);
  if (dress === 'veil') {
    b.poly(CREAM, (x) => (Math.floor(x / 3) % 2 ? 3 : 4), ...q(8, -72, -2, -70, -14, -52, -20, -26, -12, -28, -6, -24, 0, -48, 6, -62)); b.stamp(CREAM[1]);
    for (const [x, y] of [[2, -72], [8, -74], [14, -72]] as const) b.ball([0xa33a5c, 0xd85f86, 0xf58fae, 0xffc2d4, 0xffffff], x * k, y * k, 3 * k);
    b.stamp();
  }
  if (dress === 'tie') { b.poly(IRON, 1, ...q(14, -40, 4, -45, 4, -34)); b.poly(IRON, 1, ...q(14, -40, 24, -45, 24, -34)); b.ball(IRON, 14 * k, -40 * k, 2.4 * k); b.stamp(); }
}

const FIRE: Ramp = [0xd8432b, 0xf07a2c, 0xffb03a, 0xffdc6a, 0xfffbd8];
/** Fire going right from (0, 0), `long` pixels of it. */
export function flame(b: Brush, long: number, wide: number): void {
  for (const [r, t] of [[1, 0], [0.72, 2], [0.42, 4]] as const) {
    const w = wide * r, l = long * (0.6 + r * 0.4);
    b.poly(FIRE, t as 0 | 2 | 4, 0, -2, l * 0.3, -w * 0.7, l * 0.42, -w * 0.45, l * 0.62, -w, l * 0.72, -w * 0.6, l, -w * 0.55, l * 0.86, 0, l * 0.98, w * 0.5, l * 0.66, w * 0.5, l * 0.5, w * 0.95, l * 0.3, w * 0.5, 0, 2);
    b.stamp(r === 1 ? 0x8a2320 : null);
  }
}

/** The lake's landlord, from the waterline up. Rent is due. */
export function serpent(b: Brush, mood: Mood, nod = 0, tilt = 0): void {
  const fin = (x: number, y: number, r: number): void => { b.poly(EMBER, 2, x - r, y + 3, x - r * 0.4, y - r, x + r, y + 2); };
  // Coils behind, then the neck, up and over.
  for (const [x, r] of [[-66, 12], [-38, 16]] as const) { fin(x, -r * 1.35, 9); b.stamp(); b.limb(MOSS, [x - r, 2], [x - r * 0.5, -r], 8); b.limb(MOSS, [x - r * 0.5, -r], [x + r * 0.5, -r], 8); b.limb(MOSS, [x + r * 0.5, -r], [x + r, 2], 8); b.stamp(); }
  for (const [x, y] of [[-13, -22], [-15, -44], [-10, -66]] as const) fin(x, y, 9);
  b.stamp();
  const neck: Vec[] = [[4, 4], [-3, -20], [-4, -44], [4, -66], [16, -78]];
  for (let i = 0; i + 1 < neck.length; i++) b.limb(MOSS, neck[i]!, neck[i + 1]!, 13 - i * 0.8, 12.2 - i * 0.8);
  b.stamp();
  for (let y = -2; y > -66; y -= 7) b.poly(BELLY, 2, 3 + Math.max(0, -y - 44) * 0.35, y, 12 + Math.max(0, -y - 44) * 0.4, y - 1, 12 + Math.max(0, -y - 44) * 0.45, y - 5, 3 + Math.max(0, -y - 44) * 0.4, y - 5);
  b.stamp(BELLY[0]);
  // Swivel at the top of the neck. The hat follows a fraction later.
  b.at(16, -78, nod, () => b.at(-16, 78, 0, () => {
    if (mood === 'startled') { b.ball(DARK, 34, -72, 9, 6); b.ball(MOSS, 32, -68, 10, 4); b.stamp(); }
    b.ball(MOSS, 18, -82, 15, 13); b.ball(MOSS, 34, -78, 12, 7.6); b.stamp();
    if (mood !== 'startled') { b.line(MOSS[0], 24, -73, 34, -72, 44, mood === 'cross' ? -71 : -76); b.stamp(null); }
    b.dot(MOSS[0], 42, -81); b.dot(MOSS[0], 43, -81); b.stamp(null);
    eye(b, 21, -85, 6, mood, MOSS, [2, 1]);
    // A monocle and a hat, so everyone knows who owns the place.
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; b.dot(GOLD[3], 21 + Math.cos(a) * 8, -85 + Math.sin(a) * 8); }
    b.line(GOLD[2], 14, -80, 10, -70); b.stamp(null);
    b.at(12, -94, -8 + tilt, () => { b.poly(IRON, (x) => (x < -3 ? 2 : 1), -9, 0, -10, -17, 10, -17, 9, 0); b.stamp(); b.poly(EMBER, 2, -9, -1, -9, -5, 9, -5, 9, -1); b.stamp(null); b.poly(IRON, 2, -15, -1, 15, -1, 15, 2, -15, 2); b.stamp(); });
  }));
}

const HIDE: Ramp = [0x5a3d2c, 0x8a5f3c, 0xb98650, 0xdcae72, 0xf6d9a4];
/** A giant's head, side-on, resting. `awake` lifts the lid. (0, 0) is the back of the neck, on the ground. */
export function giantHead(b: Brush, mood: Mood): void {
  b.ball([0x4a2a22, 0x7a3f28, 0xa85a30, 0xcf8042, 0xf0b26a], 4, -26, 32, 27); b.stamp();
  b.ball(SKIN, 12, -28, 29, 27); b.stamp();
  b.ball(SKIN, 40, -30, 11, 9); b.stamp(); b.ball(SKIN, -6, -24, 7, 9); b.stamp(); b.ball([SKIN[0], SKIN[1], SKIN[1], SKIN[1], SKIN[1]], -5, -24, 3, 5); b.stamp(null);
  // Beard, and a mouth in it.
  const red: Ramp = [0x4a2a22, 0x7a3f28, 0xa85a30, 0xcf8042, 0xf0b26a];
  for (const [x, y, r] of [[2, -8, 11], [16, -6, 13], [30, -10, 11], [22, -16, 10]] as const) b.ball(red, x, y, r, r * 0.86);
  b.stamp();
  if (mood === 'asleep') b.ball(DARK, 32, -18, 5, 4); else if (mood === 'startled') b.ball(DARK, 32, -17, 5, 6); else b.line(DARK[0], 24, -18, 30, -15, 37, -18);
  b.stamp(mood === 'happy' ? null : INK);
  eye(b, 26, -38, 5.4, mood, SKIN, [1.5, 0]); b.limb(red, [19, -47], [32, -46], 2.4, 1.8); b.stamp();
}
export const GIANT_HIDE = HIDE;

const SCALE: Ramp = [0x2f3b1c, 0x55682a, 0x86a03a, 0xb9cf5c, 0xeef3a4];
const COMB: Ramp = [0x6b1626, 0xa52434, 0xdd3f43, 0xff7468, 0xffc0a8];
/** Half rooster, half lizard, and in a towel. */
export function basilisk(b: Brush, mood: Mood): void {
  b.limb(SCALE, [-14, -12], [-34, -5], 9, 6); b.limb(SCALE, [-34, -5], [-52, -9], 6, 3); b.limb(SCALE, [-52, -9], [-60, -20], 3, 1); b.stamp();
  for (const x of [-10, 10]) { b.limb(GOLD, [x, -10], [x + 3, 0], 2.4, 1.8); b.limb(GOLD, [x + 2, -1], [x + 11, -0.6], 1.8, 1); b.stamp(); }
  b.ball(SCALE, 0, -26, 22, 20); b.limb(SCALE, [8, -32], [14, -58], 13, 9); b.stamp();
  for (let i = 0; i < 16; i++) { const x = -14 + (i % 6) * 5, y = -34 + Math.floor(i / 6) * 7; b.line(SCALE[i % 2 ? 1 : 3], x, y, x + 2, y + 2, x + 4, y); }
  b.stamp(null);
  b.poly(COMB, 2, -8, -32, -28, -48, -26, -36, -34, -34, -24, -26, -28, -20, -10, -18); b.stamp();
  // A ruff of feathers, then the head.
  for (let i = 0; i < 6; i++) b.poly(CREAM, i % 2 ? 2 : 3, 2 + i * 4, -50, 7 + i * 4, -50, 3 + i * 4.4, -38 - (i % 2) * 3);
  b.stamp();
  for (const [x, y, r] of [[4, -74, 5], [11, -79, 6], [19, -77, 5]] as const) b.ball(COMB, x, y, r, r * 1.2);
  b.stamp(); b.ball(SCALE, 14, -64, 13, 12); b.stamp();
  if (mood === 'startled') { b.poly(GOLD, 2, 23, -68, 42, -66, 25, -61); b.poly(GOLD, 1, 24, -60, 38, -53, 22, -54); } else b.poly(GOLD, (_x, y) => (y < -62 ? 3 : 1), 23, -69, 42, -60, 24, -56);
  b.stamp(); b.ball(COMB, 23, -51, 3.4, 6); b.stamp();
  eye(b, 17, -66, 5.6, mood, SCALE, [2, 0.4]);
}

/** A soldier's worst nightmare, 13 pixels tall at size 1. */
const GOOSE = ['......kkk...', '.....kwwwk..', '.....kwkwoo.', '.....kwwkoo.', '......kwk...', '......kwk...', 'k....kwwk...', 'kwkkkwwwwk..', 'kwwwwwwwwk..', '.kwswwwwwk..', '..kssswwk...', '...kkkkk....', '....o.o.....'];
const HONK = ['.........kk.', '......kkkwok', '.....kwwwkoo', '.....kwkwk..', '.....kwwkoo.', '......kwk...', 'kk...kwwk...', 'kwkkkwwwwk..', 'kwwwwwwwwk..', '.kwswwwwwk..', '..kssswwk...', '...kkkkk....', '....o.o.....'];
export function goose(b: Brush, x: number, y: number, honk: boolean, left: boolean, scarf?: Livery): void {
  const rows = (honk ? HONK : GOOSE).map((r) => (left ? [...r].reverse().join('') : r));
  b.grid(scarf ? rows.map((r, j) => (j >= 4 && j <= 6 ? r.replace(/w/g, 'c') : r)) : rows, { k: INK, w: 0xffffff, s: 0xc9cfdd, o: 0xf39a35, ...(scarf ? { c: scarf.cloth[3] } : {}) }, x, y - 6); b.stamp(null);
}

const TROLL: Ramp = [0x2f3a44, 0x4b5f62, 0x71897f, 0x9db39a, 0xd4dfbd];
/** A paid-up member of the guild. `arms`: down by its sides, or up and waving. */
export function troll(b: Brush, mood: Mood, arms: 'down' | 'up'): void {
  const hair = MOSS;
  for (const x of [-9, 9]) { b.limb(TROLL, [x, -14], [x, -4], 7, 6); b.limb(TROLL, [x, -3], [x + 7, -2.6], 4.4, 3.4); b.stamp(); }
  b.limb(TROLL, [15, -44], arms === 'up' ? [26, -72] : [24, -16], 7, 6); b.ball(TROLL, arms === 'up' ? 27 : 25, arms === 'up' ? -76 : -11, 7); b.stamp();
  b.ball(TROLL, 0, -32, 20, 22); b.stamp(); b.ball(TROLL, 3, -26, 13, 13, 0, 0.2); b.stamp(null);
  b.poly(LEATHER, (x) => (x < 0 ? 3 : 1), -18, -20, 18, -20, 16, -5, 9, -9, 3, -4, -4, -9, -10, -4, -17, -7); b.stamp();
  b.ball(TROLL, 3, -58, 15, 14); b.stamp(); b.ball(TROLL, -10, -58, 5, 7); b.stamp();
  for (const [x, y] of [[-10, -68], [-4, -73], [4, -75], [11, -71]] as const) b.limb(hair, [x * 0.8, y + 5], [x * 1.3, y - 5], 4, 1.6);
  b.stamp(); b.ball(TROLL, 19, -56, 6.5, 5.4, 0, 0.15); b.stamp();
  eye(b, 7, -62, 5.2, mood === 'happy' ? 'calm' : mood, TROLL, [1.6, 0.4]);
  if (mood === 'happy') { b.poly(DARK, 2, 1, -52, 17, -50, 12, -44, 5, -45); b.stamp(); } else { b.line(TROLL[0], 4, -46, 10, -49, 17, -47); b.stamp(null); }
  for (const x of [5, 12]) b.poly(HORN, 3, x - 1.5, -46, x + 1.5, -46, x, -51);
  b.stamp();
  b.limb(TROLL, [-15, -44], arms === 'up' ? [-25, -72] : [-21, -17], 7, 6); b.ball(TROLL, arms === 'up' ? -26 : -21, arms === 'up' ? -76 : -11, 7); b.stamp();
}

const BONE: Ramp = [0x6f6880, 0xb3a9ae, 0xe8dfcf, 0xfbf6e6, 0xffffff];
/** One of the previous owners. */
export function skeleton(b: Brush, arms: 'down' | 'up' | 'wave'): void {
  for (const x of [-4, 4]) { b.limb(BONE, [x, -16], [x * 1.2, -2], 1.5); b.limb(BONE, [x * 1.2, -1.4], [x * 1.2 + 4, -1.4], 1.5); b.ball(BONE, x * 1.1, -9, 2); }
  b.ball(BONE, 0, -17, 6, 3); b.stamp(); b.limb(BONE, [0, -18], [0, -34], 1.4); b.stamp();
  for (const y of [-31, -27, -23]) b.limb(BONE, [-6, y], [6, y], 1.2);
  b.stamp();
  const hands: readonly (readonly [Vec, Vec])[] = arms === 'up' ? [[[-10, -40], [-7, -53]], [[10, -40], [7, -53]]] : [[[-10, -25], [-9, -16]], arms === 'wave' ? [[11, -38], [14, -50]] : [[10, -25], [13, -17]]];
  hands.forEach(([elbow, hand], i) => { b.limb(BONE, [i ? 6 : -6, -32], elbow, 1.4); b.limb(BONE, elbow, hand, 1.4); b.ball(BONE, hand[0], hand[1], 2); b.stamp(); });
  b.ball(BONE, 1, -44, 9.4, 8.6); b.limb(BONE, [-2, -36], [6, -36], 3); b.stamp();
  for (const x of [-2, 6]) b.ball(DARK, x, -44, 2.4, 3); b.dot(DARK[0], 2, -40); for (const x of [-3, 0, 3, 6]) b.line(BONE[0], x, -37, x, -35);
  b.stamp(null); for (const x of [-2, 6]) b.dot(0x9fe8ff, x, -44); b.stamp(null);
}

const SHADE: Ramp = [0x4a6c9c, 0x7ba1c9, 0xaed0e6, 0xd8eef6, 0xffffff];
/** Late for a wedding, by two hundred years. Paint with Stage.put's `alpha`. */
export function ghost(b: Brush, who: 'lady' | 'groom', mood: Mood): void {
  const lady = who === 'lady', w = lady ? 15 : 11;
  b.poly(SHADE, (x) => (Math.floor(x / 4) % 3 === 0 ? 1 : x < 2 ? 3 : 2), -7, -44, 7, -44, w, -18, w + 3, -6, w - 4, -9, w - 8, -2, 0, -8, -w + 5, -1, -w + 1, -8, -w - 5, -3, -w, -18); b.stamp(SHADE[0]);
  b.limb(SHADE, [5, -38], [17, -30], 3.4, 2.6); b.stamp(SHADE[0]);
  b.ball(SHADE, 1, -53, 10, 10); b.stamp(SHADE[0]);
  if (lady) { b.poly(SHADE, 3, 4, -65, -8, -64, -14, -48, -17, -20, -10, -24, -7, -46, -4, -56); b.stamp(SHADE[0]); for (const x of [-3, 2, 7]) b.ball(CREAM, x, -63, 2.6); b.stamp(SHADE[0]); }
  else { b.poly(SHADE, 0, -7, -61, -6, -76, 8, -76, 9, -61); b.stamp(SHADE[0]); b.poly(SHADE, 1, -12, -62, 14, -62, 14, -59, -12, -59); b.stamp(SHADE[0]); b.poly(SHADE, 0, -1, -42, -1, -36, 9, -42, 9, -36); b.stamp(null); }
  for (const x of [1, 7]) if (mood === 'happy') b.line(0x20335c, x - 2, -53, x, -55, x + 2, -53); else { b.ball([0x20335c, 0x20335c, 0x20335c, 0x20335c, 0x20335c], x, -53, 1.6, 2.6); if (mood === 'cross') b.line(0x20335c, x - 3, x < 4 ? -59 : -56, x + 2, x < 4 ? -56 : -59); }
  if (mood === 'happy') b.line(0x20335c, 1, -48, 4, -46, 7, -48); else b.ball([0x20335c, 0x20335c, 0x20335c, 0x20335c, 0x20335c], 4, -47, 2, mood === 'cross' ? 3.4 : 2);
  b.stamp(null);
}

const PLUME: Ramp = [0x4d3626, 0x7f5a35, 0xb88746, 0xdfb566, 0xf8e3a4];
/** Eagle in front, lion behind, and somebody else's hat. */
export function griffin(b: Brush, mood: Mood, spread: boolean, hat: boolean): void {
  b.limb(HIDE, [-24, -24], [-38, -34], 2.4, 2); b.limb(HIDE, [-38, -34], [-36, -48], 2, 1.6); b.ball(LEATHER, -36, -50, 4.6); b.stamp();
  const wing = (dx: number, tone: 1 | 2): void => {
    if (spread) {
      // One arm of a wing, with the long feathers fanned out behind it.
      for (let i = 6; i >= 0; i--) { const a = (-104 - i * 13) * (Math.PI / 180), l = 54 - i * 3.4, x = dx + Math.cos(a) * l, y = -36 + Math.sin(a) * l; b.poly(PLUME, tone === 1 ? 1 : i % 2 ? 2 : 3, dx, -40, dx + 4, -32, x + 5, y + 5, x - 1, y - 2, x - 5, y + 4); b.stamp(PLUME[0]); }
      b.limb(PLUME, [dx + 1, -36], [dx - 8, -66], 6, 3, tone === 1 ? -0.4 : 0); b.limb(PLUME, [dx, -36], [dx - 18, -40], 6, 4, tone === 1 ? -0.4 : 0); b.stamp(PLUME[0]);
    }
    else for (let i = 0; i < 4; i++) { b.limb(PLUME, [dx, -38 + i * 3], [dx - 26 + i * 4, -26 + i * 5], 6, 3); b.stamp(); }
  };
  if (spread) wing(4, 1);
  for (const x of [-20, -8]) { b.limb(HIDE, [x, -14], [x + 1, -3], 5, 3.6); b.limb(HIDE, [x, -2.6], [x + 7, -2.4], 3, 2.4); b.stamp(); }
  b.ball(HIDE, -10, -24, 19, 13); b.stamp();
  for (const x of [6, 14]) { b.limb(GOLD, [x, -16], [x + 2, -3], 3.4, 2.4); b.stamp(); for (const t of [0, 4, 8]) b.limb(GOLD, [x + 1, -2.4], [x + t + 2, -1.4], 1.6, 1); b.stamp(); }
  b.ball(PLUME, 8, -30, 14, 16); b.stamp();
  for (let i = 0; i < 12; i++) { const x = 0 + (i % 4) * 5, y = -36 + Math.floor(i / 4) * 6; b.line(PLUME[i % 2 ? 1 : 4], x, y, x + 2, y + 3, x + 4, y); }
  b.stamp(null);
  wing(-2, 2);
  b.poly(CREAM, 2, 2, -54, -7, -64, 6, -62); b.ball(CREAM, 14, -52, 12.6, 11.6); b.stamp();
  if (mood === 'cross' || mood === 'startled') { b.poly(GOLD, 2, 23, -57, 37, -52, 34, -48, 24, -50); b.poly(GOLD, 1, 24, -48, 32, -43, 23, -44); } else b.poly(GOLD, (_x, y) => (y < -50 ? 3 : 1), 23, -57, 35, -52, 36, -45, 31, -48, 23, -46);
  b.stamp(); eye(b, 18, -54, 4.6, mood, CREAM, [1.4, 0.4]);
  if (hat) millersHat(b, 11, -62);
}
export function millersHat(b: Brush, x: number, y: number): void {
  b.ball(CREAM, x, y - 7, 9, 7); b.stamp(); b.poly(CREAM, 2, x - 9, y, x + 9, y, x + 9, y - 5, x - 9, y - 5); b.stamp(); b.line(0x5f8fd0, x - 8, y - 3, x + 8, y - 3); b.stamp(null);
}
