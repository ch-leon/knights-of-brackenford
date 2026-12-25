// src/art/knights/village/villagers.ts — the people who live on your land, and their animals, small enough to stand beside a
// knight. People are painted at the knights' own size, then halved with the knights' reducer, so the pixels and dark edges match.
import { dye } from '../../../labs/art/chibi/ink';
import { reduce } from '../../../labs/art/chibi/scale';
import { fromGrid, PixelBuffer } from '../../pixel';
import { Brush, type Vec } from '../brush';
import { CREAM, GOLD, IRON, LEATHER, WOOD, type Ramp } from '../palette';
import { SKIN_TONES, type Skin } from '../people/face';

export type Hat = 'none' | 'cap' | 'hood' | 'straw' | 'wimple' | 'kettle' | 'kerchief';
/** What somebody wears. Colours are plain hex, and the shades are worked out from them. */
export interface Looks {
  gown: number;
  hat?: Hat; hatColour?: number;
  hair?: number; skin?: Skin; beard?: boolean;
  /** A gown to the ground. Otherwise a tunic. */
  long?: boolean;
  kid?: boolean; apron?: boolean;
  /** 1 is usual. */
  wide?: number;
  spear?: boolean; pack?: boolean;
}
export const VILLAGER_ACTS = ['idle', 'walk', 'hoe', 'hammer', 'carry', 'cheer', 'spear', 'sit', 'wince'] as const;
export type VillagerAct = (typeof VILLAGER_ACTS)[number];
/** Frames in each, and how long one lasts in milliseconds. */
export const VILLAGER_CLIPS: Readonly<Record<VillagerAct, { frames: number; ms: number }>> = {
  idle: { frames: 2, ms: 620 }, walk: { frames: 6, ms: 95 }, hoe: { frames: 4, ms: 210 }, hammer: { frames: 4, ms: 170 }, carry: { frames: 6, ms: 105 }, cheer: { frames: 4, ms: 130 }, spear: { frames: 4, ms: 190 }, sit: { frames: 2, ms: 900 }, wince: { frames: 4, ms: 130 },
};

const INK = 0x191629, MOUTH: Ramp = [0x5a1f2c, 0x5a1f2c, 0x7a2b3c, 0x7a2b3c, 0x7a2b3c];
/** Where the working hand is in each frame, and the tilt of the tool in it. */
const HOE: readonly Vec[] = [[12, -40], [17, -24], [18, -14], [15, -22]], HAMMER: readonly Vec[] = [[10, -46], [15, -34], [18, -20], [14, -30]], THRUST: readonly Vec[] = [[8, -22], [12, -23], [20, -24], [12, -23]], TILT = [-70, -20, 24, -10];

function hatOn(b: Brush, hat: Hat, felt: Ramp, x: number, y: number): void {
  switch (hat) {
    case 'cap': b.poly(felt, (px) => (px < 0 ? 3 : 1), x - 12, y - 5, x - 9, y - 13, x + 4, y - 14, x + 11, y - 5); break;
    case 'kerchief': b.poly(felt, (px) => (px < 0 ? 3 : 2), x - 11, y + 2, x - 10, y - 8, x - 2, y - 12, x + 7, y - 8, x + 8, y - 4, x - 5, y - 3); break;
    case 'kettle': b.ball(IRON, x - 0.5, y - 7, 9.6, 7); b.stamp(); b.poly(IRON, 3, x - 14, y - 5, x + 14, y - 5, x + 11, y - 8, x - 11, y - 8); break;
    case 'straw': b.poly(GOLD, (px) => (Math.floor(px / 2) % 2 ? 3 : 2), x - 8, y - 7, x - 6, y - 15, x + 4, y - 15, x + 7, y - 7); b.stamp(); b.poly(GOLD, 2, x - 16, y - 5, x + 15, y - 5, x + 12, y - 8, x - 13, y - 8); break;
    // The other two go on behind the face.
    default: return;
  }
  b.stamp();
}

