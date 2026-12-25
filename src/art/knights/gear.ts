// src/art/knights/gear.ts — what they carry: weapons, shields, the lance, the banner, emblems.
// Held things are drawn along +x from the grip at (0, 0); body.ts turns them to the pose's aim.
import { clothOver } from './arms';
import type { Brush, Vec } from './brush';
import { CREAM, GOLD, IRON, LEATHER, STEEL, WOOD, type Livery } from './palette';
import type { Emblem, LanceKind, Shield, Weapon } from './roster';

const EMBLEMS: Readonly<Record<Emblem, readonly string[]>> = {
  cross: ['..T..', '..T..', 'TTTTT', '..T..', '..T..'],
  leaf: ['...TT', '.TTTT', 'TTtT.', 'TtTT.', 't....'],
  star: ['..T..', 'TTTTT', '.TTT.', '.T.T.', '.....'],
  wing: ['T...T', 'TT.TT', 'TTTTT', '.TTT.', '..T..'],
  sun: ['T.T.T', '.TTT.', 'TTTTT', '.TTT.', 'T.T.T'],
  claw: ['T.T.T', 'T.T.T', 'T.T.T', '.T.T.', '.....'],
  lion: ['T.TT.', 'TTTTT', '.TTT.', '.T.TT', 'TT.T.'],
  goose: ['.TT....', 'tTT....', '..T...T', '.TTTTTT', '.TTTTT.', '..TTT..'],
  boot: ['TTT..', 'TTT..', 'TTT..', 'TTTT.', 'TTTTT', 'tt.tt'],
  pie: ['.T.T.T.', '.......', '.TTTTT.', 'TTTTTTT', '.ttttt.', '.TTTTT.'],
  toe: ['.TTT.', 'TtttT', 'TtttT', 'TTTTT', 'TTTTT', '.TTT.'],
  snail: ['......T', '.TTT..T', 'TtttTTT', 'TtTtTT.', 'TTTTTT.'],
};

/** One pixel of a badge laid flat, counted from its top left, for walls and cloth that slant. */
export const emblemAt = (emblem: Emblem, x: number, y: number): boolean => 'Tt'.includes(EMBLEMS[emblem][y]?.[x] ?? '.');
export const emblemSize = (emblem: Emblem): { w: number; h: number } => ({ w: EMBLEMS[emblem][0]!.length, h: EMBLEMS[emblem].length });

/** A badge. On patterned cloth it gets a dark edge, or half of it would vanish into its own colour. */
export function drawEmblem(b: Brush, emblem: Emblem, c: Livery, x: number, y: number): void {
  if (c.pattern) { b.stamp(null); b.grid(EMBLEMS[emblem], { T: c.trim[3], t: c.trim[1] }, x, y); b.stamp(c.cloth[0]); return; }
  b.grid(EMBLEMS[emblem], { T: c.trim[3], t: c.trim[1] }, x, y);
}

function hilt(b: Brush, guard: number): void {
  b.limb(LEATHER, [-4, 0], [1, 0], 1.3); b.ball(GOLD, -5.5, 0, 1.8);
  b.stamp();
  b.limb(GOLD, [2, -guard], [2, guard], 1.4); b.stamp();
}
function blade(b: Brush, length: number, half: number): void {
  b.poly(STEEL, (_x, y) => (y < -0.4 ? 4 : y < 0.6 ? 3 : 1), 2, -half, length - 4, -half, length, 0, length - 4, half, 2, half);
  b.stamp();
}

/** How far each weapon reaches from the hand, for the slash trail. */
export const REACH: Readonly<Record<Weapon, number>> = {
  broadsword: 26, longsword: 27, shortsword: 20, dagger: 14, axe: 25, mace: 23, spear: 42, net: 16,
};

