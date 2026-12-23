// src/art/knights/quests/folk.ts — everybody else: villagers, monks, dukes and aunts. Each stands at (0, 0)
// facing right, on a sheet of its own (Stage.put), and comes up to about a knight's chin.
import { dye } from '../../../labs/art/chibi/ink';
import type { Brush, Vec } from '../brush';
import { CREAM, GOLD, IRON, LEATHER, type Ramp } from '../palette';
import { SKIN_TONES, type Skin } from '../people/face';

const INK = 0x191629, MOUTH: Ramp = [0x5a1f2c, 0x5a1f2c, 0x7a2b3c, 0x7a2b3c, 0x7a2b3c], TEAR = 0x8fd0f2;

export type Face = 'plain' | 'happy' | 'cross' | 'aghast' | 'weeping' | 'asleep';
export type Hat = 'none' | 'crown' | 'cap' | 'hood' | 'mitre' | 'veil' | 'baker' | 'straw' | 'tonsure' | 'wimple' | 'plumed';
export type Arms = 'down' | 'up' | 'out' | 'wave' | 'hips';

export interface Folk {
  /** What they wear, and what is on their head. */
  gown: number; hat?: Hat; hatColour?: number;
  hair?: number; skin?: Skin; face?: Face; arms?: Arms;
  /** Down to the ground, rather than to the knee. */
  long?: boolean; beard?: boolean;
  /** How wide they are, against anybody else. */
  wide?: number;
}
/** Where a hand is, for putting something in it. */
export const HAND: Readonly<Record<Arms, Vec>> = { down: [10, -13], up: [13, -42], out: [18, -23], wave: [15, -42], hips: [9, -16] };

