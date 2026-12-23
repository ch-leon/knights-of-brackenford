// src/art/knights/quests/court.ts — weddings and court: a hall, a very tall cake, and people watching.
import { noise2, shade } from '../../pixel';
import { dye } from '../../../labs/art/chibi/ink';
import { drawEmblem } from '../gear';
import { CREAM, GOLD, SKIN, TAN, WOOD, type Ramp } from '../palette';
import { heart, stars } from './props';
import { enter, type Scene } from './scene';
import type { Spot } from './cast';
import type { Stage } from './stage';

export const ICING: Ramp = [0xb98a9c, 0xe3b7c0, 0xfbe3df, 0xfff6ee, 0xffffff];
const GOWNS = [0x7b4fa3, 0x2f8f83, 0xc9533f, 0x4a6bbd, 0xb8862f, 0x9c3f6e, 0x5c8a3a];

export function hall(s: Stage): void {
  const wall = 0x9c8fa0;
  for (let y = 0; y < 112; y++) for (let x = 0; x < 256; x++) {
    const row = Math.floor(y / 8), off = (row % 2) * 9, n = noise2(Math.floor((x + off) / 18), row, 51);
    s.out.set(x, y, y % 8 === 0 || (x + off) % 18 === 0 ? shade(wall, 0.78) : n < 0.25 ? shade(wall, 0.92) : n > 0.85 ? shade(wall, 1.07) : wall);
  }
  // Three tall windows, and the light they let in.
  for (const cx of [52, 128, 204]) {
    for (let y = 10; y < 74; y++) for (let x = -14; x <= 14; x++) {
      const arch = y < 26 ? 14 - ((26 - y) ** 2) / 19 : 14;
      if (Math.abs(x) > arch) continue;
      const lead = Math.abs(x) > arch - 2 || x === 0 || y % 13 === 0 || y < 12 || y > 71;
      const pane = [0x7fc4dd, 0xf6d98a, 0xe59a9a, 0xa9d79a][Math.floor(noise2(Math.floor((x + 14) / 7), Math.floor(y / 13), cx) * 4)]!;
      s.out.set(cx + x, y, lead ? 0x5a4d66 : (x + y) % 9 < 2 ? shade(pane, 1.15) : pane);
    }
  }
  for (let y = 112; y < 160; y++) for (let x = 0; x < 256; x++) {
    const slope = (x - 128) * (1 + (y - 112) / 60), tile = (Math.floor(slope / 26 + 40) + Math.floor(Math.sqrt(y - 111) * 1.1)) % 2;
    s.out.set(x, y, y < 114 ? 0x5a4d66 : tile ? 0xb7a48f : 0xcdbba2);
  }
}

/** Guests, from the waist up, with opinions. */
export function guests({ b }: Stage, mood: 'polite' | 'delighted' | 'aghast'): void {
  for (let i = 0; i < 7; i++) {
    const x = 18 + i * 25 + (i % 2) * 3, y = 116 - (i % 3) * 3, gown = dye(GOWNS[i]!), skin = i % 3 === 1 ? TAN : SKIN, up = mood === 'delighted' ? 3 : 0;
    b.poly(gown, (px) => (px < x - 3 ? 3 : px > x + 5 ? 1 : 2), x - 6, y - 18 - up, x + 6, y - 18 - up, x + 9, y, x - 9, y); b.stamp();
    if (mood === 'delighted') { b.limb(gown, [x - 6, y - 17], [x - 10, y - 28], 2.2); b.limb(gown, [x + 6, y - 17], [x + 10, y - 28], 2.2); b.stamp(); }
    if (i % 2) { b.ball(dye([0x5a3826, 0xd9a441, 0x3a2a35][i % 3]!), x, y - 25 - up, 7.6, 7.4); b.stamp(); }
    b.ball(skin, x, y - 24 - up, 6.4, 6.2); b.stamp();
    if (i % 2) b.poly(gown, 3, x - 6, y - 28 - up, x + 6, y - 28 - up, x + 2, y - 42 - up, x, y - 43 - up);
    else b.poly(dye(GOWNS[(i + 3) % 7]!), (_px, py) => (py < y - 32 - up ? 3 : 1), x - 8, y - 28 - up, x - 5, y - 34 - up, x + 5, y - 34 - up, x + 8, y - 28 - up);
    b.stamp();
    for (const dx of [-2, 3]) { b.dot(0x191629, x + dx, y - 24 - up); if (mood === 'aghast') b.dot(0x191629, x + dx, y - 25); }
    if (mood === 'aghast') b.ball([0x5a1f2c, 0x5a1f2c, 0x5a1f2c, 0x5a1f2c, 0x5a1f2c], x + 1, y - 20, 1.7, 2);
    else b.line(0x74383a, x - 1, y - 21 - up, x + 2, y - 21 - up);
    b.stamp(null);
  }
}

export function cake(s: Stage, x: number, y: number): void {
  const { b } = s;
  for (const [w, top, h] of [[19, 0, 13], [14, 13, 12], [9, 25, 11]] as const) {
    b.poly(ICING, (px) => (px < x - w * 0.4 ? 3 : px > x + w * 0.5 ? 1 : 2), x - w, y - top, x - w, y - top - h, x + w, y - top - h, x + w, y - top); b.stamp();
    for (let i = -w + 3; i < w - 1; i += 5) b.ball(ICING, x + i, y - top - h + 2, 2.6, 3, 0, 0.3);
    b.stamp(ICING[1]);
    for (let i = -w + 5; i < w - 2; i += 7) b.dot(0xd8375e, x + i, y - top - 3);
    b.stamp(null);
  }
  heart(s, x, y - 41);
}