export function drawWeapon(b: Brush, weapon: Weapon, c: Livery): void {
  switch (weapon) {
    case 'broadsword': blade(b, 26, 2.7); hilt(b, 4.6); return;
    case 'longsword': blade(b, 27, 2.1); hilt(b, 4.2); return;
    case 'shortsword': blade(b, 20, 2); hilt(b, 3.2); return;
    case 'dagger': blade(b, 14, 1.7); hilt(b, 2.4); return;
    case 'axe':
      b.limb(WOOD, [-8, 0], [23, 0], 1.4); b.stamp();
      b.poly(STEEL, (_x, y) => (y < -10 ? 4 : y < -5 ? 3 : 2), 15, -1.5, 11, -9, 13, -13, 18, -14.5, 23, -13, 25.5, -9, 21.5, -1.5);
      b.poly(STEEL, 1, 15, 1.5, 21.5, 1.5, 20, 6, 17, 7);
      b.stamp();
      b.limb(c.cloth, [13, 0], [15, 0], 2); b.limb(LEATHER, [-3, 0], [3, 0], 1.6); b.stamp(null);
      return;
    case 'spear':
      b.limb(WOOD, [-16, 0], [34, 0], 1.5); b.stamp();
      b.poly(STEEL, (_x, y) => (y < 0 ? 4 : 2), 32, -3, 44, 0, 32, 3, 30, 0); b.stamp(); b.limb(c.cloth, [28, 0], [31, 0], 2.2); b.stamp(null);
      return;
    case 'net':
      b.limb(LEATHER, [-3, 0], [5, 0], 1.6); b.stamp(); b.poly(CREAM, (x, y) => ((Math.round(x + y) % 4 === 0 || Math.round(x - y + 40) % 4 === 0) ? 3 : 0), 4, -3, 14, -9, 22, -5, 21, 6, 13, 10, 5, 4); b.stamp();
      return;
    case 'mace':
      b.limb(WOOD, [-6, 0], [15, 0], 1.4); b.stamp();
      b.limb(IRON, [15, -5.5], [22, -5.5], 1.3); b.limb(IRON, [15, 5.5], [22, 5.5], 1.3);
      b.ball(STEEL, 18.5, 0, 5.4); b.limb(STEEL, [18, 0], [24, 0], 1.8, 1);
      b.stamp();
      b.line(IRON[0], 16, -3, 21, -3); b.line(IRON[0], 16, 3, 21, 3); b.stamp(null);
      b.limb(GOLD, [12.5, -1.5], [12.5, 1.5], 1.2); b.stamp();
  }
}

/** Lance length ahead of the hand. Mounted riders carry the longer one. */
export const LANCE = { foot: 48, mounted: 62 } as const;

/** What a better thing is edged in: the house's trim, or gold. Then, for the gold, one white glint where the light comes from. */
const edge = (c: Livery, made: 1 | 2): number => (made === 2 ? GOLD[4] : c.trim[3]);
export function trimmed(b: Brush, c: Livery, made: 1 | 2, glint: readonly [number, number], ...lines: readonly (readonly number[])[]): void {
  for (const l of lines) b.line(edge(c, made), ...l);
  if (made === 2) { const [x, y] = glint; b.dot(0xffffff, x, y); b.dot(0xffffff, x - 1, y); b.dot(0xffffff, x + 1, y); b.dot(0xffffff, x, y - 1); b.dot(0xffffff, x, y + 1); }
  b.stamp(null);
}

export const lanceReach = (base: number, kind?: LanceKind): number => base + (kind === 'long' ? 13 : kind === 'oak' ? -5 : 0);

/** Foreshorten the lowered shaft from its actual grip to a point on the receiving gear. */
export function drawAimedLance(b: Brush, c: Livery, hand: Vec, tip: Vec, kind?: LanceKind, made?: 1 | 2): void {
  const dx = tip[0] - hand[0], dy = tip[1] - hand[1];
  b.at(hand[0], hand[1], Math.atan2(dy, dx) * 180 / Math.PI, () => shaft(b, c, Math.hypot(dx, dy), kind, made));
}

/** Barber-striped in house colours, with a steel hand guard. */
export function drawLance(b: Brush, c: Livery, base: number, kind?: LanceKind, made?: 1 | 2): void {
  shaft(b, c, lanceReach(base, kind), kind, made);
}