export function folk(b: Brush, { gown, hat = 'none', hatColour = gown, hair = 0x5a3826, skin: tone = 'fair', face = 'plain', arms = 'down', long = false, beard = false, wide: w = 1 }: Folk): void {
  const skin = SKIN_TONES[tone], cloth = dye(gown), locks = dye(hair), felt = dye(hatColour), hem = long ? -1 : -8;
  const arm = (side: 1 | -1): void => {
    const to: Vec = side > 0 ? HAND[arms] : arms === 'up' ? [-13, -42] : arms === 'out' ? [13, -20] : arms === 'hips' ? [-9, -16] : [-10, -13];
    const from: Vec = [side * 6 * w, -25];
    if (arms === 'hips') { b.limb(cloth, from, [side * 14 * w, -20], 3); b.limb(cloth, [side * 14 * w, -20], [to[0] * w, to[1]], 2.8); } else b.limb(cloth, from, to, 3.2, 2.8);
    b.stamp(); b.ball(skin, arms === 'hips' ? to[0] * w : to[0], to[1], 2.8); b.stamp();
  };
  arm(-1);
  if (!long) for (const x of [-4, 4]) { b.limb(LEATHER, [x * w, -9], [x * w, -2], 2.6); b.limb(LEATHER, [x * w, -1.6], [x * w + 4, -1.4], 2, 1.6); }
  b.stamp();
  b.poly(cloth, (x) => (x < -3 * w ? 3 : x > 5 * w ? 1 : 2), -6 * w, -29, 6 * w, -29, 9 * w, -16, (long ? 12 : 10) * w, hem, (long ? -12 : -10) * w, hem, -9 * w, -16); b.stamp();
  b.line(cloth[0], -8.6 * w, -15, 8.6 * w, -15); if (long) for (const x of [-5, 3]) b.line(cloth[1], x * w, -12, x * w * 1.3, -2); b.stamp(null);
  if (hat === 'veil') { b.poly(CREAM, (x) => (Math.floor(x / 3) % 2 ? 3 : 4), -2, -48, -10, -40, -17, -8, -6, -10, 0, -30); b.stamp(CREAM[1]); }
  // Head, hair and whatever is on it.
  if (hat !== 'tonsure' && hat !== 'hood' && hat !== 'wimple') b.ball(locks, -1.5, -38.5, 10.6, 10.2); else if (hat === 'hood') b.ball(felt, -1.5, -38, 11.6, 11.6); else if (hat === 'wimple') { b.ball(CREAM, -0.5, -38, 11, 11); b.poly(CREAM, 2, -8, -33, 6, -29, 5, -25, -9, -25); }
  b.stamp(); b.ball(skin, 1.5, -36.5, 9, 8.6); b.stamp();
  if (hat === 'tonsure') { for (let i = 0; i < 6; i++) b.ball(locks, -8 + i * 0.6, -34 - i * 1.6, 2.4); b.stamp(); }
  if (beard) { b.ball(locks, 3, -30, 7.4, 5.4); b.stamp(); b.ball(skin, 5, -34, 4.4, 2.6); b.stamp(null); }
  switch (hat) {
    case 'crown': b.poly(GOLD, (_x, y) => (y > -45 ? 1 : 3), -8, -43, -9, -53, -5, -48, -1, -54, 3, -48, 8, -53, 8, -43); b.stamp(); b.dot(0xe8486f, -1, -45); b.dot(0x3f9ad8, 4, -45); b.stamp(null); break;
    case 'cap': b.poly(felt, (x) => (x < 0 ? 3 : 1), -11, -42, -8, -50, 5, -51, 12, -42); b.stamp(); break;
    case 'mitre': b.poly(CREAM, (x) => (x < 0 ? 3 : 2), -8, -42, -10, -54, 0, -66, 9, -54, 8, -42); b.stamp(); b.line(GOLD[2], -8, -44, 8, -44); b.line(GOLD[2], 0, -45, 0, -61); b.line(GOLD[2], -5, -53, 5, -53); b.stamp(null); break;
    case 'baker': b.poly(CREAM, 2, -8, -43, 8, -43, 8, -50, -8, -50); b.stamp(); for (const [x, y] of [[-6, -53], [0, -56], [6, -53]] as const) b.ball(CREAM, x, y, 6, 5); b.stamp(); break;
    case 'straw': b.poly(GOLD, (x) => (Math.floor(x / 2) % 2 ? 3 : 2), -7, -44, -5, -52, 5, -52, 8, -44); b.stamp(); b.poly(GOLD, 2, -15, -42, 16, -42, 13, -45, -12, -45); b.stamp(); break;
    case 'veil': for (const x of [-6, 0, 6]) b.ball([0xa33a5c, 0xd85f86, 0xf58fae, 0xffc2d4, 0xffffff], x, -47 + Math.abs(x) * 0.3, 2.8); b.stamp(); break;
    case 'plumed': b.poly(felt, 2, -9, -43, -7, -51, 7, -51, 9, -43); b.stamp(); b.poly(felt, 1, -15, -42, 16, -42, 14, -46, -13, -46); b.stamp(); b.limb(CREAM, [-5, -47], [-15, -56], 2.4, 3.4); b.limb(CREAM, [-15, -56], [-22, -52], 3.4, 1.4); b.stamp(); break;
    default: break;
  }
  const eyes = [2, 7] as const;
  if (face === 'happy') for (const x of eyes) b.line(INK, x - 1, -36, x, -37, x + 1, -36);
  else if (face === 'asleep' || face === 'weeping') for (const x of eyes) b.line(INK, x - 1, -37, x, -36, x + 1, -37);
  else for (const x of eyes) { b.dot(INK, x, -37); b.dot(INK, x, -36); if (face === 'aghast') { b.dot(0xffffff, x - 1, -38); b.dot(INK, x, -38); } }
  if (face === 'cross') { b.line(IRON[0], 0, -41, 3, -39); b.line(IRON[0], 9, -41, 6, -39); }
  if (face === 'weeping') for (const x of eyes) { b.line(TEAR, x, -35, x, -30); b.dot(0xffffff, x, -33); }
  b.stamp(null);
  if (face === 'aghast' || face === 'weeping') { b.ball(MOUTH, 5, -31.5, 1.8, 2); b.stamp(null); } else if (face === 'happy') { b.line(MOUTH[0], 3, -33, 4, -32, 6, -32, 7, -33); b.stamp(null); } else if (face !== 'asleep') { b.line(MOUTH[0], 3, -32, 6, face === 'cross' ? -33 : -32); b.stamp(null); }
  b.ball(skin, 11, -35, 2, 1.8); b.stamp(null);
  arm(1);
}
