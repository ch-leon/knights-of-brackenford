// src/art/knights/people/portrait.ts — a hired knight's portrait: head and shoulders on parchment,
// the size and framing of the eight on the chibi sheet, painted from the same Look as their sprite.
import type { PixelBuffer } from '../../pixel';
import { Brush, type Vec } from '../brush';
import { drawEmblem } from '../gear';
import { CREAM, FUR, GOLD, IRON, LEATHER, STEEL, WOOD, livery, type HouseId, type Livery, type Ramp } from '../palette';
import type { Look } from '../roster';
import { Easel, EDGE, type Shade } from './easel';
import { CLOSED, HAIR_TONES, HAIR_UNDER, HANGS, IRIS_TONES, METAL_TONES, SHAVEN, type Face } from './face';
import { behindHat, frontHat } from './hats';
import { telltalesOf } from './telltales';
import { paintTelltales } from './telltalesLarge';
import { BRUISE, complexion, largeBandage, largeTrimmings } from './temper';

/** The middle of the picture. Portraits look straight out, so most parts come in pairs about it. */
export const CX = 36;
export interface Sitter { e: Easel; look: Look; face: Face; skin: Ramp; hair: Ramp; metal: Ramp; c: Livery }

/** Lit from the left, falling into shadow on the right and underneath. */
const lit = (base: number, foot = 99): Shade => (x, y) => base + Math.max(0, CX - x) * 0.025 - Math.max(0, x - CX - 5) * 0.09 - Math.max(0, y - foot) * 0.14;
const locks = (base: number, wave = 1.1): Shade => (x, y) => base + (CX - x) * 0.05 + Math.sin(x * wave + y * 0.22) * 0.55 - Math.max(0, y - 20) * 0.015;
/** Mirror a list of (offset from the middle, y) pairs into the right-hand and left-hand shapes. */
export const both = (v: readonly number[], paint: (pts: number[]) => void, between?: () => void): void => {
  for (const s of [1, -1]) { paint(v.map((n, i) => (i % 2 ? n : CX + n * s))); between?.(); }
};

function parchment(e: Easel): void {
  const paper: Ramp = [0x8f7654, 0xb99c74, 0xd6bf9e, 0xe6d3b3, 0xf1e3c8];
  e.shape(paper, (x, y) => 2.9 - (((x - 36) / 36) ** 2 + ((y - 34) / 36) ** 2) * 0.75 + Math.sin(x * 0.9 + y * 2.3) * Math.sin(y * 0.7 - x * 0.31) * 0.14, [0, 0, 72, 0, 72, 72, 0, 72], false);
  // The sheet's cards have an inked corner, and the crop keeps the inside of it.
  both([36, 0, 27, 0, 30, 2.4, 33.4, 2.6, 33.6, 6, 36, 9], (p) => e.shape(paper, 1, p, false)); e.stamp(null);
}

