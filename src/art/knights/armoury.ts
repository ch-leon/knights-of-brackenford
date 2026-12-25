// src/art/knights/armoury.ts — everything in the armoury as a picture of its own: a thing on its peg, and a horse in its stall.
// Shields, weapons and lances are the very ones the knights carry (gear.ts), so what you buy is what you see in the lists.
import { PixelBuffer, shade } from '../pixel';
import type { Badge } from './arms';
import { Brush } from './brush';
import { drawLance, drawShield, drawWeapon, trimmed } from './gear';
import { drawHorse } from './horse';
import { CREAM, GOLD, IRON, LEATHER, STEEL, WOOD, type Livery } from './palette';
import type { Coat, Weapon } from './roster';
import { ODD_SHIELDS, TREASURES } from './treasures';

export const GEAR_ART = { w: 48, h: 44 } as const;
export const STALL_ART = { w: 88, h: 72 } as const;
/** Where the straw meets the back wall. */
const FLOOR = 56;

type Step = 0 | 1 | 2;
const HORSES: Readonly<Record<string, Coat>> = { fast: 'white', steady: 'dun', heavy: 'black' };
const WEAPONS: Readonly<Record<string, Weapon>> = { sword: 'broadsword', axe: 'axe', spear: 'spear', mace: 'mace', net: 'net' };
type Paint = (b: Brush, kind: string, made: 1 | 2 | undefined, c: Livery, badge: Badge) => void;

/** A coat, a mail shirt or a breastplate, on the stand that wears it when nobody else does. */
const armour: Paint = (b, kind, made, c) => {
  b.limb(WOOD, [0, -19], [0, 18], 1.5); b.limb(WOOD, [-8, 18], [8, 18], 1.6); b.ball(WOOD, 0, -18, 3); b.stamp();
  if (kind === 'light') {
    for (const s of [-1, 1]) { b.limb(CREAM, [s * 10, -10], [s * 15, 3], 4.4, 3.4); b.stamp(); }
    b.poly(c.cloth, (x) => (x < -4 ? 3 : x < 5 ? 2 : 1), -10, -13, -4, -15, 4, -15, 10, -13, 10, 2, 13, 14, -13, 14, -10, 2); b.stamp();
    // Quilting.
    for (const x of [-6, -2, 2, 6]) b.line(c.cloth[1], x, -12, x * 1.25, 12);
    for (const y of [-8, -2, 4, 10]) b.line(c.cloth[1], -9, y, 9, y);
    b.stamp(null); b.limb(LEATHER, [-10, 1], [10, 1], 1.3); b.stamp(null);
  } else if (kind === 'mail') {
    for (const s of [-1, 1]) { b.limb(IRON, [s * 10, -10], [s * 16, 4], 4.6, 4, 0.2); b.stamp(); }
    const rings = (x: number, y: number): 1 | 2 | 3 => ((Math.floor(x) + Math.floor(y / 2) * 2) % 3 === 0 ? 1 : Math.floor(y) % 2 ? 2 : 3);
    b.poly(STEEL, rings, -10, -13, -4, -15, 4, -15, 10, -13, 11, 2, 14, 14, 9, 12, 5, 15, 0, 12, -5, 15, -9, 12, -14, 14, -11, 2); b.stamp();
    b.limb(LEATHER, [-11, 2], [11, 2], 1.4); b.stamp(null);
  } else {
    for (const s of [-1, 1]) { b.limb(STEEL, [s * 12, -6], [s * 15, 5], 3.4, 3); b.stamp(); b.ball(STEEL, s * 11, -10, 5.4, 4.6); b.stamp(); }
    b.poly(STEEL, (x, y) => (x < -5 ? 3 : x < -1 ? 4 : x < 5 ? 2 : y > 6 ? 0 : 1), -9, -12, -4, -14, 4, -14, 9, -12, 10, -2, 7, 5, -7, 5, -10, -2); b.stamp();
    b.line(STEEL[0], 0, -10, 0, 4); b.stamp(null);
    // Skirt plates.
    for (const [y, w] of [[5, 8], [9, 10], [13, 12]] as const) { b.poly(STEEL, (x) => (x < -3 ? 3 : x < 5 ? 2 : 1), -w, y, w, y, w + 1, y + 4, -w - 1, y + 4); b.stamp(); }
  }
  if (made) trimmed(b, c, made, [-5, -9], [-9, -12, -4, -14, 4, -14, 9, -12], kind === 'plate' ? [-7, 5, 7, 5] : [-12, 13, 12, 13], ...(made === 2 ? [[-9, -12, -10, -2], [9, -12, 10, -2], [-3, -4, 3, -4], [0, -7, 0, -1]] : []));
};

