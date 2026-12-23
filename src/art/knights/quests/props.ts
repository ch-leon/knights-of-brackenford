// src/art/knights/quests/props.ts — bits and pieces more than one scene needs.
import { drawSparkles } from '../effects';
import { CREAM, GOLD, IRON, LEATHER, WOOD, type Ramp } from '../palette';
import type { Stage } from './stage';

export const STONE: Ramp = [0x47425a, 0x6d687f, 0x9793a2, 0xbdb9bf, 0xe2ded8];

export function signpost({ b }: Stage, x: number, y: number, tilt = 0): void {
  b.at(x, y, tilt, () => {
    b.limb(WOOD, [0, 0], [0, -62], 2.4, 2); b.stamp();
    const board = (at: number, long: number, way: 1 | -1, turn: number): void => b.at(0, at, turn, () => {
      b.poly(WOOD, (_x, py) => (py < -2 ? 3 : py > 3 ? 1 : 2), -5 * way, -4, long * way, -4, (long + 6) * way, 0.5, long * way, 5, -5 * way, 5); b.stamp();
      for (let i = 3; i < long - 2; i += 4) b.line(WOOD[0], i * way, 0, (i + 2) * way, i % 3 ? 0 : 1);
      b.stamp(null);
    });
    board(-54, 22, 1, -7); board(-43, 24, -1, 5); board(-32, 18, 1, 9); board(-22, 16, -1, -8);
  });
}

/** A crow, sitting, looking right. It is never on your side. */
export function crow({ b }: Stage, x: number, y: number, open = false): void {
  const k: Ramp = [0x14121f, 0x211e33, 0x322e4d, 0x4d4873, 0x7f7aa6];
  b.poly(k, 1, x - 3, y - 5, x - 13, y - 1, x - 11, y + 2, x - 2, y - 1); b.stamp();
  b.ball(k, x, y - 5, 5.4, 4.6, -20); b.ball(k, x + 4, y - 11, 3.8); b.stamp();
  b.poly(GOLD, 2, x + 7, y - 13, x + 12, y - 11 - (open ? 2 : 0), x + 7, y - 10); if (open) b.poly(GOLD, 1, x + 7, y - 10, x + 11, y - 7, x + 6, y - 8);
  b.stamp(); b.dot(0xffffff, x + 5, y - 12); b.line(GOLD[1], x, y - 1, x, y + 1); b.stamp(null);
}

/** A treasure map, or any other bad advice on parchment. */
export function map({ b }: Stage, x: number, y: number, turn = 0): void {
  b.at(x, y, turn, () => {
    b.poly(CREAM, (px) => (Math.floor((px + 12) / 6) % 2 ? 2 : 3), -12, -8, -6, -9, 0, -8, 6, -9, 12, -8, 12, 7, 6, 6, 0, 7, -6, 6, -12, 7); b.stamp();
    b.line(0x8a6a4a, -9, 3, -5, 0, -2, 2); b.line(0x8a6a4a, 0, 1, 3, -3);
    b.line(0xc8342f, 5, -5, 9, -1); b.line(0xc8342f, 9, -5, 5, -1); b.stamp(null);
  });
}

export function chest(s: Stage, x: number, y: number): void {
  const { b } = s;
  s.shadow(x, y, 17);
  b.poly(LEATHER, 1, x - 14, y - 13, x + 14, y - 13, x + 12, y - 27, x - 12, y - 27); b.stamp();
  for (const [dx, dy, r] of [[-7, -13, 5], [0, -15, 6], [7, -13, 5]] as const) b.ball(GOLD, x + dx, y + dy, r, r * 0.8);
  b.stamp();
  b.poly(WOOD, (px, py) => (Math.floor(py) % 5 === 0 ? 1 : px < x ? 3 : 2), x - 15, y - 13, x + 15, y - 13, x + 14, y, x - 14, y); b.stamp();
  for (const dx of [-10, 10]) b.poly(IRON, 3, x + dx - 1.5, y - 13, x + dx + 1.5, y - 13, x + dx + 1.5, y, x + dx - 1.5, y);
  b.poly(GOLD, 3, x - 3, y - 11, x + 3, y - 11, x + 3, y - 5, x - 3, y - 5); b.stamp(null); b.dot(0x2f1c1c, x, y - 8); b.stamp(null);
  drawSparkles(b, [[x - 15, y - 26], [x + 16, y - 20], [x + 4, y - 34]], 1);
}

const HEART = ['.r.r.', 'rRrrr', 'rrrrr', '.rrr.', '..r..'];
export function heart({ b }: Stage, x: number, y: number): void { b.grid(HEART, { r: 0xe8486f, R: 0xffb3c4 }, x, y); b.stamp(); }

const NOTE = ['..nn', '..n.', '..n.', 'nnn.', 'nn..'];
export function note({ b }: Stage, x: number, y: number, color = 0xffe9a8): void { b.grid(NOTE, { n: color }, x, y); b.stamp(); }

/** Going round a head that has just met something harder. */
export function stars({ b }: Stage, x: number, y: number): void {
  drawSparkles(b, [[x - 11, y - 1], [x + 1, y - 5], [x + 11, y]], 1);
}

/** Worried, but then it usually is. */
export function sheep({ b }: Stage, x: number, y: number, left: boolean): void {
  const d = left ? -1 : 1, wool: Ramp = [0x9a94a8, 0xc9c4cf, 0xf1ede8, 0xffffff, 0xffffff], face: Ramp = [0x1f1a2c, 0x2f2838, 0x463c4e, 0x5e5266, 0x7a6d80];
  for (const dx of [-5, 5]) b.limb(face, [x + dx, y - 5], [x + dx, y], 1.4);
  b.stamp(); for (const [dx, dy, r] of [[-6, -9, 5], [0, -11, 6], [6, -9, 5], [0, -7, 6]] as const) b.ball(wool, x + dx, y + dy, r, r * 0.85);
  b.stamp(); b.ball(face, x + 11 * d, y - 12, 4, 4.4); b.stamp(); b.dot(0xffffff, x + 12 * d, y - 13); b.dot(0xffffff, x + 10 * d, y - 13); b.stamp(null);
}
