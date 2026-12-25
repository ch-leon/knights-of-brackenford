// src/art/knights/quests/lake.ts — "The lake has a landlord".
import { CREAM, GOLD, WOOD } from '../palette';
import { beat } from './beat';
import { serpent } from './beasts';
import { stars } from './props';
import { enter, type Scene } from './scene';
import type { Spot } from './cast';
import type { Stage } from './stage';

/** The lease. It is mostly small print. */
function lease({ b }: Stage, x: number, y: number, turn: number, shot = false): void {
  b.at(x, y, turn, () => {
    b.poly(CREAM, 3, -9, -13, 9, -13, 9, 11, -9, 11); b.ball(CREAM, 0, -13, 10, 2.6); b.ball(CREAM, 0, 11, 10, 2.6); b.stamp();
    for (let i = 0; i < 6; i++) b.line(0x8a6a4a, -6, -8 + i * 3, i % 2 ? 6 : 3, -8 + i * 3);
    b.ball([0x8a1f2c, 0xb8303a, 0xd8433f, 0xf07a6a, 0xffffff], 5, 8, 2.4); b.stamp(null);
    if (shot) { b.line(WOOD[3], -16, -10, 12, 6); b.poly(GOLD, 3, 11, 3, 17, 9, 10, 8); b.stamp(); }
  });
}

function hull({ b }: Stage, x: number, y: number, over: boolean): void {
  const plank = (_px: number, py: number): 0 | 1 | 2 | 3 => (Math.floor(py - y + 60) % 5 === 0 ? 1 : over ? 1 : 2);
  if (over) b.poly(WOOD, plank, x - 48, y + 2, x - 40, y - 12, x - 20, y - 19, x + 24, y - 19, x + 42, y - 11, x + 52, y + 2);
  else b.poly(WOOD, plank, x - 58, y - 20, x - 44, y - 15, x + 44, y - 15, x + 60, y - 22, x + 46, y + 3, x + 30, y + 7, x - 32, y + 7, x - 48, y + 2);
  b.stamp();
  if (over) b.limb(WOOD, [x - 42, y - 13], [x + 44, y - 12], 1.4); else b.limb(WOOD, [x - 57, y - 20], [x + 59, y - 21], 1.8);
  b.stamp();
}

export const lake: Scene = {
  says: {
    away: '{party} in a small rowing boat on a lake. A sea serpent in a top hat and monocle is showing them the lease.',
    won: '{party} cheering in a rowing boat. The lease floats past with an arrow through it, and the serpent is leaving with a suitcase.',
    lost: '{party} up to the chest in the lake beside an upturned boat. A serpent in a top hat looks pleased.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    const [deep, light] = lost ? [0x2f4a63, 0x8fa9b5] : won ? [0x2371a0, 0x9fdcec] : [0x2b5f7d, 0xa5cfd0];
    s.sky(lost ? [0x566179, 0x76809a, 0x9aa1b0] : won ? [0x4f9fd6, 0x8ccbea, 0xd6ecdf, 0xffeebf] : [0x7f9fc0, 0xa9c0cb, 0xd8d8c9, 0xf3e2bd], 0, 76);
    s.hill(lost ? 0x5d6880 : 0x7fa0b4, 48, 9, 2); s.hill(lost ? 0x465468 : 0x55808a, 62, 5, 7); s.mist(lost ? 0x9aa1b0 : 0xf0ead8, 62, 3);
    s.water(deep, light, 74);
    for (let i = 0; i < 9; i++) { const x = 6 + (i % 5) * 6 + (i > 4 ? 218 : 0), y = 108 + (i % 3) * 7; b.line(0x3b6a3f, x, y, x + (i % 2 ? 2 : -1), y - 26 - (i % 4) * 3); b.stamp(); b.limb(WOOD, [x + (i % 2 ? 2 : -1), y - 27 - (i % 4) * 3], [x + (i % 2 ? 2 : -1), y - 20 - (i % 4) * 3], 1.8); b.stamp(); }

    s.action((ms) => {
      // Read the fine print, slink off, or laugh twice at the capsized boat.
      const dip = beat(ms, 180, 570, 1160), chuckle = beat(ms, 630, 850, 1220);
      const nod = lost ? -16 * beat(ms, 140, 360, 620) - 12 * chuckle
        : won ? 18 * dip : 24 * dip - 6 * beat(ms, 920, 1170, 1490);
      const tilt = 9 * beat(ms, 360, 720, 1330), bob = Math.round(5 * dip);
      const wake = Math.round(14 * beat(ms, 290, 900, 1510));
      if (won) {
        // Off to a quieter lake, with luggage.
        s.put(208 - bob, 116, false, (k) => serpent(k, 'calm', nod, tilt), true);
        s.wade(deep, light, 216, 118, 3, 26 + wake); s.wade(deep, light, 168, 118, 3, 24);
        b.at(0, -bob, 0, () => {
          b.poly(WOOD, (_x, y) => (y < 90 ? 3 : 2), 162, 88, 180, 88, 180, 101, 162, 101); b.stamp(); b.line(GOLD[2], 168, 87, 168, 84, 174, 84, 174, 87); b.line(GOLD[3], 166, 89, 166, 100); b.line(GOLD[3], 176, 89, 176, 100); b.stamp(null);
        });
      } else { s.put(lost ? 206 : 208, 132, true, (k) => serpent(k, lost ? 'happy' : 'cross', nod, tilt), true); s.wade(deep, light, 206, 134, 3, 22 + wake); }
      if (ending === 'away') { b.limb([0x173d3a, 0x22655a, 0x35957a, 0x68c496, 0xc0efc0], [166, 116], [160, 92], 5, 3); b.stamp(); lease(s, 158, 84 - bob, -8 + nod / 2); s.wade(deep, light, 167, 120, 7, 11); }
    });

    if (lost) {
      hull(s, 146, 112, true); s.wade(deep, light, 146, 116, 5, 54);
      const spots: readonly Spot[] = [{ x: 92, y: 164, pose: 'point', bare: true }, { x: 40, y: 158, pose: 'cheer', bare: true }, { x: 142, y: 170, pose: 'cheer', bare: true }, { x: 66, y: 148, pose: 'point', bare: true }];
      const at = enter(s, cast, spots);
      spots.forEach((p, i) => { if (at[i]) s.wade(deep, light, p.x, p.y, 24, 23); });
      if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 14);
      return;
    }
    enter(s, cast, won
      ? [{ x: 96, y: 138, pose: 'cheer', bare: true }, { x: 60, y: 137, pose: 'cheer', bare: true }, { x: 126, y: 137, pose: 'cheer', bare: true }, { x: 78, y: 132, pose: 'cheer', bare: true }]
      : [{ x: 112, y: 138, pose: 'point', bare: true }, { x: 78, y: 137, pose: 'stand', bare: true }, { x: 52, y: 138, pose: 'stand', bare: true }, { x: 94, y: 131, pose: 'stand', bare: true }]);
    hull(s, 88, 142, false); s.wade(deep, light, 88, 150, 5, 56);
    if (won) { lease(s, 196, 144, 68, true); s.wade(deep, light, 196, 154, 6, 20); }
  },
};