function paint(b: Brush, k: Looks, act: VillagerAct, f: number): void {
  const { kid, long, hat = 'none' } = k, skin = SKIN_TONES[k.skin ?? 'fair'], cloth = dye(k.gown), locks = dye(k.hair ?? 0x5a3826), felt = dye(k.hatColour ?? k.gown);
  const sits = act === 'sit', w = (k.wide ?? 1) * (kid ? 0.72 : 1), leg = sits ? 2 : kid ? 6 : 9, tall = kid ? 11 : 20;
  const moving = act === 'walk' || act === 'carry', step = (f / 6) * Math.PI * 2, swing = moving ? Math.sin(step) : 0;
  const flinch = act === 'wince' ? [1, 4, 5, 3][f]! : 0;
  const bob = flinch || (moving ? -Math.abs(Math.cos(step)) * 1.6 : act === 'cheer' ? [0, -4, -6, -3][f]! : (act === 'idle' || sits) && f ? 0.6 : 0);
  const lean = flinch ? -flinch : act === 'hoe' ? [0, 4, 7, 4][f]! : act === 'spear' ? [0, 1, 4, 2][f]! : 0, top = -leg - tall + bob, head = kid ? 7.4 : 8.6;
  // Legs, with boots.
  if (sits) { b.limb(cloth, [2, -3], [11 * w, -3], 3.4, 2.8); b.limb(LEATHER, [11 * w, -2.4], [15 * w, -2.6], 2.4, 2); }
  else for (const [i, x] of [-4, 4].entries()) {
    const s = i ? swing : -swing, fx = x * w * 0.8 + s * 6, up = moving ? Math.max(0, i ? Math.cos(step) : -Math.cos(step)) * 3 : 0;
    if (long && !moving) continue;
    b.limb(LEATHER, [x * w * 0.8, -leg - 1 + bob], [fx, -2 - up], 2.6); b.limb(LEATHER, [fx, -1.6 - up], [fx + 3.4, -1.4 - up], 2, 1.6);
  }
  b.stamp();
  const sx = lean * 0.6, hip = top + (kid ? 11 : 17), arm = (side: 1 | -1, to: Vec): void => { b.limb(cloth, [side * 5.6 * w + sx, top + 4], to, kid ? 2.4 : 3.1, kid ? 2 : 2.7); b.stamp(); b.ball(skin, to[0], to[1], kid ? 2.2 : 2.7); b.stamp(); };
  let near: Vec = [8 * w - swing * 6, sits ? hip - 3 : hip], far: Vec = [-8 * w + swing * 6, hip];
  if (act === 'wince') { near = [6, top + 4 - flinch]; far = [3, top + 3]; }
  if (act === 'hoe') { near = HOE[f]!; far = [near[0] - 7, near[1] + 5]; }
  if (act === 'hammer') near = HAMMER[f]!;
  if (act === 'cheer') { near = [11 * w, top - 14]; far = [-11 * w, top - 14]; }
  if (act === 'carry') { near = [9, top + 5]; far = [-4, top + 1]; }
  if (act === 'spear') { near = THRUST[f]!; far = [near[0] - 9, near[1] + 2]; }
  if (k.pack) { b.ball(WOOD, -9, top + 9, 7, 9); b.stamp(); b.ball(GOLD, -9, top - 1, 6, 3.4); b.stamp(); }
  arm(-1, far);
  // Tunic or gown.
  const hem = sits ? 0 : long ? (moving ? -4 : -1) : -leg + 1, waist = hem - (kid ? 3 : 7), flare = (long ? 11 : 9.4) * w;
  b.poly(cloth, (x) => (x < -3 * w ? 3 : x > 5 * w ? 1 : 2), -6 * w + sx, top, 6 * w + sx, top, 9 * w, waist, flare + swing, hem + bob * 0.3, -flare + swing, hem + bob * 0.3, -9 * w, waist); b.stamp();
  if (k.apron) { b.poly(CREAM, 2, -1 * w + sx, top + 6, 7 * w + sx, top + 6, 8.6 * w, hem - 1, 0, hem - 1); b.stamp(null); }
  if (!kid) { b.line(cloth[0], -8 * w, hip - 1, 8 * w, hip - 1); b.stamp(null); }
  // Head.
  const x = 1 + sx * 1.4, y = top - (kid ? 5.4 : 7);
  if (hat === 'hood') b.ball(felt, x - 2, y - 1.5, head + 2.6, head + 2.8);
  else if (hat === 'wimple') { b.ball(CREAM, x - 1.4, y - 1.4, head + 2, head + 2); b.poly(CREAM, 2, x - 9, y + 2, x + 6, y + 7, x + 4, y + 11, x - 9, y + 11); }
  else { b.ball(locks, x - 2.6, y - 1.8, head + 1.5, head + 1.4); if (long && !kid) b.ball(locks, x - 7, y + 6, 4, 6); }
  b.stamp(); b.ball(skin, x, y, head, head - 0.4); b.stamp();
  if (k.beard) { b.ball(locks, x + 1.6, y + 6.4, 7, 5); b.stamp(); b.ball(skin, x + 3.4, y + 2.2, 4.2, 2.4); b.stamp(null); }
  hatOn(b, hat, felt, x, y);
  for (const e of kid ? [1.4, 5.4] : [1.6, 6]) {
    if (flinch) b.line(INK, x + e - 1, y + 1, x + e, y, x + e + 1, y + 1);
    else for (const d of [-0.4, 0.6, 1.4]) b.dot(INK, x + e, y + d);
  }
  b.stamp(null);
  if (act === 'cheer') { b.ball(MOUTH, x + 4, y + 4.4, 2, 1.8); b.stamp(null); }
  if (act === 'hoe' || act === 'hammer') {
    const [hx, hy] = near, a = (TILT[f]! * Math.PI) / 180, long = act === 'hoe', out = long ? 21 : 12, back = long ? 11 : 3, ex = hx + Math.cos(a) * out, ey = hy + Math.sin(a) * out;
    b.limb(WOOD, [hx - Math.cos(a) * back, hy - Math.sin(a) * back], [ex, ey], 1.3); b.stamp();
    b.limb(IRON, [ex + Math.sin(a) * 4, ey - Math.cos(a) * 4], [ex - Math.sin(a) * 5, ey + Math.cos(a) * 5], long ? 1.8 : 3.2); b.stamp();
  }
  if (k.spear) {
    if (act === 'spear') { const [px, py] = near; b.limb(WOOD, [px - 20, py + 2], [px + 26, py - 2], 1.3); b.stamp(); b.poly(IRON, 3, px + 25, py - 5, px + 34, py - 2.6, px + 25, py + 1); }
    else { const px = near[0] + 1; b.limb(WOOD, [px, -1], [px + 1, -56 + bob], 1.3); b.stamp(); b.poly(IRON, 3, px - 3, -55 + bob, px + 1, -64 + bob, px + 5, -55 + bob); }
    b.stamp();
  }
  arm(1, near);
  if (act === 'carry') { b.ball(CREAM, -2, top - 3, 10, 6.4, -14); b.stamp(); b.line(CREAM[0], 5, top - 7, 7, top); b.stamp(null); }
}