/** On a trestle, side on, the front to the right. */
const saddle: Paint = (b, kind, made, c) => {
  for (const x of [-9, 9]) { b.limb(WOOD, [x * 0.6, 3], [x * 1.3, 19], 1.5); }
  b.limb(WOOD, [-14, 4], [14, 4], 1.8); b.stamp();
  b.poly(c.cloth, (x) => (x < -3 ? 3 : x < 7 ? 2 : 1), -16, 0, 15, 0, 13, 10, -14, 10); b.stamp(); b.line(c.trim[2], -14, 9, 12, 9); b.stamp(null);
  b.poly(LEATHER, (x) => (x < 0 ? 3 : 2), -5, -1, 5, -1, 4, 9, 0, 12, -4, 9); b.stamp();
  const back = kind === 'high' ? -18 : -8;
  b.poly(LEATHER, (x) => (x < -11 ? 3 : 2), -10, 0, -10, back, -15, back - 1, -16, 1); b.stamp();
  b.limb(LEATHER, [-13, -1], [10, -1], 3.4, 3); b.limb(LEATHER, [9, -2], [12, kind === 'high' ? -11 : -7], 2.6, 1.8); b.stamp();
  if (kind === 'high') { b.line(GOLD[2], -10, back, -15, back - 1, -16, 0); b.stamp(null); }
  if (kind === 'straps') for (const x of [-8, 5]) { b.limb(LEATHER, [x, -4], [x + 3, 12], 1.7, 1.7, 0.3); b.stamp(); b.poly(STEEL, 3, x, 2, x + 4, 2, x + 4, 6, x, 6); b.stamp(); }
  b.line(STEEL[1], 0, 11, 0, 14); b.poly(STEEL, 3, -3, 14, 3, 14, 3, 17, -3, 17); b.stamp();
  if (made) trimmed(b, c, made, [-3, -3], [-12, -4, 9, -4], [-4, 9, 0, 12, 4, 9], ...(made === 2 ? [[-10, back + 1, -10, -4], [-2, 3, 2, 3], [0, 1, 0, 5]] : []));
};

const wheel: Paint = (b, _kind, made, c) => {
  b.ball(WOOD, 0, 0, 16); b.stamp(); b.ball(LEATHER, 0, 0, 12.5); b.stamp(null);
  for (const a of [0, 45, 90, 135]) b.at(0, 0, a, () => { b.limb(WOOD, [-13, 0], [13, 0], 1.3); b.stamp(); });
  b.ball(IRON, 0, 0, 3.4); b.stamp();
  if (made) trimmed(b, c, made, [-6, -10], [-14, -6, -6, -14, 6, -14, 14, -6]);
};

