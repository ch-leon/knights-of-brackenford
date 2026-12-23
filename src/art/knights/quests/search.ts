// src/art/knights/quests/search.ts — searches and finds: a moor, a signpost that is no help, and a map.
import type { Ramp } from '../palette';
import { chest, crow, map, signpost, stars, STONE } from './props';
import { enter, type Scene } from './scene';
import type { Spot } from './cast';

const HEATHER: Ramp = [0x33304f, 0x57506f, 0x7d7a6d, 0xa8a578, 0xd6d29a];
const WET: Ramp = [0x23283f, 0x3b4459, 0x545f69, 0x73807b, 0x9fae9c];

export const search: Scene = {
  says: {
    away: '{party} on a misty moor, reading a map beside a signpost that points everywhere. A crow is watching.',
    won: '{party} cheering on the moor beside an open chest of gold.',
    lost: '{party} sitting in the rain on the moor. A crow has the map.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    s.sky(lost ? [0x4d5a73, 0x5f6c84, 0x758196, 0x8c96a5] : won ? [0x5aa7d8, 0x86c5e4, 0xbfe2e6, 0xffeec2, 0xffdc97] : [0x8f8fc4, 0xb3a5cd, 0xd9bccc, 0xf5d3bf, 0xffe6bd], 0, 96);
    if (!lost) { b.ball([0xfff1c4, 0xfff1c4, 0xfff6d8, 0xfffbea, 0xffffff], 196, won ? 34 : 54, 13); b.stamp(null); }
    s.hill(lost ? 0x5c687e : won ? 0x8fb7c4 : 0xa99dc2, 66, 9, 1); s.mist(lost ? 0x8c96a5 : 0xffe9d6, 76, 1);
    s.hill(lost ? 0x4c5769 : won ? 0x6c9b95 : 0x857fa6, 84, 7, 2); s.mist(lost ? 0x7e8999 : 0xf3dcdc, 92, 2);
    s.ground(lost ? WET : HEATHER, s.hill(0, 108, 3, 3), 11);
    // The path wanders off, as they do.
    for (let y = 109; y < 160; y++) { const t = (y - 109) / 51, x = 150 + Math.sin(t * 5) * 22 - t * 16, w = 3 + t * 20; for (let k = -w; k < w; k++) s.out.set(x + k, y, lost ? 0x6b665f : 0xc4b08a, Math.abs(k) > w - 2 ? 0.5 : 0.85); }
    for (const [x, y, w, h, a] of [[232, 128, 9, 40, 5], [210, 118, 6, 26, -7]] as const) {
      s.shadow(x, y, w + 5);
      b.at(x, y, a, () => { b.poly(STONE, (px, py) => (px < -w * 0.4 ? 3 : px > w * 0.5 ? 1 : (Math.floor(px * 0.7) + Math.floor(py * 0.3)) % 5 === 0 ? 1 : 2), -w, 0, -w + 1, -h * 0.8, -w * 0.3, -h, w * 0.6, -h * 0.94, w, -h * 0.5, w, 0); }); b.stamp();
    }
    s.shadow(44, 133, 9); signpost(s, 44, 133, lost ? -13 : 2);
    if (ending === 'away') crow(s, 56, 74);
    if (lost) { crow(s, 218, 88, true); map(s, 234, 96, 12); }
    if (won) chest(s, 172, 143);

    const spots: readonly Spot[] = won
      ? [{ x: 132, y: 145, pose: 'cheer' }, { x: 212, y: 146, pose: 'cheer', flip: true }, { x: 92, y: 137, pose: 'cheer' }, { x: 152, y: 128, pose: 'cheer' }]
      : lost ? [{ x: 116, y: 146, pose: 'sit' }, { x: 176, y: 149, pose: 'flat' }, { x: 84, y: 136, pose: 'sit' }, { x: 150, y: 130, pose: 'sit', flip: true }]
        : [{ x: 116, y: 146, pose: 'read' }, { x: 180, y: 142, pose: 'point' }, { x: 84, y: 138, pose: 'stand' }, { x: 214, y: 148, pose: 'point' }];
    if (lost) { s.oval(0x9fb2c9, 118, 148, 34, 4, 0.55); s.oval(0x9fb2c9, 190, 150, 24, 3, 0.5); }
    const at = enter(s, cast, spots);
    if (ending === 'away' && at[0]) map(s, at[0].hand[0] + 3, at[0].hand[1] - 1, 188);
    if (lost) { s.rain(5); if (at[1]) stars(s, at[1].head[0], at[1].head[1] - 13); }
  },
};
