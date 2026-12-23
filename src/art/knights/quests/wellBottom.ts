// src/art/knights/quests/wellBottom.ts — "The well that answers back", seen from the bottom.
import { bayer, mix, noise2 } from '../../pixel';
import { GOLD, IRON, WOOD } from '../palette';
import { stars } from './props';
import { enter, type Scene } from './scene';
import type { Spot } from './cast';
import type { Stage } from './stage';

/** An enchanted key with strong opinions. */
function key({ b }: Stage, x: number, y: number, turn: number, mood: 'talking' | 'happy' | 'smug'): void {
  b.at(x, y, turn, () => {
    b.limb(GOLD, [0, 12], [0, 44], 3); b.poly(GOLD, 2, 2, 30, 13, 30, 13, 35, 7, 35, 7, 38, 13, 38, 13, 44, 2, 44); b.stamp();
    for (const [dx, dy] of [[-12, 0], [12, 0], [0, -12]] as const) b.ball(GOLD, dx, dy, 9);
    b.ball(GOLD, 0, 1, 15, 14); b.stamp(); b.ball(GOLD, 0, 1, 11, 10, 0, 0.3); b.stamp(GOLD[1]);
  });
  const ink = 0x3a1f1c;
  for (const dx of [-5, 5]) { if (mood === 'happy') b.line(ink, x + dx - 3, y, x + dx, y - 3, x + dx + 3, y); else { b.ball([ink, ink, ink, ink, ink], x + dx, y - 1, 1.8, 2.8); b.dot(0xffffff, x + dx, y - 3); } if (mood === 'smug') b.line(ink, x + dx - 3, y - 5, x + dx + 3, y - 5 + (dx < 0 ? 2 : -2)); }
  if (mood === 'talking') b.ball([0x5a1f2c, 0x5a1f2c, 0x5a1f2c, 0x5a1f2c, 0x5a1f2c], x, y + 6, 3, 2.6); else b.line(ink, x - 4, y + 5, x, y + 7, x + 5, y + (mood === 'smug' ? 4 : 5));
  b.stamp(null);
}

export const wellBottom: Scene = {
  says: {
    away: '{party} at the bottom of a well, being given advice by a large golden key with a face.',
    won: '{party} cheering at the bottom of the well with a golden key, which looks delighted to have company.',
    lost: '{party} in deep water at the bottom of the well with a snapped rope. A golden key looks smug.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won', deep = 0x1d4a66, light = 0x7cc0cc;
    // Looking up a curved shaft: courses of stone, darker towards the sides.
    for (let y = 0; y < 160; y++) for (let x = 0; x < 256; x++) {
      const t = (x - 128) / 128, round = Math.asin(Math.max(-1, Math.min(1, t))), bend = Math.sqrt(Math.max(0, 1 - t * t)) * 10, row = Math.floor((y + bend) / 13), off = (row % 2) * 0.13;
      const joint = (y + bend) % 13 < 1.2 || (((round + off + 4) % 0.26) < 0.018), n = noise2(Math.floor((round + off + 4) / 0.26), row, 131), c = joint ? 0x3a4058 : n < 0.3 ? 0x687089 : n > 0.8 ? 0x858da2 : 0x767e95;
      const moss = noise2(x >> 2, y >> 2, 132) < (y - 60) / 320, side = Math.abs(t) * 0.75 + bayer(x, y) * 0.12;
      s.out.set(x, y, mix(moss && !joint ? 0x55885a : c, 0x151a38, Math.min(0.85, Math.floor(side * 6) / 6)));
    }
    // Daylight, a long way up, and the bucket that got them here.
    for (let y = 0; y < 150; y++) { const half = 22 + y * 0.42; for (let x = Math.floor(128 - half); x < 128 + half; x++) if (bayer(x, y) < 0.7) s.out.set(x, y, 0xfff0c0, 0.2 * (1 - y / 190)); }
    s.oval(0xdff3ff, 128, 0, 30, 9, 1); s.oval(0xffffff, 122, 0, 18, 5, 1);
    for (let y = 134; y < 160; y++) for (let x = 0; x < 256; x++) if (y > 137 - Math.sqrt(Math.max(0, 1 - ((x - 128) / 132) ** 2)) * 6) s.out.set(x, y, noise2(x >> 2, y >> 1, 133) < 0.25 ? 0x4a5269 : (x + y) % 11 === 0 ? 0x747c90 : 0x5b637a);
    const kx = won ? 184 : 196, ky = won ? 60 : lost ? 54 : 58;
    const end = lost ? 50 : 104; b.line(WOOD[4], 98, 0, 98, end); b.line(WOOD[2], 99, 0, 99, end); b.stamp();
    if (lost) { for (const dx of [-3, 0, 3]) b.line(WOOD[4], 98, end, 98 + dx, end + 5); b.stamp(); }
    else { b.poly(WOOD, (px) => (Math.floor(px) % 5 === 0 ? 1 : px < 98 ? 3 : 2), 86, 110, 111, 110, 108, 130, 89, 130); b.stamp(); b.limb(IRON, [87, 110], [98, 101], 1); b.limb(IRON, [110, 110], [98, 101], 1); b.stamp(); b.poly(IRON, 3, 87, 116, 110, 116, 110, 118, 87, 118); b.stamp(null); }
    // It glows, and it knows.
    for (const [r, a] of [[46, 0.12], [34, 0.16], [24, 0.22]] as const) s.oval(0xffe27a, kx, ky, r, r, a);
    key(s, kx, ky, won ? 12 : -10, won ? 'happy' : lost ? 'smug' : 'talking');
    if (ending === 'away') { b.poly([0xffffff, 0xffffff, 0xfffbef, 0xffffff, 0xffffff], 2, 128, 28, 166, 28, 166, 49, 174, 55, 158, 52, 128, 52); b.stamp(); for (let i = 0; i < 4; i++) b.line(0x8a7a8a, 132, 33 + i * 5, i % 2 ? 154 : 162, 33 + i * 5); b.stamp(null); }
    if (lost) {
      s.water(deep, light, 122);
      const spots: readonly Spot[] = [{ x: 122, y: 164, pose: 'cheer', bare: true }, { x: 66, y: 172, pose: 'point', bare: true }, { x: 176, y: 172, pose: 'cheer', bare: true, flip: true }, { x: 32, y: 166, pose: 'cheer', bare: true }], at = enter(s, cast, spots);
      spots.forEach((p, i) => { if (at[i]) s.wade(deep, light, p.x, p.y, 24, 23); });
      if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 14);
      return;
    }
    enter(s, cast, won
      ? [{ x: 134, y: 151, pose: 'cheer' }, { x: 82, y: 152, pose: 'cheer' }, { x: 184, y: 153, pose: 'cheer', flip: true }, { x: 40, y: 152, pose: 'cheer' }]
      : [{ x: 140, y: 151, pose: 'point' }, { x: 86, y: 153, pose: 'stand' }, { x: 48, y: 151, pose: 'stand' }, { x: 180, y: 155, pose: 'stand', flip: true }]);
  },
};