/** Whatever they fight with, over the right shoulder. */
function prop({ e, look }: Sitter): void {
  const blade = (from: Vec, to: Vec, w: number): void => {
    const dx = to[0] - from[0], dy = to[1] - from[1], n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n;
    e.shape(STEEL, (x, y) => ((x - from[0]) * uy - (y - from[1]) * ux > 0 ? 3.4 : 1.8), [
      from[0] - uy * w, from[1] + ux * w, to[0] - uy * w - ux * 4, to[1] + ux * w - uy * 4, to[0], to[1], to[0] + uy * w - ux * 4, to[1] - ux * w - uy * 4, from[0] + uy * w, from[1] - ux * w], false);
    e.stamp();
  };
  if (look.quiver) {
    for (const [x, y] of [[8, 34], [12, 31], [16, 33]] as const) {
      e.limb(WOOD, [x + 8, y + 22], [x, y], 0.8); e.stamp();
      e.shape(CREAM, 3, [x - 2.4, y - 1, x + 0.4, y - 3.4, x + 4, y + 5, x + 1, y + 6.6], false); e.stamp(); e.stroke(CREAM[1], 0.6, x - 0.6, y - 1.4, x + 2.4, y + 5.4); e.stamp(null);
    }
    e.limb(LEATHER, [14, 46], [24, 70], 6.5); e.stamp();
  }
  if (look.unarmed) return;
  switch (look.weapon) {
    case 'axe':
      e.limb(WOOD, [55, 70], [64, 24], 1.7); e.stamp();
      e.shape(STEEL, (x, y) => (x > 67 ? 3.8 : y > 38 ? 1.6 : 2.6), [62, 27, 67, 23, 72, 21, 74, 32, 71, 43, 65, 37, 60.5, 37]); e.stamp(); return;
    case 'mace':
      e.limb(WOOD, [56, 70], [62, 34], 1.7); e.stamp();
      for (const [dx, dy] of [[-6, -1], [-3.6, -6], [1.4, -7], [5.6, -3.5], [5.6, 2.6], [-4.6, 4]] as const) e.shape(STEEL, 2.6, [63 + dx * 1.45, 27 + dy * 1.45, 63 - dy * 0.42, 27 + dx * 0.42, 63 + dy * 0.42, 27 - dx * 0.42], false);
      e.stamp(); e.ball(STEEL, 63, 27, 5.4); e.stamp(IRON[1], 0.5); e.ball(GOLD, 61.4, 35.4, 2.2, 1.4); e.stamp(); return;
    case 'dagger': blade([59, 56], [66, 30], 2.4); return;
    default: {
      // A sword slung on the back: pommel, grip and guard above the shoulder.
      const wide = look.weapon === 'broadsword' ? 7 : look.weapon === 'longsword' ? 6 : 4.6;
      blade([58, 48], [50, 72], 3);
      e.limb(LEATHER, [58.6, 46], [62.4, 34], 1.5); e.stamp(); for (let i = 0; i < 4; i++) e.stroke(LEATHER[0], 0.6, 58 + i, 43 - i * 2.8, 61 + i * 0.9, 43 - i * 2.8);
      e.stamp(null); e.ball(GOLD, 63, 32, 2.6); e.stamp(); e.limb(GOLD, [58 - wide, 45], [58 + wide, 48.6], 1.5); e.stamp();
    }
  }
}

function backHair({ e, face, hair }: Sitter): void {
  if (face.hair === 'long') { both([6, 20, 17, 20, 21, 34, 22, 50, 24, 62, 15, 66, 8, 58], (p) => e.shape(hair, locks(1.5), p)); e.stamp(); }
  if (face.hair === 'bob') { both([6, 20, 18, 20, 20.5, 34, 20, 47, 14, 51, 8, 48], (p) => e.shape(hair, locks(1.4), p)); e.stamp(); }
}

/** Two plaits brought forward over the shoulders, so they go on after the armour. */
function plaits({ e, hair }: Sitter): void {
  for (const s of [1, -1]) {
    for (let i = 0; i < 5; i++) { e.ball(hair, CX + s * (17.5 + Math.sin(i * 0.8) * 1.4), 43 + i * 5, 4.1 - i * 0.28, 3.5, s < 0 ? 0.1 : -0.35); e.stamp(EDGE, 0.7); }
    e.limb(GOLD, [CX + s * 18.6 - 2, 65], [CX + s * 18.6 + 2, 65], 1.3); e.stamp();
  }
}

function emblem(e: Easel, look: Look, c: Livery, x: number, y: number, size: number): void {
  const b = new Brush(7, 7, 3.5, 3.5);
  drawEmblem(b, look.emblem, c, 0, 0); b.stamp(null);
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) {
    const k = (j * 7 + i) * 4, d = b.out.data;
    if (!d[k + 3]) continue;
    const at = [x + (i - 3.5) * size, y + (j - 3.5) * size] as const;
    const flat = (d[k]! << 16) | (d[k + 1]! << 8) | d[k + 2]!;
    e.shape([flat, flat, flat, flat, flat], 2, [at[0], at[1], at[0] + size, at[1], at[0] + size, at[1] + size, at[0], at[1] + size], false);
  }
  e.stamp(null);
}