export function ruins({ b }: Stage, x: number, y: number): void {
  for (const [dx, dy, rx, ry] of [[-19, -4, 12, 6], [14, -5, 16, 8], [-2, -7, 14, 9], [27, -2, 9, 4]] as const) b.ball(ICING, x + dx, y + dy, rx, ry);
  b.stamp();
  // One tier got away.
  b.at(x + 38, y - 4, 64, () => { b.poly(ICING, (_px, py) => (py < -4 ? 3 : 2), -9, -11, 9, -11, 9, 0, -9, 0); b.stamp(); for (let i = -6; i < 9; i += 5) b.ball(ICING, i, -10, 2.4, 2.8, 0, 0.3); b.stamp(ICING[1]); });
  for (let i = 0; i < 14; i++) b.dot(i % 3 ? 0xd8375e : 0xc58a4a, x - 24 + noise2(i, 1, 61) * 54, y - 11 + noise2(i, 2, 61) * 9);
  b.stamp(null);
}

export const court: Scene = {
  says: {
    away: '{party} bowing in a great hall, holding out a flower, in front of a tall cake and a row of guests.',
    won: '{party} cheering in a shower of petals. The guests have their hands in the air and the cake is still standing.',
    lost: '{party} sitting in what used to be the cake. The guests look on, aghast.',
  },
  paint(s, cast) {
    const { b } = s, { ending, c } = cast, lost = ending === 'lost', won = ending === 'won';
    hall(s);
    for (const x of [90, 166]) {
      b.poly(c.cloth, (px) => (px < x - 5 ? 3 : px > x + 6 ? 1 : 2), x - 11, 8, x + 11, 8, x + 11, 52, x, 60, x - 11, 52); b.stamp();
      b.line(c.trim[2], x - 9, 9, x - 9, 51, x, 57, x + 9, 51, x + 9, 9); drawEmblem(b, cast.who[0]?.look.emblem ?? 'cross', c, x, 30); b.stamp(null);
      b.limb(GOLD, [x - 13, 7], [x + 13, 7], 1.4); b.stamp();
    }
    for (let i = 0; i < 26; i++) { const x = i * 10 + 2, y = 4 + Math.sin((i % 6.5) / 6.5 * Math.PI) * 9; b.poly(i % 2 ? c.trim : CREAM, 3, x - 4, y, x + 4, y, x, y + 7); }
    b.stamp();
    guests(s, lost ? 'aghast' : won ? 'delighted' : 'polite');
    // The carpet, in your liege's red.
    for (let y = 126; y < 156; y++) for (let x = 0; x < 256; x++) s.out.set(x, y, y < 128 || y > 153 ? 0xe3aa35 : y === 128 || y === 153 ? 0x6b1f33 : noise2(x, y, 52) < 0.12 ? 0x9a2c45 : 0xb03850);
    if (!lost) {
      s.shadow(218, 146, 34);
      b.poly(WOOD, 1, 192, 128, 196, 128, 196, 146, 192, 146); b.poly(WOOD, 1, 240, 128, 244, 128, 244, 146, 240, 146); b.stamp();
      b.poly(CREAM, (px, py) => (py < 125 ? 4 : Math.floor(px / 6) % 2 ? 2 : 3), 186, 120, 250, 120, 252, 138, 246, 135, 239, 138, 232, 135, 225, 138, 218, 135, 211, 138, 204, 135, 197, 138, 184, 138); b.stamp();
      cake(s, 218, 124);
    } else {
      // The table went too.
      s.shadow(196, 150, 44);
      b.at(226, 146, -24, () => b.poly(WOOD, (_px, py) => (py < -3 ? 3 : 1), -30, -5, 30, -5, 30, 1, -30, 1)); b.at(168, 150, 38, () => b.poly(WOOD, 2, -2, -20, 2, -20, 2, 0, -2, 0)); b.stamp();
      ruins(s, 150, 152);
    }
    const spots: readonly Spot[] = won
      ? [{ x: 134, y: 148, pose: 'cheer' }, { x: 84, y: 146, pose: 'cheer' }, { x: 44, y: 150, pose: 'cheer' }, { x: 166, y: 156, pose: 'cheer', flip: true }]
      : lost ? [{ x: 146, y: 148, pose: 'sit' }, { x: 84, y: 152, pose: 'flat' }, { x: 200, y: 150, pose: 'sit', flip: true }, { x: 40, y: 146, pose: 'sit' }]
        : [{ x: 134, y: 149, pose: 'bow' }, { x: 84, y: 148, pose: 'stand' }, { x: 44, y: 150, pose: 'stand' }, { x: 164, y: 156, pose: 'stand' }];
    const [lead] = enter(s, cast, spots);
    if (ending === 'away' && lead) {
      const [x, y] = [lead.hand[0] + 11, lead.hand[1] - 4];
      b.line(0x3f7d3a, x - 8, y + 3, x, y); b.stamp(); b.ball(dye(0xe8486f), x + 1, y - 1, 3.6); b.stamp(); b.dot(0xffd76a, x + 1, y - 1); b.stamp(null);
    }
    if (won) { s.scatter([0xf7a8c0, 0xffffff, 0xe8486f, GOLD[3]], 90, 8, 4, 150); heart(s, 112, 70); heart(s, 158, 78); heart(s, 136, 60); }
    if (lost && lead) {
      const [x, y] = lead.head;
      for (const [dx, dy, r] of [[-5, -8, 5], [3, -10, 6], [9, -6, 4]] as const) b.ball(ICING, x + dx, y + dy, r, r * 0.8);
      b.stamp(); b.dot(0xd8375e, x + 3, y - 14); b.stamp(); b.ball(ICING, 170, 149, 9, 5); b.ball(ICING, 134, 152, 10, 4); b.stamp();
      stars(s, x + 2, y - 20);
    }
  },
};