function shaft(b: Brush, c: Livery, length: number, kind?: LanceKind, made?: 1 | 2): void {
  const fat = kind === 'oak' ? 1.75 : kind === 'long' ? 0.85 : 1.1;
  b.limb(WOOD, [-15, 0], [5, 0], 2, 1.7); b.stamp();
  const at = (x: number): number => (2.9 - 1.9 * ((x - 6) / (length - 6))) * fat;
  for (let x = 6, i = 0; x < length - 4; x += 6, i++) {
    const to = Math.min(length - 4, x + 6), r = kind === 'oak' ? (i % 4 === 3 ? IRON : WOOD) : kind === 'hollow' ? (i % 3 === 2 ? c.cloth : CREAM) : i % 2 ? CREAM : c.cloth;
    b.poly(r, (_x, y) => (y < -0.7 ? 3 : y < 1 ? 2 : 1), x, -at(x), to, -at(to), to + 2, at(to), x + 2, at(x));
  }
  b.stamp();
  if (kind === 'oak') { b.poly(IRON, (_x, y) => (y < 0 ? 4 : 2), length - 6, -3.4, length, -3.8, length, 3.8, length - 6, 3.4); b.stamp(); } else { b.poly(GOLD, (_x, y) => (y < 0 ? 4 : 2), length - 5, -1.6, length + 1, 0, length - 5, 1.6); b.stamp(); }
  b.poly(STEEL, (_x, y) => (y < -2 ? 4 : y < 1.5 ? 3 : 1), 3, -6, 5, -6.4, 11, -2, 11, 2, 5, 6.4, 3, 6); b.stamp();
  if (made) trimmed(b, c, made, [6, -3], [3, -6, 3, 6], ...[15, 17, length * 0.6, length * 0.6 + 2].map((x) => [x, -at(x) - 1, x, at(x) + 1]), ...(made === 2 ? [[4, -6, 4, 6], [length - 9, -3, length - 9, 3]] : []));
}

/** What is left in the hand once the lance has shattered: the grip, the guard and a ragged end. */
export function drawStump(b: Brush, c: Livery): void {
  b.limb(WOOD, [-15, 0], [5, 0], 2, 1.7); b.stamp();
  b.poly(c.cloth, (_x, y) => (y < -0.7 ? 3 : y < 1 ? 2 : 1), 6, -2.9, 13, -2.6, 13, 2.6, 6, 2.9);
  b.poly(CREAM, (_x, y) => (y < 0 ? 3 : 2), 13, -2.6, 24, -3.6, 18, -0.8, 27, 0.4, 18, 1, 22, 3.2, 13, 2.6); b.stamp();
  b.poly(STEEL, (_x, y) => (y < -2 ? 4 : y < 1.5 ? 3 : 1), 3, -6, 5, -6.4, 11, -2, 11, 2, 5, 6.4, 3, 6); b.stamp();
}

/** A swallow-tailed flag on the raised lance. `from` and `to` are frame points on the shaft. */
export function drawPennon(b: Brush, c: Livery, x: number, y: number, sway: number): void {
  const s = sway * 2;
  b.poly(c.cloth, (px, py) => (py < y + 2 ? 3 : px < x - 12 ? 1 : 2),
    x, y, x - 8, y - 1 + s * 0.5, x - 18, y + 1 + s, x - 13, y + 4 + s * 0.8, x - 18, y + 8 + s, x - 8, y + 7 + s * 0.4, x, y + 8);
  b.stamp();
  b.line(c.trim[3], x - 2, y + 4, x - 8, y + 3 + s * 0.4, x - 12, y + 4 + s * 0.8);
  b.stamp(null);
}

/** The house standard: a pole, a crossbar and a hanging cloth. The cloth always hangs down. */
export function drawBanner(b: Brush, c: Livery, emblem: Emblem, x: number, y: number, sway: number): void {
  const s = sway * 1.5;
  b.poly(clothOver(c, x + s * 0.4, y + 8, 8, 9), (px, py) => (px < x - 5 ? 3 : px > x + 5 + (py - y) * 0.02 ? 1 : 2),
    x - 8, y, x + 8, y, x + 8 + s * 0.5, y + 10, x + 8 + s, y + 19, x + s, y + 15, x - 8 + s, y + 19, x - 8 + s * 0.5, y + 10);
  b.stamp();
  b.line(c.trim[2], x - 7, y + 1, x - 7 + s * 0.5, y + 10, x - 7 + s, y + 17);
  b.line(c.trim[2], x + 6, y + 1, x + 6 + s * 0.5, y + 10, x + 6 + s, y + 17);
  drawEmblem(b, emblem, c, x + s * 0.4, y + 8);
  b.stamp(null);
  b.limb(GOLD, [x - 9, y - 0.5], [x + 9, y - 0.5], 1.2); b.stamp();
}