function bust(s: Sitter): void {
  const { e, look, skin, metal, c } = s, coat = look.creamSurcoat ? CREAM : c.cloth, light = look.head === 'hood' || look.head === 'cap';
  const w = look.build === 'heavy' ? 34 : look.build === 'balanced' ? 31 : 27.5;
  if (look.cape) { both([8, 52, w - 6, 53, w + 3, 60, w + 6, 74, 6, 74], (p) => e.shape(c.cloth, (x, y) => 1.7 + Math.sin(x * 0.75 + y * 0.1) * 0.7, p)); e.stamp(); }
  // Shoulders and chest.
  e.shape(look.robe ? c.cloth : light ? LEATHER : metal, lit(2.3, 62), [CX - w, 76, CX - w + 1, 64, CX - w + 9, 57, CX - 8, 53.5, CX + 8, 53.5, CX + w - 9, 57, CX + w - 1, 64, CX + w, 76]); e.stamp();
  if (!look.robe) {
    e.shape(coat, lit(2.5, 66), [CX - 14, 76, CX - 15, 62, CX - 10, 56, CX + 10, 56, CX + 15, 62, CX + 14, 76], false); e.stamp(c.trim[1], 1.1);
    emblem(e, look, look.creamSurcoat ? { cloth: c.cloth, trim: c.cloth } : c, CX, 67.6, 1.7);
  }
  // Neck.
  e.limb(skin, [CX, 44], [CX, 55], 7.4, 8, -0.5); e.stamp();
  if (look.robe) {
    // A cowl lying in folds, and the house's device on a chain.
    both([0, 58, 8, 52, 15, 48.5, 20, 53, 19, 60, 8, 66, 0, 67], (p) => e.shape(c.cloth, (x, y) => 2.6 + Math.sin((y - Math.abs(x - CX) * 0.4) * 0.9) * 0.8 - Math.max(0, x - CX) * 0.03, p)); e.stamp();
    e.stroke(GOLD[1], 0.9, CX - 9, 64, CX, 68.4, CX + 9, 64); emblem(e, look, { ...c, trim: GOLD }, CX, 69, 1.2);
  } else if (light) {
    if (look.head === 'cap') both([0, 60, 3, 56, 9, 51, 13, 53, 11, 60, 4, 64], (p) => { e.shape(CREAM, lit(2.6), p); }, () => e.stamp());
    else { both([0, 57, 10, 50, 19, 53, 27, 60, 29, 67, 12, 66, 0, 70], (p) => e.shape(c.cloth, lit(2.5, 58), p)); e.stamp(); both([0, 69, 12, 65, 28, 66], (p) => e.stroke(c.trim[2], 0.9, ...p)); e.stamp(null); e.ball(GOLD, CX, 60, 2.6); e.stamp(); }
  } else {
    // Mail at the throat under a steel collar.
    e.shape(metal, (x, y) => ((Math.floor(x * 0.9) + Math.floor(y * 0.9)) % 2 ? 1.1 : 2.3), [CX - 12, 52, CX, 49.5, CX + 12, 52, CX + 14, 58, CX, 61, CX - 14, 58]); e.stamp();
    e.shape(metal, lit(2.9), [CX - 15, 55.5, CX - 12, 54.6, CX, 58.6, CX + 12, 54.6, CX + 15, 55.5, CX + 14, 60, CX, 63.4, CX - 14, 60]); e.stamp(); e.stroke(c.trim[3], 0.8, CX - 13, 59, CX, 62.2, CX + 13, 59); e.stamp(null);
  }
  if (look.fur) {
    // Tufts laid in rows from the hem up, each over the one below, then the row's own shadow.
    for (const [y0, count] of [[70, 9], [64, 8], [58.6, 6]] as const) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < count; i++) {
          const out = 7 + (i / count) * (w - 3), x = CX + s * out, y = y0 - 2.6 + (out / w) ** 2 * 8 - (count === 6 ? 2 - out * 0.06 : 0);
          e.limb(FUR, [x, y], [x + s * (1.6 + (i % 3)), y + 6.4 + (i % 2) * 1.8], 3.4, 0.6, (i % 3) * 0.22 - (s > 0 ? 0.45 : 0.1));
        }
      }
      e.stamp(FUR[0], 0.8);
    }
  } else if (!light && !look.robe) {
    const r = look.build === 'heavy' ? 11.5 : look.build === 'balanced' ? 10 : 8.6;
    for (const at of [-1, 1]) {
      e.ball(metal, CX + at * (w - 5), 65, r, r * 0.9, at > 0 ? -0.35 : 0.1); e.stamp();
      e.stroke(c.trim[2], 1.2, CX + at * (w - 5) - r + 2, 68, CX + at * (w - 5), 70, CX + at * (w - 5) + r - 2, 68); e.stamp(null);
    }
  }
  if (look.cape) { for (const at of [-1, 1]) { e.ball(GOLD, CX + at * 15, 59, 2.8); e.stamp(); } }
}

