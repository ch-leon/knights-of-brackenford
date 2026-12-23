// src/art/knights/quests/monster.ts — monsters: dark woods, and something in them that hums.
import { noise2 } from '../../pixel';
import { LEATHER, WOOD, type Ramp } from '../palette';
import { note, stars } from './props';
import { enter, type Scene } from './scene';
import type { Spot } from './cast';
import type { Stage } from './stage';

const FLOOR: Ramp = [0x252a33, 0x37463c, 0x526a47, 0x718a55, 0xa9bd78];
const BARK: Ramp = [0x1f1a2c, 0x372d40, 0x534556, 0x77636b, 0xa48d86];
const SHAG: Ramp = [0x261d42, 0x3f2f66, 0x5f4790, 0x8566b4, 0xb99be0];
const TOOTH: Ramp = [0x9a8f86, 0xcfc4ac, 0xf2ead2, 0xfffbee, 0xffffff];
const GLOW = [0xffc94a, 0xffe27a, 0xfff3b0] as const;

/** A bare, crooked tree, up off the top of the picture. */
function trunk({ b }: Stage, x: number, y: number, w: number, seed: number): void {
  const lean = (noise2(seed, 1, 71) - 0.5) * 22, side = seed % 2 ? 1 : -1;
  b.poly(BARK, (px, py) => { const t = (px - x - (lean * (y - py)) / y) / w; return (Math.floor(px * 0.8 + Math.sin(py / 7) * 2) % 5 === 0 ? 0 : t < -0.35 ? 3 : t < 0.35 ? 2 : 1); },
    x - w * 1.7, y, x - w, y - 12, x + lean * 0.6 - w * 0.8, y * 0.45, x + lean - w * 0.7, -2, x + lean + w * 0.7, -2, x + lean * 0.6 + w * 0.8, y * 0.45, x + w, y - 12, x + w * 1.9, y);
  const from = y * 0.42;
  b.limb(BARK, [x + lean * 0.55, from], [x + lean * 0.55 + 20 * side, from - 16], w * 0.42, w * 0.22); b.limb(BARK, [x + lean * 0.55 + 20 * side, from - 16], [x + lean * 0.55 + 25 * side, from - 34], w * 0.22, 0.8);
  b.limb(BARK, [x + lean * 0.55 + 14 * side, from - 11], [x + lean * 0.55 + 34 * side, from - 13], w * 0.2, 0.7);
  b.stamp();
}

function boot({ b }: Stage, x: number, y: number, turn = 0): void {
  b.at(x, y, turn, () => { b.limb(LEATHER, [0, -8], [0, -2], 2.6); b.limb(LEATHER, [0, -2], [6, -1.6], 2.4, 2); b.stamp(); b.line(WOOD[4], -2, -9, 2, -9); b.stamp(null); });
}

/** The thing itself. Mostly eyes and good intentions. `y` is the ground it stands on. */
function beast(s: Stage, x: number, y: number, mood: 'lurking' | 'fleeing' | 'grinning'): void {
  const { b } = s, flee = mood === 'fleeing', grin = mood === 'grinning';
  b.at(x, y, flee ? 9 : 0, () => {
    for (const side of [-1, 1]) { b.limb(SHAG, [side * 25, -8], [side * 26, -2], 9, 10); b.limb(SHAG, [side * 33, -46], flee ? [side * 46, -76] : [side * 44, -20], 8, 9); }
    b.stamp();
    b.ball(SHAG, 0, -40, 39, 38); b.ball(SHAG, 0, -66, 30, 25); b.stamp();
    // Fur, in tufts, over the shoulders and down the front.
    for (let i = 0; i < 74; i++) {
      const a = noise2(i, 1, 72) * Math.PI * 2, r = Math.sqrt(noise2(i, 2, 72)) * 34, fx = Math.cos(a) * r, fy = -42 + Math.sin(a) * r * 1.1;
      b.line(SHAG[fx < 0 ? (i % 3 ? 3 : 1) : i % 3 ? 1 : 3], fx - 2, fy - 3, fx, fy + 1, fx + 2, fy - 3);
    }
    b.stamp(null);
    for (const side of [-1, 1]) { b.limb(TOOTH, [side * 17, -86], [side * 27, -96], 3.6, 2.4); b.limb(TOOTH, [side * 27, -96], [side * 25, -105], 2.4, 0.9); }
    b.stamp();
    // Its mouth: humming, or not humming.
    if (grin) {
      b.poly([0x2a0f1e, 0x2a0f1e, 0x4a1a2c, 0x4a1a2c, 0x4a1a2c], 1, -21, -53, 21, -53, 15, -39, 0, -34, -15, -39); b.stamp();
      for (let i = -16; i <= 16; i += 8) b.poly(TOOTH, 3, i - 3, -53, i + 3, -53, i, -46);
      b.stamp(null);
    } else { b.ball([0x2a0f1e, 0x2a0f1e, 0x3a1424, 0x4a1a2c, 0x4a1a2c], 0, flee ? -47 : -49, flee ? 8 : 4, flee ? 7 : 3.4); b.poly(TOOTH, 3, -7, -53, -3, -53, -5, -48); b.stamp(); }
  });
}
const EYES = { lurking: [0, 0], fleeing: [10, 1], grinning: [-2, 0] } as const;
/** Painted after dark, because they are what you see first. */
function eyes({ b }: Stage, x: number, y: number, mood: keyof typeof EYES): void {
  const [ox, oy] = EYES[mood], big = mood === 'fleeing' ? 11 : 9.5;
  for (const side of [-1, 1]) {
    const ex = x + ox + side * 13, ey = y - 68 + oy;
    b.ball([GLOW[0], GLOW[0], GLOW[1], GLOW[2], 0xffffff], ex, ey, big, big, 0, 0.3); b.stamp();
    const look = mood === 'fleeing' ? [-4, 1] : mood === 'grinning' ? [-1, 4] : [-4, 3];
    b.ball([0x191629, 0x191629, 0x191629, 0x2f2850, 0x2f2850], ex + look[0]!, ey + look[1]!, mood === 'fleeing' ? 2.6 : 4.2); b.dot(0xffffff, ex + look[0]! - 1, ey + look[1]! - 2); b.stamp(null);
    if (mood === 'grinning') { b.poly(SHAG, 1, ex - 11, ey - 12, ex + 11, ey - 12, ex + 11, ey - (side < 0 ? 2 : 7), ex - 11, ey - (side < 0 ? 7 : 2)); b.stamp(SHAG[0]); }
  }
}