/** One frame, halved, with the feet in the middle of the bottom row. */
export function villagerArt(k: Looks, act: VillagerAct, frame: number): PixelBuffer {
  const b = new Brush(88, 80, 44, 76), cut = new PixelBuffer(44, 39);
  paint(b, k, act, frame % VILLAGER_CLIPS[act].frames);
  cut.blit(reduce(b.out, 2));
  return cut;
}

export const CART_FRAMES = 4;
/** Everything a family owns, on two wheels. `frame` turns them. */
export function cartloadArt(frame: number): PixelBuffer {
  const b = new Brush(96, 88, 44, 84), y = frame % 2 ? -0.8 : 0, blanket: Ramp = [0x7a2a3a, 0xa63c42, 0xc8574e, 0xe8826c, 0xffc08e];
  b.poly(WOOD, (_x, q) => (Math.floor(q) % 4 === 0 ? 1 : 2), -24, -20 + y, 20, -20 + y, 18, -10 + y, -22, -10 + y); b.limb(WOOD, [18, -13 + y], [40, -8], 1.6); b.stamp();
  b.poly(CREAM, 2, -21, -28 + y, 4, -28 + y, 4, -20 + y, -21, -20 + y); b.stamp(); b.ball(blanket, -8, -31 + y, 12, 5); b.stamp();
  // A chair, a pot and a sack.
  for (const [ax, ay, bx, by] of [[8, -20, 8, -40], [17, -20, 17, -32], [7, -32, 18, -32], [8, -40, 8, -32]] as const) b.limb(WOOD, [ax, ay + y], [bx, by + y], 1.3);
  b.stamp(); b.ball(IRON, -20, -37 + y, 6, 5); b.stamp(); b.ball(GOLD, 13, -24 + y, 5, 4.4); b.stamp();
  b.ball(WOOD, -4, -9, 9); b.stamp(); b.ball(LEATHER, -4, -9, 6); b.stamp(null);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4 + (frame * Math.PI) / 16, c = Math.cos(a) * 8, s = Math.sin(a) * 8; b.line(WOOD[3], -4 - c, -9 - s, -4 + c, -9 + s); }
  b.stamp(null);
  const cut = new PixelBuffer(48, 43); cut.blit(reduce(b.out, 2));
  return cut;
}