/** Jaw by build: broad, square, narrow or round. Points run from the temple to the chin. */
const JAWS: Readonly<Record<Look['build'], readonly number[]>> = {
  heavy: [15, 24, 15.6, 34, 12.8, 44, 6.6, 49.6], balanced: [14.6, 24, 14.8, 34, 11, 43.6, 5.4, 49.4],
  nimble: [14, 24, 13.8, 33.6, 9.4, 43.4, 4, 49.6], compact: [15, 24, 15.8, 35, 11.8, 44.4, 5.4, 48.2],
};

function skull({ e, look, face, skin }: Sitter): void {
  const jaw = JAWS[look.build], pts = [CX, 11, CX + 9, 13];
  for (let i = 0; i < jaw.length; i += 2) pts.push(CX + jaw[i]!, jaw[i + 1]!);
  pts.push(CX, jaw[jaw.length - 1]! + 0.8);
  for (let i = jaw.length - 2; i >= 0; i -= 2) pts.push(CX - jaw[i]!, jaw[i + 1]!);
  pts.push(CX - 9, 13);
  for (const s of [1, -1]) { e.ball(skin, CX + s * 15.6, 34, 3.2, 4.6, s > 0 ? -0.5 : 0); e.stamp(); e.dot(skin[1], CX + s * 15.8, 34.6, 1.1, 2); e.stamp(null); }
  e.shape(skin, lit(2.55, 45), pts); e.stamp();
  // Warm cheeks, and a shadow down the turned side.
  for (const s of [1, -1]) e.dot(skin[1], CX + s * 9, 39, 3.6, 2.4);
  e.glaze(0.28);
  if (SHAVEN.has(face.hair)) { e.dot(skin[4], CX - 5, 16.5, 5, 2.4); e.glaze(0.7); }
}

