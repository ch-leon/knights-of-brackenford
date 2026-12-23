// src/art/knights/quests/cellar.ts — "Dragon, small, indoors".
import { noise2, shade } from '../../pixel';
import { IRON, type Ramp } from '../palette';
import { dragon, EMBER, flame } from './beasts';
import { note } from './props';
import { enter, type Scene } from './scene';
import type { Stage } from './stage';

const OAK: Ramp = [0x3a2219, 0x6a4129, 0x956038, 0xbd864c, 0xe2b578];

function barrel({ b }: Stage, x: number, y: number): void {
  b.poly(OAK, (px) => (Math.floor(px - x + 60) % 6 === 0 ? 1 : px < x - 7 ? 3 : px < x + 7 ? 2 : 1), x - 13, y - 34, x + 13, y - 34, x + 17, y - 18, x + 13, y, x - 13, y, x - 17, y - 18); b.stamp();
  for (const [dy, w] of [[-29, 15], [-6, 15]] as const) b.poly(IRON, (px) => (px < x - 5 ? 4 : 2), x - w, y + dy - 2, x + w, y + dy - 2, x + w, y + dy + 1, x - w, y + dy + 1);
  b.stamp(null);
}

/** The door off the top of the stairs. Wet, for about a minute. */
function door({ b }: Stage, x: number, y: number, turn: number, burnt: boolean): void {
  b.at(x, y, turn, () => {
    const wood: Ramp = burnt ? [0x15111a, 0x241d26, 0x342a32, 0x4c3e44, 0x6d5a5c] : OAK;
    b.poly(wood, (px) => (Math.floor(px + 40) % 7 === 0 ? 0 : px < 0 ? 3 : 2), -15, 0, -15, -50, -9, -56, 9, -56, 15, -50, 15, 0); b.stamp();
    for (const py of [-46, -10]) b.poly(IRON, 3, -15, py, 11, py, 11, py + 3, -15, py + 3);
    b.ball(IRON, 9, -27, 2.4); b.stamp(null);
    if (!burnt) for (let i = 0; i < 6; i++) b.line(0xbfe6ff, -10 + i * 4, -52 + (i % 3) * 14, -10 + i * 4, -47 + (i % 3) * 14); b.stamp(null);
  });
}

function vault(s: Stage): void {
  const wall = 0x6b6076;
  for (let y = 0; y < 116; y++) for (let x = 0; x < 256; x++) {
    const row = Math.floor(y / 9), off = (row % 2) * 10, n = noise2(Math.floor((x + off) / 20), row, 91);
    const arch = Math.hypot((x - 128) / 1.28, y - 112), band = arch > 92 && arch < 102;
    s.out.set(x, y, band ? (Math.floor(Math.atan2(y - 112, x - 128) * 9) % 2 ? 0x8b7f8e : 0x7c7083) : y % 9 === 0 || (x + off) % 20 === 0 ? shade(wall, 0.72) : shade(wall, (n < 0.3 ? 0.9 : 1) * (arch > 102 ? 0.62 : 1)));
  }
  for (let y = 116; y < 160; y++) for (let x = 0; x < 256; x++) {
    const sx = (x - 128) / (1 + (y - 116) / 50), stone = noise2(Math.floor(sx / 13 + ((y >> 3) % 2) * 0.5 + 50), y >> 3, 92);
    s.out.set(x, y, y < 118 || y % 8 === 0 ? 0x3e3547 : stone < 0.3 ? 0x5e5263 : stone > 0.75 ? 0x786a78 : 0x6b5e6e);
  }
  // Stairs up to the tavern, and the light at the top.
  s.out.fillRect(0, 22, 40, 60, 0xffd98a); s.out.fillRect(0, 22, 40, 3, 0x3e3547); s.out.fillRect(38, 22, 3, 62, 0x3e3547);
  for (let i = 0; i < 5; i++) { s.out.fillRect(0, 82 + i * 8, 44 + i * 7, 8, i % 2 ? 0x8d8090 : 0x9a8c9a); s.out.fillRect(0, 82 + i * 8, 44 + i * 7, 2, 0xc9b9b4); }
}

export const cellar: Scene = {
  says: {
    away: '{party} in the tavern cellar behind a wet door. A young dragon is sitting on the ale, unimpressed.',
    won: '{party} in the tavern cellar, holding up a small and very happy dragon.',
    lost: '{party} in the tavern cellar, sooty all over, beside a burnt door. A small dragon is still breathing fire.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    vault(s);
    for (const [x, y] of [[182, 122], [214, 120], [244, 123]] as const) { s.shadow(x, y, 20); barrel(s, x, y); }
    if (won) {
      const at = enter(s, cast, [{ x: 128, y: 150, pose: 'lift' }, { x: 78, y: 148, pose: 'cheer' }, { x: 182, y: 150, pose: 'cheer', flip: true }, { x: 38, y: 152, pose: 'cheer' }]);
      s.put(128, at[0] ? at[0].head[1] - 7 : 150, false, (k) => dragon(k, { skin: EMBER, size: 0.62, mood: 'happy' }));
      for (const [x, y] of [[164, 58], [174, 46], [168, 32]] as const) { b.ball([0xffffff, 0xe6e6ec, 0xf4f4f8, 0xffffff, 0xffffff], x, y, 3.4); b.stamp(); }
      note(s, 92, 42); note(s, 84, 58);
      s.dark(0x1a1430, 0.42, [{ x: 20, y: 52, r: 90 }, { x: 128, y: 92, r: 130 }]);
      return;
    }
    for (const x of [200, 232]) { s.shadow(x, 146, 22); barrel(s, x, 146); }
    s.put(218, 113, true, (k) => dragon(k, { skin: EMBER, size: 1, mood: 'cross', puff: lost }));
    const at = enter(s, cast, lost
      ? [{ x: 104, y: 150, pose: 'sit', state: 'sooty' }, { x: 52, y: 153, pose: 'flat', state: 'sooty' }, { x: 148, y: 156, pose: 'sit', state: 'sooty', flip: true }, { x: 26, y: 142, pose: 'sit', state: 'sooty' }]
      : [{ x: 106, y: 149, pose: 'point' }, { x: 70, y: 146, pose: 'stand' }, { x: 40, y: 150, pose: 'stand' }, { x: 88, y: 156, pose: 'ready' }]);
    if (lost) {
      s.dark(0x1a1430, 0.5, [{ x: 20, y: 52, r: 80 }, { x: 134, y: 96, r: 150 }]);
      b.at(186, 64, 170, () => flame(b, 88, 20));
      door(s, 146, 148, 74, true);
      for (const p of at) if (p) for (const [dx, dy, r] of [[-4, -20, 3], [2, -27, 4], [-1, -36, 5]] as const) { b.ball([0x4a4556, 0x5d5768, 0x77717f, 0x918b97, 0xb0aab2], p.head[0] + dx, p.head[1] + dy, r); b.stamp(); }
    } else {
      door(s, 134, 152, 3, false);
      s.dark(0x1a1430, 0.5, [{ x: 20, y: 52, r: 100 }, { x: 196, y: 72, r: 84 }, { x: 96, y: 124, r: 80 }]);
      for (const [x, y, r] of [[176, 54, 3], [170, 46, 4], [174, 36, 5]] as const) { b.ball([0x77717f, 0x918b97, 0xb0aab2, 0xcfcad0, 0xffffff], x, y, r); b.stamp(); }
    }
  },
};