const PAINT: Readonly<Record<string, Paint>> = {
  // Only its head: the whole animal is in stallArt().
  horse: (b, kind, made, c, badge) => b.at(-24, 51, 0, () => { drawHorse(b, HORSES[kind] ?? (kind as Coat), 'idle', 0, made ? { colours: c, emblem: badge, made: { horse: made } } : undefined); b.stamp(); }),
  armour,
  treasure: (b, kind, made, c) => TREASURES[kind]!(b, made, c),
  shield: (b, kind, made, c, badge) => ODD_SHIELDS[kind] ? b.at(0, 0, 0, () => ODD_SHIELDS[kind]!(b, made, c)) : b.at(0, kind === 'small' ? 0 : -1, 0, () => { drawShield(b, kind === 'tower' ? 'tower' : kind === 'small' ? 'buckler' : 'kite', c, badge, made); b.stamp(); }),
  saddle,
  // Three of them, leaning in a corner. A whole one is longer than the page is tall.
  lance: (b, kind, made, c) => { for (const x of [9, 0, -9]) b.at(x - 5, 16, -72, () => { drawLance(b, c, 32, kind as 'long' | 'oak' | 'hollow', made); b.stamp(); }); },
  weapon: (b, kind, made, c) => b.at(kind === 'spear' ? -7 : -8, kind === 'spear' ? 12 : 10, -52, () => {
    if (kind === 'pole') { b.limb(WOOD, [-16, 0], [36, 0], 1.7); b.stamp(); b.ball(LEATHER, 35, 0, 3.6); b.stamp(); } else { drawWeapon(b, WEAPONS[kind] ?? 'broadsword', c); b.stamp(); }
    if (made) trimmed(b, c, made, [9, -1], [4, -2, 4, 2], ...(made === 2 ? [[-2, -2, -2, 2], [7, -2, 7, 2]] : []));
  }),
  cart: wheel, part: wheel,
};

/** One thing by itself, with nothing behind it. `kind` is the kind it is sold as; a horse can also be asked for by its coat, and a find by its own id. */
export function gearArt(slot: string, kind: string, step: Step, colours: Livery, badge: Badge = 'cross'): PixelBuffer {
  const { w, h } = GEAR_ART, b = new Brush(w, h, w / 2, h / 2);
  PAINT[slot]!(b, kind, step || undefined, colours, badge);
  return b.out;
}

/** A stall with somebody in it, or with only a bucket. `frame` is one of the eight a waiting horse has. */
export function stallArt(colours: Livery, horse?: { coat: Coat; step: Step }, frame = 0, badge: Badge = 'cross'): PixelBuffer {
  const { w, h } = STALL_ART, out = new PixelBuffer(w, h), plank = 0x6d4a35, straw = 0xc79a4b;
  out.fillRect(0, 0, w, FLOOR, plank);
  for (let x = 0; x < w; x += 11) { out.fillRect(x, 0, 1, FLOOR, shade(plank, 0.7)); out.fillRect(x + 1, 0, 1, FLOOR, shade(plank, 1.12)); }
  out.fillRect(0, 16, w, 3, shade(plank, 0.62)); out.fillRect(0, 16, w, 1, shade(plank, 1.2));
  out.fillRect(0, FLOOR, w, h - FLOOR, straw); out.fillRect(0, FLOOR, w, 2, shade(straw, 0.66));
  for (let i = 0; i < 46; i++) { const x = (i * 37) % w, y = FLOOR + 3 + ((i * 23) % (h - FLOOR - 4)); out.fillRect(x, y, 3 + (i % 3), 1, shade(straw, i % 2 ? 1.22 : 0.8)); }
  // A post each side, in the house's colours at the top.
  for (const x of [0, w - 5]) { out.fillRect(x, 0, 5, h, 0x8b5d3c); out.fillRect(x, 0, 1, h, 0xb07c50); out.fillRect(x + 4, 0, 1, h, 0x553522); out.fillRect(x, 3, 5, 6, colours.cloth[2]); out.fillRect(x, 9, 5, 1, colours.trim[3]); }
  if (!horse) {
    out.fillRect(38, 53, 13, 11, 0x626b86); out.fillRect(38, 53, 13, 2, 0xc3cbd9); out.fillRect(40, 55, 9, 1, 0x2b3350); out.fillRect(38, 63, 13, 1, 0x343a52); out.fillRect(39, 57, 2, 5, 0x939db4);
    return out;
  }
  const b = new Brush(w, h, 41, 68);
  drawHorse(b, horse.coat, 'idle', frame, horse.step ? { colours, emblem: badge, made: { horse: horse.step } } : undefined); b.stamp();
  out.blit(b.out);
  return out;
}