function features({ e, face, skin, hair, c }: Sitter): void {
  const dark = 0x23161f, x = 6.9, y = 32.4, kind = face.temper ?? face.expression, brow = face.hairColour === 'white' || face.hairColour === 'grey' ? hair[1] : hair[0];
  if (face.mark === 'paint') { e.shape(c.cloth, 2.2, [CX - 14.4, 30, CX + 14.4, 30, CX + 14.2, 36, CX - 14.2, 36], false); e.glaze(0.85); }
  const open = { bright: 2.9, stern: 1.9, fierce: 1.8, sleepy: 1.7, wry: 2.2, bruised: 2.1, smug: 1.6, nervous: 3.5, furious: 2 }[kind];
  // Sockets.
  for (const s of [1, -1]) e.dot(skin[1], CX + s * x, y - 1.2, 4.2, 3.4);
  e.glaze(0.35);
  for (const s of [1, -1]) {
    const ex = CX + s * x;
    if (s > 0 && face.mark === 'patch') continue;
    if (s < 0 && kind === 'bruised') {
      // Swollen shut, in three colours.
      e.dot(0x8a7a2e, ex, y + 0.8, 5.6, 4.8); e.glaze(0.4); e.dot(BRUISE, ex, y + 0.2, 4.7, 4); e.glaze(0.75); e.dot(0x432052, ex + 0.6, y - 0.8, 3.2, 2); e.glaze(0.5);
      e.stroke(dark, 1.2, ex - 3.6, y + 0.4, ex, y + 1.4, ex + 3.6, y + 0.2); e.stamp(null); continue;
    }
    e.dot(0xfaf6ee, ex, y, 3.5, open); e.stamp(skin[0], 0.45);
    const iy = kind === 'sleepy' || kind === 'smug' ? y + 0.5 : y, small = kind === 'nervous' ? 0.62 : 1;
    e.dot(IRIS_TONES[face.iris], ex + 0.2, iy, 1.95 * small, Math.min(2.2, open) * small); e.stamp(null); e.dot(dark, ex + 0.2, iy, 0.95 * small, Math.min(1.2, open) * small); e.stamp(null);
    e.dot(0xffffff, ex - 0.6, iy - 0.8, 0.6); e.stamp(null);
    // Upper lid.
    e.stroke(dark, 1.1, ex - 3.7, y - open * 0.35, ex - 1.4, y - open - 0.1, ex + 1.4, y - open - 0.1, ex + 3.7, y - open * 0.35); e.stamp(null);
    if (kind === 'sleepy') { e.stroke(skin[1], 0.8, ex - 3, y + 2.9, ex, y + 3.6, ex + 3, y + 2.9); e.stamp(null); }
  }
  const [inner, outer, thick] = ({ bright: [-5.6, -5.4, 1.5], stern: [-3.4, -4.2, 2], fierce: [-2.6, -5.4, 2.3], sleepy: [-5, -3.8, 1.5], wry: [-4, -4.4, 1.6], bruised: [-5.6, -4, 1.8], smug: [-3.8, -4.4, 1.8], nervous: [-7.4, -4.4, 1.6], furious: [-1.8, -6.4, 2.9] } as const)[kind];
  for (const s of [1, -1]) {
    if (s > 0 && face.mark === 'patch') continue;
    const up = kind === 'wry' && s > 0 ? -2.2 : kind === 'smug' && s > 0 ? -3 : 0;
    e.stroke(brow, thick, CX + s * 3, y + inner + up, CX + s * 7, y + (kind === 'nervous' || kind === 'furious' ? (inner + outer) / 2 : Math.min(inner, outer) - 0.7) + up, CX + s * 11, y + outer + 0.4 + up);
  }
  e.stamp(null);
  if (kind === 'fierce' || kind === 'stern' || kind === 'furious') { e.stroke(skin[1], 0.8, CX - 1.2, 28, CX - 0.8, 30.4); e.stroke(skin[1], 0.8, CX + 1.2, 28, CX + 0.8, 30.4); e.stamp(null); }
  // Nose: lit bridge, shadowed side, nostrils.
  e.stroke(skin[1], 1.2, CX + 1.6, 33, CX + 2.2, 37, CX + 3.4, 39.4); e.glaze(0.75);
  e.stroke(skin[3], 1.5, CX - 0.4, 32, CX - 0.4, 38.6); e.glaze(0.8);
  e.stroke(skin[0], 0.9, CX - 3, 39.8, CX - 1, 40.8, CX + 1.4, 40.8, CX + 3.2, 39.8); e.glaze(0.8);
  if (face.mark === 'freckles') { for (const [fx, fy] of [[-10, 37], [-8, 39], [-6, 37.4], [-11, 40], [6, 37.4], [8, 39], [10, 37], [11, 40], [-2, 36], [2.6, 36.2]]) e.dot(skin[1], CX + fx, fy, 0.7); e.glaze(0.9); }
  if (face.mark === 'scar') { e.stroke(skin[0], 1.8, CX + 11, 26, CX + 8, 34, CX + 9.6, 42); e.glaze(0.5); e.stroke(skin[4], 1, CX + 10.6, 26, CX + 7.6, 34, CX + 9.2, 42); e.stamp(null); }
  if (face.mark === 'plaster') { e.limb(CREAM, [CX - 11.5, 36.6], [CX - 5.5, 39.4], 1.9); e.stamp(skin[0], 0.5); e.dot(CREAM[1], CX - 8.5, 38, 1.1); e.stamp(null); }
  if (face.lined) {
    e.stroke(skin[1], 0.8, CX - 7, 22.4, CX, 21.4, CX + 7, 22.4); e.stroke(skin[1], 0.8, CX - 5, 25, CX, 24.2, CX + 5, 25);
    for (const s of [1, -1]) { e.stroke(skin[1], 0.9, CX + s * 4.4, 40, CX + s * 7, 44.5); e.stroke(skin[1], 0.7, CX + s * 4, 36.2, CX + s * 7.4, 37, CX + s * 10, 36); }
    e.glaze(0.85);
  }
  if (face.mark === 'patch') {
    e.stroke(IRON[0], 1.4, CX - 14, 22, CX + 4, 28.6, CX + 15, 34); e.stamp(null);
    e.shape(IRON, (px, py) => 1.6 - (px - CX - x) * 0.12 - (py - y) * 0.1, [CX + x - 5, y - 4, CX + x + 5, y - 3.4, CX + x + 4.4, y + 2.4, CX + x, y + 5, CX + x - 4.4, y + 2.4]); e.stamp();
  }
}