/** Round the edge of each, for the trim on a better one. */
const RIMS: Readonly<Record<Shield, readonly number[]>> = {
  tower: [-9, 3, -8.5, -11, 0, -13, 8.5, -11, 9, 3, 5.5, 10, 0, 14, -5.5, 10, -9, 3],
  kite: [-7, 3, -8, -8, -4, -12, 4, -12, 8, -8, 7, 3, 0, 15, -7, 3],
  heater: [-8, 0, -8, -9, 8, -9, 8, 0, 5, 7, 0, 11, -5, 7, -8, 0],
  round: [-8, 0, -6, -6, 0, -8, 6, -6, 8, 0, 6, 6, 0, 8, -6, 6, -8, 0],
  buckler: [-7, 0, -5, -5, 0, -7, 5, -5, 7, 0, 5, 5, 0, 7, -5, 5, -7, 0],
};
export function drawShield(b: Brush, shield: Shield, c: Livery, emblem: Emblem, made?: 1 | 2, cracked = false): void {
  plainShield(b, shield, c, emblem);
  if (made) trimmed(b, c, made, [-4, -6], RIMS[shield], ...(made === 2 ? [[-1.5, 0, 1.5, 0], [0, -1.5, 0, 1.5]] : []));
  if (cracked) {
    b.line(CREAM[3], 3, -6, 0, -1, 3, 0, 0, 6);
    b.line(IRON[0], 2, -6, -1, -1, 2, 0, -1, 6);
    b.line(IRON[0], -1, -1, -5, 1);
    b.stamp(null);
  }
}
function plainShield(b: Brush, shield: Shield, c: Livery, emblem: Emblem): void {
  switch (shield) {
    case 'tower':
      b.poly(STEEL, (x, y) => (x < -5 ? 3 : y > 10 ? 1 : x > 6 ? 1 : 2), -9, -12, 0, -14, 9, -12, 9.5, 4, 6, 11, 0, 15, -6, 11, -9.5, 4);
      b.stamp();
      if (c.pattern) {
        // A plain steel door otherwise. A house with a pattern paints it on.
        b.poly(clothOver(c, 0, -0.5, 7.5, 11), (x) => (x < -2 ? 3 : x < 4 ? 2 : 1), -7, -10, 0, -11.5, 7, -10, 7.5, 3.5, 4.5, 9, 0, 12.5, -4.5, 9, -7.5, 3.5);
        drawEmblem(b, emblem, c, 0, -1); b.stamp(null);
        return;
      }
      b.poly(c.cloth, (x) => (x < 0 ? 3 : 2), -2.5, -11, 2.5, -11, 2.5, 11, 0, 12.5, -2.5, 11);
      b.poly(c.cloth, (_x, y) => (y < -1 ? 3 : 2), -7.5, -3, 7.5, -3, 7.5, 2, -7.5, 2);
      b.stamp(null);
      b.ball(GOLD, 0, -0.5, 3); b.stamp();
      for (const [x, y] of [[-6, -9], [6, -9], [-6, 7], [6, 7]]) b.dot(STEEL[4], x, y);
      b.stamp(null);
      return;
    case 'kite':
      b.poly(c.trim, (x) => (x < 0 ? 3 : 1), -8, -8, -4, -12, 4, -12, 8, -8, 7, 3, 0, 15, -7, 3); b.stamp();
      b.poly(clothOver(c, 0, -1, 6, 9.5, CREAM, c.cloth), (x) => (x < 3 ? 3 : 2), -6, -7.5, -3, -10, 3, -10, 6, -7.5, 5, 2.5, 0, 11.5, -5, 2.5); b.stamp(null);
      drawEmblem(b, emblem, { ...c, trim: GOLD }, 0, -2); b.stamp(null);
      return;
    case 'heater':
      b.poly(c.trim, (x) => (x < 0 ? 3 : 1), -8, -9, 8, -9, 8, 0, 5, 7, 0, 11, -5, 7, -8, 0); b.stamp();
      b.poly(clothOver(c, 0, -1, 6, 7.5), (x) => (x < -2 ? 3 : x < 4 ? 2 : 1), -6, -7, 6, -7, 6, 0, 3.5, 5.5, 0, 8.5, -3.5, 5.5, -6, 0); b.stamp(null);
      drawEmblem(b, emblem, c, 0, -1); b.stamp(null);
      return;
    case 'round':
      b.ball(c.trim, 0, 0, 8.4); b.stamp();
      b.ball(clothOver(c, 0, 0, 6.2, 6.2), 0, 0, 6.2); drawEmblem(b, emblem, c, 0, 0); b.stamp(null);
      return;
    case 'buckler':
      b.ball(WOOD, 0, 0, 7.2); b.stamp();
      b.line(WOOD[1], -3, -5, -3, 5); b.line(WOOD[1], 2, -6, 2, 6); b.stamp(null);
      b.ball(STEEL, 0, 0, 2.6); b.stamp();
  }
}
