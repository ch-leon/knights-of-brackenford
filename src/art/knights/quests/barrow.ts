// src/art/knights/quests/barrow.ts — "The skeletons want their hill".
import { noise2 } from '../../pixel';
import { CREAM, LEATHER, type Ramp } from '../palette';
import { skeleton } from './beasts';
import { note, sheep, stars, STONE } from './props';
import { enter, type Scene } from './scene';

const HILL: Ramp = [0x223a40, 0x36564a, 0x517b55, 0x82a867, 0xc3d794];

export const barrow: Scene = {
  says: {
    away: '{party} at the foot of a burial hill by moonlight. Rows of skeletons are coming out of the door and look put out.',
    won: '{party} cheering on the hill at sunrise, with skeletons and sheep sharing the grass.',
    lost: '{party} being carried off the hill, quite gently, by skeletons. One of the skeletons has a drum.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    s.sky(won ? [0x6fa6d6, 0xa9cbe0, 0xffe2b4, 0xffc78a] : [0x1f2450, 0x343a70, 0x545a92, 0x7f7fae], 0, 116);
    if (won) b.ball([0xffd98a, 0xffe6a6, 0xfff2c8, 0xfffbea, 0xffffff], 34, 82, 14); else { b.ball([0xdfe4dc, 0xeceede, 0xf7f6e6, 0xffffff, 0xffffff], 40, 32, 13); for (let i = 0; i < 40; i++) s.out.set(noise2(i, 1, 111) * 256, noise2(i, 2, 111) * 70, 0xf4f0ff); }
    b.stamp(null);
    s.hill(won ? 0x86a8a0 : 0x3d456f, 98, 6, 3);
    // The barrow: a round green hill with somebody else's front door in it.
    s.ground(HILL, (x) => Math.round(120 - Math.max(0, 1 - ((x - 176) / 104) ** 2) * 66), 112);
    b.poly(STONE, (px, py) => ((Math.floor(px / 6) + Math.floor(py / 7)) % 3 === 0 ? 1 : 2), 148, 104, 152, 70, 164, 66, 190, 66, 202, 70, 206, 104); b.stamp();
    b.poly([0x0d0a18, 0x0d0a18, 0x191430, 0x191430, 0x191430], 1, 160, 104, 161, 78, 193, 78, 194, 104); b.stamp(); b.poly(STONE, 3, 146, 64, 208, 62, 210, 72, 145, 74); b.stamp();
    for (const [x, y] of [[110, 86], [244, 82], [224, 66]] as const) { b.poly(STONE, (px) => (px < x ? 3 : 1), x - 6, y, x - 5, y - 15, x, y - 18, x + 5, y - 14, x + 6, y); b.stamp(); }

    const bones = (x: number, y: number, left: boolean, arms: 'down' | 'up' | 'wave'): void => { s.shadow(x, y, 9); s.put(x, y, left, (k) => skeleton(k, arms)); };
    if (lost) {
      for (const [x, y] of [[232, 112], [198, 114], [162, 116]] as const) bones(x, y, true, 'down');
      // Two bearers to a knight.
      const spots = [{ x: 122, y: 107 }, { x: 52, y: 109 }, { x: 194, y: 111 }] as const;
      cast.who.slice(0, 3).forEach((_, i) => { for (const dx of [-17, 15]) bones(spots[i]!.x + dx, spots[i]!.y + 43, true, 'up'); });
      const at = enter(s, cast, [...spots.map((p) => ({ ...p, pose: 'flat' as const, bare: true })), { x: 88, y: 156, pose: 'sit' as const }]);
      if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 13);
      bones(238, 154, true, 'down');
      b.ball(LEATHER, 228, 139, 12, 5); b.poly(LEATHER, (px) => (Math.floor(px) % 6 === 0 ? 4 : 2), 216, 139, 240, 139, 238, 152, 218, 152); b.stamp(); b.ball(CREAM, 228, 138, 11, 4); b.stamp(); note(s, 214, 122); note(s, 206, 108);
      return;
    }
    if (won) {
      bones(170, 118, true, 'wave'); bones(214, 118, true, 'wave'); bones(238, 136, true, 'down');
      for (const [x, y, l] of [[190, 134, false], [214, 146, true], [132, 104, false], [246, 104, true]] as const) { s.shadow(x, y, 10); sheep(s, x, y, l); }
      enter(s, cast, [{ x: 116, y: 150, pose: 'cheer' }, { x: 72, y: 148, pose: 'cheer' }, { x: 160, y: 155, pose: 'cheer', flip: true }, { x: 30, y: 151, pose: 'cheer' }]);
      return;
    }
    for (const [x, y] of [[178, 104], [146, 112], [212, 112], [168, 126], [198, 128], [234, 128], [222, 148], [186, 150], [248, 152]] as const) bones(x, y, true, y % 4 ? 'down' : 'up');
    enter(s, cast, [{ x: 116, y: 151, pose: 'ready' }, { x: 76, y: 148, pose: 'stand' }, { x: 42, y: 152, pose: 'stand' }, { x: 144, y: 156, pose: 'ready' }]);
  },
};