function mouthAndBeard({ e, face, skin, hair }: Sitter): void {
  const lip = 0x7c3438, my = 44.6;
  const mouth = (): void => {
    switch (face.temper ?? face.expression) {
      case 'smug':
        e.shape(CREAM, 3.2, [CX - 3, my + 1, CX + 2, my + 0.4, CX + 7.4, my - 3, CX + 5.4, my + 1.2, CX + 1, my + 2.6]); e.stamp(lip, 0.8);
        e.stroke(skin[0], 0.9, CX + 8.4, my - 5, CX + 9.4, my - 2.6); e.glaze(0.8); return;
      case 'nervous': e.stroke(lip, 1.2, CX - 5, my + 1.2, CX - 3, my - 0.4, CX - 1, my + 1.2, CX + 1, my - 0.4, CX + 3, my + 1.2, CX + 5, my - 0.4); e.stamp(null); return;
      case 'furious':
        e.shape(CREAM, 3, [CX - 6, my + 0.6, CX - 4, my - 1.8, CX + 4, my - 1.8, CX + 6, my + 0.6, CX + 5.4, my + 2.8, CX - 5.4, my + 2.8], false); e.stamp(0x4a1620, 1);
        for (const x of [-3, 0, 3]) e.stroke(CREAM[0], 0.6, CX + x, my - 1.6, CX + x, my + 2.6); e.stroke(0x4a1620, 0.7, CX - 5.4, my + 0.5, CX + 5.4, my + 0.5); e.stamp(null); return;
      case 'bruised': e.stroke(lip, 1.3, CX - 4.6, my + 1.6, CX - 1.4, my, CX + 2, my + 0.8, CX + 4.8, my + 0.4); e.stamp(null); e.dot(0xb8323a, CX + 4.6, my + 0.8, 1, 1.3); e.stamp(null); return;
      case 'bright':
        e.shape([0x5a1e28, 0x5a1e28, 0x5a1e28, 0x5a1e28, 0x5a1e28], 2, [CX - 5.4, my - 1, CX, my - 0.3, CX + 5.4, my - 1, CX + 3.4, my + 2, CX, my + 3, CX - 3.4, my + 2]); e.stamp(skin[0], 0.5);
        e.shape(CREAM, 3.4, [CX - 4.4, my - 0.5, CX, my + 0.1, CX + 4.4, my - 0.5, CX + 3, my + 1.1, CX - 3, my + 1.1]); e.stamp(null); return;
      case 'wry': e.stroke(lip, 1.2, CX - 4, my + 0.7, CX, my + 0.9, CX + 3.4, my, CX + 5.6, my - 1.8); e.stamp(null); return;
      case 'fierce': e.shape(CREAM, 2.8, [CX - 4.6, my - 1, CX + 4.6, my - 1, CX + 5, my + 1.6, CX - 5, my + 1.6], false); e.stamp(skin[0], 0.9); e.stroke(CREAM[1], 0.5, CX - 1.8, my - 1, CX - 1.8, my + 1.4); e.stroke(CREAM[1], 0.5, CX + 1.8, my - 1, CX + 1.8, my + 1.4); e.stamp(null); return;
      case 'sleepy': e.stroke(lip, 1.1, CX - 3.4, my + 0.2, CX + 3.4, my + 0.4); e.stamp(null); return;
      default: e.stroke(lip, 1.2, CX - 4.6, my + 0.9, CX - 2, my, CX + 2, my, CX + 4.6, my + 0.9); e.stamp(null);
    }
  };
  const under = (): void => { e.stroke(skin[1], 1, CX - 2, my + 3.6, CX + 2, my + 3.6); e.glaze(0.6); };
  const tash = (drop: number, fat: number): void => { for (const s of [1, -1]) { e.limb(hair, [CX + s * 1.2, 42], [CX + s * 5, 43], fat, fat * 0.9); e.limb(hair, [CX + s * 5, 43], [CX + s * 8.4, 43 + drop], fat * 0.9, 0.5); } e.stamp(hair[0], 0.6); };
  /** Ear to ear, coming to a hem of points. */
  const beard = (...hem: number[]): void => {
    e.shape(hair, locks(2.2, 1.4), [CX - 15.4, 32, CX - 12.6, 38, CX - 7.4, 41.6, CX, 41, CX + 7.4, 41.6, CX + 12.6, 38, CX + 15.4, 32, CX + 15, 41, ...hem, CX - 15, 41]); e.stamp(hair[0], 1);
  };
  switch (face.beard) {
    case 'none': mouth(); if (face.temper || face.expression !== 'bright') under(); return;
    case 'stubble':
      e.shape(hair, 1, [CX - 14.6, 35, CX - 10, 40.6, CX, 41, CX + 10, 40.6, CX + 14.6, 35, CX + 12, 44, CX + 5, 50, CX - 5, 50, CX - 12, 44]); e.glaze(0.3); mouth(); return;
    case 'moustache': mouth(); under(); tash(3.4, 2.1); return;
    case 'goatee': e.shape(hair, locks(2.2), [CX - 5, 47, CX + 5, 47, CX + 4, 52.4, CX, 56, CX - 4, 52.4]); e.stamp(hair[0], 1); mouth(); tash(2.4, 1.4); return;
    case 'full': beard(CX + 11, 50, CX + 5, 55, CX, 56.4, CX - 5, 55, CX - 11, 50); mouth(); tash(2.4, 1.9); return;
    case 'long': beard(CX + 12, 50, CX + 9, 58, CX + 4.4, 66, CX, 70, CX - 4.4, 66, CX - 9, 58, CX - 12, 50); for (const x of [-6, -2, 2.6, 6]) e.stroke(hair[1], 0.8, CX + x, 50, CX + x * 0.5, 63); e.glaze(0.7); mouth(); tash(4, 2.1); return;
    case 'forked':
      beard(CX + 12, 49, CX + 10, 58, CX + 6.6, 65, CX + 2.4, 58, CX, 53.4, CX - 2.4, 58, CX - 6.6, 65, CX - 10, 58, CX - 12, 49);
      for (const s of [1, -1]) { e.limb(GOLD, [CX + s * 6.6 - 3, 58.6], [CX + s * 6.6 + 3, 58.6], 1.2); e.stamp(hair[0], 0.6); } mouth(); tash(3, 2);
  }
}