const SHEEP = { w: 0xf6f1e4, s: 0xcfc6b8, k: 0x2a1d2b, f: 0x4a3c40, g: 0xffffff };
const SHEEP_UP = ['....kkkkk....', '..kkwgwgwkkk.', '.kwgwwwwwkffk', 'kwwwwgwwwkffk', 'kwgwwwwwwwkk.', 'kswwwwwwwsk..', '.kssswsssk...', '..kkkkkkk....', '..k.k..k.k...'];
const SHEEP_DOWN = ['.............', '....kkkkk....', '..kkwgwgwkk..', '.kwgwwwwwwwk.', 'kwwwwgwwwwwkk', 'kwgwwwwwwkffk', '.kssswsssskfk', '..kkkkkkk.kk.', '..k.k..k.k...'];
const COW = { k: 0x2a1d2b, b: 0x9a5a34, B: 0xb97444, w: 0xf6ecd6, p: 0xe8a7a0, h: 0xe9dcc0 };
const COW_ROWS = ['..............h.h.', '...kkkkkkkkkkkkbkk', '..kBBBwwBBBBBkbbbk', '.kkBBwwwwBBBBBbkbk', 'k.kbBwwwwBBBbbbbpp', 'k.kbbbwwbbbbbbkkpp', '..kbbbbbbbwwbk.kk.', '..kbkkkkkpkkbk....', '..kbk....kbk......', '..kkk....kkk......'];
const DUCK = { k: 0x2a1d2b, w: 0xffffff, y: 0xf0a92e, g: 0x3c7a4c, b: 0x9a7a58 };
const DUCK_ROWS = ['....kk..', '...kggk.', 'k..kggyy', 'kkkkwk..', 'kwbbbwk.', '.kkkkk..'];
export const sheepArt = (grazing: boolean): PixelBuffer => fromGrid(grazing ? SHEEP_DOWN : SHEEP_UP, SHEEP);
export const cowArt = (): PixelBuffer => fromGrid(COW_ROWS, COW);
export const duckArt = (white: boolean): PixelBuffer => fromGrid(white ? DUCK_ROWS.map((r) => r.replace(/[gb]/g, 'w')) : DUCK_ROWS, DUCK);