export const monster: Scene = {
  says: {
    away: '{party} in the dark woods with a lantern. Right behind the trees, something enormous is humming and watching.',
    won: '{party} cheering as the sun comes up. Something enormous is leaving through the trees, looking back.',
    lost: '{party} in a heap on the forest floor. Something enormous is grinning.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    s.sky(won ? [0x86a9cf, 0xc6c9d2, 0xffdfae, 0xffcf8a] : [0x4c5a8c, 0x5f6f9c, 0x7d8aac], 0, 112);
    if (!won) { b.ball([0xe9ecd8, 0xe9ecd8, 0xf5f4e0, 0xfffdee, 0xffffff], 40, 26, 12); b.stamp(null); }
    // Trees behind trees, paler as they go back.
    for (const [n, w, color] of [[17, 3, won ? 0xb5a48f : 0x6b7595], [11, 5, won ? 0x8d7f78 : 0x56607f]] as const) {
      for (let i = 0; i < n; i++) { const x = (i + noise2(i, n, 73)) * (256 / n), t = (noise2(i, n, 74) - 0.5) * 14; s.out.fillPoly([{ x: x - w, y: 116 }, { x: x + t - w * 0.6, y: 0 }, { x: x + t + w * 0.6, y: 0 }, { x: x + w, y: 116 }], color); }
    }
    s.ground(FLOOR, s.hill(0, 110, 3, 5), 31);
    const mood = won ? 'fleeing' : lost ? 'grinning' : 'lurking', bx = won ? 206 : lost ? 176 : 196, by = won ? 118 : lost ? 132 : 124;
    beast(s, bx, by, mood);
    trunk(s, won ? 248 : 240, 132, 9, 3); trunk(s, 14, 134, 11, 4); if (!lost) trunk(s, 156, 120, 6, 6);
    // Left shoes, and only left shoes.
    for (const [x, y, a] of [[88, 122, 0], [222, 142, -30], [236, 148, 14], [62, 128, 80], [206, 146, 6]] as const) boot(s, x, y, a);

    const spots: readonly Spot[] = won
      ? [{ x: 118, y: 148, pose: 'cheer' }, { x: 70, y: 144, pose: 'cheer' }, { x: 164, y: 152, pose: 'cheer', flip: true }, { x: 38, y: 152, pose: 'cheer' }]
      : lost ? [{ x: 104, y: 150, pose: 'flat' }, { x: 48, y: 144, pose: 'sit' }, { x: 152, y: 153, pose: 'sit', flip: true }, { x: 74, y: 156, pose: 'sit' }]
        : [{ x: 112, y: 149, pose: 'ready' }, { x: 68, y: 145, pose: 'stand' }, { x: 36, y: 152, pose: 'stand' }, { x: 148, y: 154, pose: 'ready' }];
    const at = enter(s, cast, spots);
    if (!won) {
      s.dark(0x12132e, lost ? 0.5 : 0.6, [{ x: lost ? 118 : 92, y: 138, r: lost ? 110 : 92 }, { x: bx, y: by - 66, r: 40 }, { x: 40, y: 26, r: 30 }]);
      const [lx, ly] = [lost ? 130 : 88, 157];
      b.limb([0x5a2a1a, 0xb5562a, 0xf39a35, 0xffd46a, 0xfff6c8], [lx, ly - 5], [lx, ly - 9], 3.6, 2.6); b.stamp(); b.limb(LEATHER, [lx - 3, ly - 13], [lx + 3, ly - 13], 1.2); b.limb(LEATHER, [lx - 4, ly - 1], [lx + 4, ly - 1], 1.2); b.stamp();
      eyes(s, bx, by, mood);
    } else eyes(s, bx, by, mood);
    if (ending === 'away') { note(s, 228, 28); note(s, 238, 44); note(s, 214, 16); }
    if (lost && at[0]) { stars(s, at[0].head[0], at[0].head[1] - 13); }
  },
};