function topHair({ e, face, hair }: Sitter): void {
  /** Over the crown from ear to ear, with this hairline coming back across from right to left. */
  const mop = (sides: number, ...line: number[]): void => {
    e.shape(hair, locks(2.3), [CX - 16.4, sides, CX - 18, 24, CX - 14.6, 13, CX - 7, 7.6, CX + 1, 6.4, CX + 9, 8.4, CX + 15.4, 14, CX + 18, 24, CX + 16.4, sides, ...line]); e.stamp(hair[0], 1);
  };
  const shine = (): void => { e.stroke(hair[4], 1.4, CX - 12, 15, CX - 7, 11, CX - 1, 9.6); e.glaze(0.55); };
  switch (face.hair) {
    case 'bald': return;
    case 'tonsure':
      for (const s of [1, -1]) { e.shape(hair, locks(2.3), [12.6, 15, 17, 19, 18.4, 28, 16.6, 36, 13.6, 33, 13.6, 25, 10.6, 19].map((n, i) => (i % 2 ? n : CX + n * s))); e.stamp(hair[0]); }
      e.ball(hair, CX + 1.4, 11, 4, 2.2); e.stamp(hair[0], 0.8); return;
    case 'crop': mop(31, CX + 13.6, 25, CX + 11, 19.6, CX + 4, 20.6, CX - 3, 18.8, CX - 10, 20.6, CX - 13.6, 25); shine(); return;
    case 'shaggy':
      e.shape(hair, locks(2.2), [CX - 19, 30, CX - 22, 24, CX - 18, 22, CX - 20, 14, CX - 14, 14, CX - 13, 6, CX - 6, 8, CX - 1, 2.4, CX + 4, 7, CX + 11, 4.4, CX + 13, 11, CX + 20, 13, CX + 17.6, 20, CX + 22, 26, CX + 17, 27, CX + 17.6, 34, CX + 13.6, 28,
        CX + 11, 20, CX + 8, 25.6, CX + 4, 19, CX + 0.6, 26, CX - 4, 19.4, CX - 8, 26, CX - 11, 20, CX - 14, 29, CX - 17.6, 35], false); e.stamp(hair[0], 1); shine(); return;
    case 'bob': mop(46, CX + 12.6, 44, CX + 13.2, 27, CX + 9, 25, CX, 25.4, CX - 9, 25, CX - 13.2, 27, CX - 12.6, 44); shine(); for (const x of [-6, -1, 5]) e.stroke(hair[1], 0.7, CX + x, 16, CX + x * 1.1, 24.6); e.glaze(0.8); return;
    case 'long': mop(50, CX + 13.4, 47, CX + 13.6, 28, CX + 9, 20, CX - 3, 14.6, CX - 9.6, 20.6, CX - 13.6, 28, CX - 13.4, 47); shine(); e.stroke(hair[0], 0.9, CX - 3, 14, CX - 1, 7); e.stamp(null); return;
    case 'braids': mop(36, CX + 13.8, 27, CX + 9, 19.4, CX, 15, CX - 9, 19.4, CX - 13.8, 27); shine(); e.stroke(hair[0], 0.9, CX, 15, CX, 7); e.stamp(null); return;
    case 'bun':
      e.ball(hair, CX + 2, 5.4, 7, 5.4); e.stamp(); e.stroke(hair[1], 0.8, CX - 3, 5, CX + 2, 2.4, CX + 7, 5); e.stamp(null);
      mop(32, CX + 13.8, 25, CX + 8, 18, CX, 16.6, CX - 8, 18, CX - 13.8, 25); for (const x of [-9, -4, 1, 6]) e.stroke(hair[1], 0.7, CX + x, 17, CX + x * 0.5 + 1, 9); e.glaze(0.7); return;
    case 'curls':
      for (const [x, y, r] of [[-18, 38, 4.4], [18, 38, 4.4], [-19.6, 30, 5], [19.6, 30, 5], [-18, 21, 5.6], [18, 21, 5.6], [-12.6, 13, 6], [12.6, 13, 6], [-5, 8.6, 6], [5, 8.6, 6], [-9, 19, 4.4], [9, 19, 4.4], [-3, 17.6, 4.6], [3.6, 18, 4.4]] as const) { e.ball(hair, CX + x, y, r); e.stamp(hair[0], 0.8); }
      return;
    case 'topknot':
      e.shape(hair, locks(2.2), [CX - 9, 14, CX - 5, 9, CX + 5, 9, CX + 9, 14, CX, 12.6]); e.stamp(hair[0], 0.8);
      e.shape(hair, locks(2.4), [CX - 3, 9, CX - 4, 3, CX + 3, 0.6, CX + 13, 3, CX + 17, 12, CX + 10, 9, CX + 4, 9.4]); e.stamp(); e.limb(GOLD, [CX - 3.4, 9.4], [CX + 4, 9.4], 1.4); e.stamp();
      for (const s of [1, -1]) e.shape(hair, 2, [12, 17, 15, 22, 15, 30, 13.6, 27, 11, 20].map((n, i) => (i % 2 ? n : CX + n * s)));
      e.glaze(0.45);
  }
}

/** Paint a portrait of anyone with a `look.face`, in a house's colours, with whatever their traits give away. 72 × 72, no transparency. */
export function portraitArt(look: Look & { face: Face }, house: HouseId, traits: readonly string[] = []): PixelBuffer {
  const { face } = look, e = new Easel();
  const s: Sitter = { e, look, face, skin: complexion(face), hair: HAIR_TONES[face.hairColour], metal: METAL_TONES[look.metal], c: livery(house) };
  const shows = HAIR_UNDER[face.headgear];
  parchment(e); prop(s);
  if (shows !== 'none') backHair(s);
  bust(s);
  behindHat(s);
  if (!CLOSED.has(face.headgear)) {
    if (face.hair === 'braids' && shows !== 'none') plaits(s);
    skull(s); features(s);
    if (shows === 'all' || (shows === 'below' && (HANGS.has(face.hair) || face.hair === 'braids'))) topHair(s);
    mouthAndBeard(s); largeBandage(e, face, 'brow');
  }
  frontHat(s); largeTrimmings(e, face, s.c); paintTelltales(e, telltalesOf({ traits }), face);
  return e.finish();
}
