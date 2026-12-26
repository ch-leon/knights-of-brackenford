// src/art/knights/quests/dragonWedding.ts — "The dragon is getting married". One family is flammable.
import { dye } from '../../../labs/art/chibi/ink';
import { bayer, noise2 } from '../../pixel';
import { GOLD, SKIN, WOOD, type Ramp } from '../palette';
import { beat } from './beat';
import { dragon, DUSK, EMBER } from './beasts';
import { heart, note } from './props';
import { enter, type Scene } from './scene';
import type { Stage } from './stage';

const LAWN: Ramp = [0x20383f, 0x33594b, 0x4d7c55, 0x7ba564, 0xc4d98c];

/** The in-laws, dressed for it. In the pond, only the hats have to survive. */
function inlaw({ b }: Stage, x: number, y: number, i: number, shocked: boolean, lift: number, duck = 0): void {
  const c = dye([0xc9533f, 0x3a78b4, 0xb8862f, 0x7b4fa3][i % 4]!);
  b.poly(c, (px) => (px < x - 1 ? 3 : px > x + 4 ? 1 : 2), x - 6, y - 17, x + 6, y - 17, x + 8, y, x - 8, y); b.stamp();
  // Keep the bottom of the dress submerged while the head ducks under the brim.
  y += duck;
  b.ball(SKIN, x, y - 23, 6.2); b.stamp();
  b.ball(c, x, y - 29 - lift, 9, 3); b.ball(c, x, y - 32 - lift, 5, 4); b.stamp(); for (const e of [-2, 2]) b.dot(0x191629, x + e, y - 23);
  if (shocked) b.ball([0x5a1f2c, 0x5a1f2c, 0x5a1f2c, 0x5a1f2c, 0x5a1f2c], x, y - 19, 1.5, 2); else b.line(0x74383a, x - 1, y - 20, x + 1, y - 20); b.stamp(null);
}

