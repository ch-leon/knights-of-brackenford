// src/art/knights/quests/ford.ts — "The Goose War". Four hundred geese, all at knee height.
import { noise2 } from '../../pixel';
import { drawBanner } from '../gear';
import { CREAM, livery, WOOD, type Ramp } from '../palette';
import { beat } from './beat';
import { goose } from './beasts';
import { stars } from './props';
import { enter, type Scene } from './scene';

const MEADOW: Ramp = [0x2c4a30, 0x4a7239, 0x73a045, 0xa7c75a, 0xdfeb92];

export const ford: Scene = {
  says: {
    away: '{party} on a riverbank, facing a very large number of geese. There are some actual soldiers at the back.',
    won: '{party} cheering in a crowd of geese, who have changed sides and are wearing the house\'s colours.',
    lost: '{party} flat on the riverbank. There are geese standing on them, and a lot more on the way.',
  },
  paint(s, cast) {
    const { b } = s, { ending, c } = cast, lost = ending === 'lost', won = ending === 'won';
    const them = livery(cast.house === 'rusty-hedge' || cast.house === 'lionheart' ? 'shadow' : 'rusty-hedge');
    s.sky(lost ? [0x6a6f93, 0x9791a8, 0xc9b1ab, 0xf0cfa8] : won ? [0x4f9fd6, 0x86c8ea, 0xd2ecdf, 0xfff3c8] : [0x7a94c8, 0xa9b9d8, 0xe0cfcf, 0xffe6b8], 0, 78);
    s.hill(0x86a79a, 50, 7, 6); s.ground(MEADOW, s.hill(0, 66, 3, 3), 51);
    // Lord Hask's men, keeping well back.
    for (let i = 0; i < 15; i++) {
      const x = 92 + i * 11 + noise2(i, 1, 52) * 4, y = 74 + (i % 2) * 4;
      b.line(WOOD[1], x + 4, y, x + 4, y - 25); b.poly(CREAM, 3, x + 2, y - 24, x + 6, y - 24, x + 4, y - 29); b.stamp();
      b.poly(them.cloth, (px) => (px < x ? 3 : 1), x - 4, y - 10, x + 4, y - 10, x + 4, y, x - 4, y); b.stamp(); b.ball([0x74383a, 0xc66b56, 0xed9f78, 0xffc79b, 0xffe2bd], x, y - 13, 3.6); b.stamp(); b.poly([0x343a52, 0x626b86, 0x939db4, 0xc3cbd9, 0xf3f6fb], 2, x - 4, y - 14, x + 4, y - 14, x + 2, y - 18, x - 2, y - 18); b.stamp();
    }
    for (const x of [116, 206]) { b.limb(WOOD, [x, 78], [x, 36], 1.4); b.stamp(); if (won) { b.poly(CREAM, 4, x, 37, x + 20, 40, x + 15, 45, x + 20, 50, x, 50); b.stamp(); } else drawBanner(b, them, 'claw', x, 38, 0.6); }
    s.water(0x3f86a6, 0xb0dfe6, 86, 106); for (let i = 0; i < 26; i++) s.out.set(i * 10 + (i % 3) * 3, 86 + (i % 2), 0xe9f7f5);
    s.ground(MEADOW, s.hill(0, 106, 2, 9), 53);
    // Back rows first, all the way to the reeds.
    const flock = (rows: number, from: (r: number) => number, step: number, y0: number, left: boolean, ms = 0): void => {
      for (let r = 0; r < rows; r++) for (let x = from(r); x < 262; x += step) {
        const i = Math.round(x + r * 31);
        // The new recruits salute one after another, scarves and all.
        const hop = beat(ms - 3 * x, 100, 280, 550);
        goose(b, x + noise2(i, 1, 54) * 5, y0 + r * 7 + noise2(i, 2, 54) * 4 - Math.round(10 * hop),
          hop > 0.3 || noise2(i, 3, 54) < (lost ? 0.7 : won ? 0.25 : 0.4), left !== noise2(i, 4, 54) < 0.08, won ? c : undefined);
      }
    };
    if (won) {
      flock(3, (r) => 4 + r * 4, 15, 112, false);
      enter(s, cast, [{ x: 124, y: 148, pose: 'cheer' }, { x: 174, y: 146, pose: 'cheer', flip: true }, { x: 76, y: 146, pose: 'cheer' }, { x: 218, y: 149, pose: 'cheer', flip: true }]);
      s.action((ms) => flock(1, () => 10, 17, 158, false, ms));
      return;
    }
    flock(lost ? 4 : 6, (r) => (lost ? 4 : 142) + ((r * 7) % 12), 13, lost ? 94 : 98, true);
    const at = enter(s, cast, lost
      ? [{ x: 128, y: 148, pose: 'flat' }, { x: 66, y: 147, pose: 'flat' }, { x: 196, y: 149, pose: 'flat', flip: true }, { x: 28, y: 141, pose: 'sit' }]
      : [{ x: 104, y: 149, pose: 'ready' }, { x: 64, y: 146, pose: 'ready' }, { x: 28, y: 150, pose: 'stand' }, { x: 84, y: 156, pose: 'point' }]);
    if (lost) {
      s.action((ms) => {
        for (const [i, p] of at.entries()) if (p && i !== 3) {
          const d = i === 2 ? -1 : 1, hop = beat(ms - i * 140, 100, 380, 640);
          goose(b, p.head[0] + 24 * d, 127 - Math.round(9 * hop), hop < 0.45, true);
          goose(b, p.head[0] + 38 * d, 130, hop > 0.5, d > 0);
          if (i === 0) goose(b, p.head[0] + 2, 126 - Math.round(13 * beat(ms, 600, 860, 1090)), true, true);
        }
        for (let x = 14; x < 250; x += 26) goose(b, x + noise2(x, 1, 55) * 9, 159, noise2(x, 2, 55) < 0.6, noise2(x, 3, 55) < 0.6);
        if (at[0]) stars(s, at[0].head[0] - 8, at[0].head[1] - 14 - Math.round(5 * beat(ms, 1080, 1190, 1470)));
      });
    } else s.action((ms) => {
      for (const [x, y] of [[132, 150], [142, 158], [156, 154], [170, 159], [186, 152], [202, 159], [220, 153], [238, 158]] as const) {
        const t = ms - 6 * (x - 132), rush = beat(t, 120, 450, 930);
        const hop = beat(t, 130, 280, 430) + beat(t, 600, 720, 900);
        goose(b, x - Math.round((x === 132 ? 18 : 7) * rush), y - Math.round(6 * hop), hop > 0.3 ? false : rush > 0.4 || x % 4 === 0, true);
      }
    });
  },
};