export const dragonWedding: Scene = {
  says: {
    away: '{party} at a dragon wedding, standing between the happy couple and the in-laws. The bride is purple and the groom is wearing a bow tie.',
    won: '{party} dancing under the lanterns with two dragons in love. The in-laws are dry and nothing is on fire.',
    lost: '{party} singed all over beside a pond full of wedding guests. The groom looks mortified, and the arch is on fire.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won', deep = 0x274b6b, light = 0x8fb4cf;
    s.sky([0x2a2a5c, 0x4b3f7c, 0x8a5a92, 0xdc8b8c, 0xffc98a], 0, 98);
    for (let i = 0; i < 26; i++) s.out.set(noise2(i, 1, 101) * 256, noise2(i, 2, 101) * 44, 0xfff3d0);
    // Ember Fell, smoking gently behind it all.
    s.out.fillPoly([{ x: 60, y: 100 }, { x: 112, y: 44 }, { x: 122, y: 48 }, { x: 134, y: 44 }, { x: 196, y: 100 }], 0x54406f, (x, y) => (y < 50 && bayer(x, y) < 0.6 ? 0xf07a4c : x < 118 ? 0x6a4f82 : 0x54406f));
    s.hill(0x46466f, 88, 4, 3); s.ground(LAWN, s.hill(0, 100, 2, 6), 102);
    // The pond the in-laws were sat beside, for a reason.
    const pond = (from: number, x0: number, x1: number): void => { for (let y = from; y < 142; y++) { const half = Math.sqrt(Math.max(0, 1 - ((y - 127) / 15) ** 2)) * 46; s.water(deep, light, y, y + 1, Math.max(0, x0, 46 - half), Math.min(x1, 46 + half)); } };
    s.oval(0x1f3d4a, 46, 128, 50, 17, 1); pond(112, 0, 256);
    // Lanterns on a string.
    for (let x = 0; x < 256; x++) s.out.set(x, 20 + Math.sin(((x % 64) / 64) * Math.PI) * 10, 0x2a1d2b);
    for (let i = 0; i < 12; i++) { const x = 11 + i * 21.4, y = 26 + Math.sin(((x % 64) / 64) * Math.PI) * 10; b.ball([0xb5562a, 0xf39a35, 0xffc75a, 0xffe69a, 0xffffff], x, y, 4, 5); b.stamp(); }
    // The arch.
    for (const x of [168, 246]) { b.limb(WOOD, [x, 128], [x, 58], 2.6); b.stamp(); }
    for (let i = 0; i <= 14; i++) { const a = Math.PI * (1 + i / 14), x = 207 + Math.cos(a) * 40, y = 60 + Math.sin(a) * 22; b.ball(dye(lost ? 0x4a3f4a : [0xf58fae, 0xffffff, 0x5aa352][i % 3]!), x, y, 5.4); b.stamp(); }
    if (lost) for (let i = 0; i < 6; i++) { const x = 172 + i * 14, y = 44 - Math.sin((i / 5) * Math.PI) * 10; b.poly([0xd8432b, 0xf07a2c, 0xffb03a, 0xffdc6a, 0xfffbd8], 2, x - 5, y, x - 3, y - 12, x, y - 6, x + 3, y - 17, x + 6, y); b.stamp(0x8a2320); b.poly([0xd8432b, 0xf07a2c, 0xffb03a, 0xffdc6a, 0xfffbd8], 4, x - 2, y, x + 1, y - 7, x + 3, y); b.stamp(null); }

    s.shadow(186, 132, 26); s.shadow(232, 132, 24);
    s.action((ms) => {
      // A gasp, a dance, or hats left bobbing above the pond.
      const breath = beat(ms, 60, 310, 540);
      s.put(won ? 182 : 178, 132, false, (k) => dragon(k, { skin: DUSK, size: 0.86, mood: won ? breath > 0.5 ? 'calm' : 'happy' : lost ? 'cross' : 'calm', dress: 'veil' }));
      s.put(won ? 232 : 238, 132, true, (k) => dragon(k, { skin: EMBER, size: 0.94, mood: won ? 'happy' : lost ? 'startled' : 'calm', dress: 'tie', puff: !won && breath > 0.3 }));
      if (won) {
        const up = Math.round(10 * beat(ms, 360, 820, 1540));
        heart(s, 207, 42 - up); heart(s, 200, 30 - up); heart(s, 216, 26 - up);
        note(s, 92, 58 - up); note(s, 106, 46 - up); note(s, 70, 50 - up);
      }
      for (let i = 0; i < (lost ? 4 : 3); i++) {
        const t = ms - ((lost ? 3 : 2) - i) * 110;
        const move = beat(t, 240, 460, 780) + (won ? beat(t, 820, 1030, 1260) : 0);
        const lift = Math.round((won ? 3 : 11) * beat(t, 350, 610, 1030));
        if (lost) {
          const x = 16 + i * 20, y = 134 + (i % 2) * 5;
          inlaw(s, x, y, i, true, lift, Math.round(12 * move));
          pond(y - 10, x - 10, x + 11);
          s.oval(light, x, y - 10, 10 + 3 * move, 2, 0.7);
        } else {
          inlaw(s, 16 + i * 21, 110 + (i % 2) * 3 - Math.round((won ? 9 : 4) * move), i, !won && move > 0.1, lift);
        }
      }
    });
    const at = enter(s, cast, won
      ? [{ x: 122, y: 149, pose: 'cheer' }, { x: 78, y: 151, pose: 'cheer' }, { x: 160, y: 155, pose: 'cheer', flip: true }, { x: 38, y: 154, pose: 'cheer' }]
      : lost ? [{ x: 122, y: 150, pose: 'sit', state: 'sooty' }, { x: 170, y: 155, pose: 'flat', state: 'sooty' }, { x: 88, y: 156, pose: 'sit', state: 'sooty' }, { x: 220, y: 155, pose: 'sit', state: 'sooty' }]
        : [{ x: 122, y: 149, pose: 'stand' }, { x: 84, y: 153, pose: 'stand' }, { x: 158, y: 155, pose: 'stand', flip: true }, { x: 44, y: 155, pose: 'stand' }]);
    if (lost) for (const p of at) if (p) for (const [dx, dy, r] of [[-4, -20, 3], [2, -27, 4], [-1, -36, 5]] as const) { b.ball([0x4a4556, 0x5d5768, 0x77717f, 0x918b97, 0xb0aab2], p.head[0] + dx, p.head[1] + dy, r); b.stamp(); }
    if (won) s.scatter([0xf7a8c0, 0xffffff, GOLD[3]], 60, 12, 30, 150);
  },
};
