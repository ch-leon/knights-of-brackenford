// src/art/knights/quests/frogPond.ts — "Must like frogs".
import { noise2 } from '../../pixel';
import type { Brush } from '../brush';
import { CREAM, GOLD, STEEL, WOOD, type Ramp } from '../palette';
import { folk, type Arms, type Face, type Folk } from './folk';
import { heart, stars } from './props';
import { enter, type Scene } from './scene';
import type { Spot } from './cast';
import type { Stage } from './stage';

const BANK: Ramp = [0x2c4a3c, 0x47724a, 0x6fa054, 0xa3c868, 0xdeec9a];
const POND = [0x2f7a8c, 0x8fd0c8] as const;
const FROG: Ramp = [0x1f4a2a, 0x357a35, 0x5cab42, 0x95d45c, 0xd4f29a];
const LILY: Ramp = [0x1f5a45, 0x2f7a55, 0x4aa066, 0x7cc884, 0xb4e8ae];
const KEEPER: Folk = { gown: 0x3f8f86, hat: 'straw', hair: 0x2f2028, skin: 'deep' };

export function frog(b: Brush, x: number, y: number, left = false): void {
  const d = left ? -1 : 1;
  b.limb(FROG, [x - 5 * d, y - 2], [x - 2 * d, y - 1], 2.4, 1.6); b.stamp(); b.ball(FROG, x, y - 4, 6, 4.4); b.ball(FROG, x + 1 * d, y - 8, 2.6); b.ball(FROG, x + 5 * d, y - 8, 2.4); b.stamp();
  b.dot(0xffffff, x + d, y - 9); b.dot(0x191629, x + 2 * d, y - 9); b.dot(0x191629, x + 6 * d, y - 9); b.line(FROG[0], x + d, y - 4, x + 5 * d, y - 4); b.stamp(null);
}
/** The wandering knight: old armour, kind heart, very long list. */
function wanderer(b: Brush, face: Face, arms: Arms, list: boolean): void {
  folk(b, { gown: 0x8a93ab, hair: 0x4a3a35, face, arms, beard: true });
  b.poly(STEEL, (x) => (x < 0 ? 3 : 1), -11, -42, -8, -50, 0, -53, 8, -50, 12, -42); b.stamp(); b.limb(FROG, [0, -53], [-8, -60], 2.4, 1.2); b.stamp();
  if (list) { b.poly(CREAM, (_x, y) => (y > -6 ? 2 : 3), 14, -32, 28, -32, 28, 2, 24, 6, 13, 3); b.stamp(); for (let y = -29; y < 0; y += 4) b.line(0x8a6a4a, 16, y, 24 + (y % 3), y); b.line(0xc8342f, 16, -11, 26, -11); b.line(0xc8342f, 16, -10, 26, -10); b.stamp(null); }
}
function lily({ b }: Stage, x: number, y: number, flower: boolean): void { b.ball(LILY, x, y, 9, 2.8, 0, 0.3); b.stamp(LILY[0]); if (flower) { for (const dx of [-3, 0, 3]) b.ball([0xc86a94, 0xe88fb0, 0xf7bcd0, 0xffe0ea, 0xffffff], x + dx, y - 3, 2.4, 3); b.stamp(); } }
export function hut(s: Stage): void {
  const { b } = s;
  b.poly([0x6a5a55, 0xb39c80, 0xe2cfa4, 0xf4e6c0, 0xffffff], (x) => (x > 44 ? 1 : 2), 12, 106, 12, 78, 56, 78, 56, 106); b.stamp(); b.poly(GOLD, (x, y) => (Math.floor(x * 0.5 + y) % 4 === 0 ? 0 : 1), 4, 82, 24, 56, 46, 56, 64, 82); b.stamp();
  b.poly(WOOD, 1, 28, 106, 28, 88, 40, 88, 40, 106); b.stamp();
}

export const frogPond: Scene = {
  says: {
    away: '{party} beside a pond, asking around for a wandering knight. The knight is holding a very long list. Several frogs are listening.',
    won: '{party} cheering by the pond. The wandering knight and the pond-keeper have found each other, and so have the frogs.',
    lost: '{party} sitting by the pond with red cheeks and frogs on their heads. A whole family is glaring at them.',
  },
  paint(s, cast) {
    const { b } = s, { ending } = cast, lost = ending === 'lost', won = ending === 'won';
    s.sky(won ? [0xe58fa4, 0xf5b09c, 0xffd29a, 0xffecb8] : lost ? [0x7f8fb4, 0xa6b0c4, 0xcfd0c6, 0xe8dfc0] : [0x6fb4d8, 0xa0d2e2, 0xd6ecdc, 0xf8f4d0], 0, 92);
    s.hill(won ? 0xc09a94 : 0x94bba4, 68, 8, 4); s.hill(won ? 0x8fa070 : 0x78a870, 84, 5, 7);
    s.ground(BANK, s.hill(0, 102, 2, 5), 211); hut(s);
    // The pond runs along the back.
    for (let y = 106; y < 128; y++) for (let x = 70; x < 256; x++) { const edge = 88 + ((y - 117) / 11) ** 2 * 26 + Math.sin(y) * 1.5; if (x < edge) continue; const n = noise2((x + y * 5) >> 3, y >> 1, 212); s.out.set(x, y, x < edge + 2 || y < 108 || y > 125 ? BANK[1] : n > 0.84 ? 0xe4f6ee : n < 0.4 ? POND[0] : won ? 0xc99a9c : POND[1]); }
    for (const [x, y, f] of [[118, 114, true], [160, 122, false], [206, 112, false], [240, 121, true]] as const) lily(s, x, y, f);
    frog(b, 160, 121); frog(b, 206, 111, true); if (!lost) { frog(b, 76, 118); frog(b, 238, 144, true); }
    if (won) {
      for (const [x, y] of [[188, 143], [232, 143]] as const) s.shadow(x, y, 13);
      s.put(188, 142, false, (k) => wanderer(k, 'happy', 'out', false)); s.put(230, 142, true, (k) => { folk(k, { ...KEEPER, face: 'happy', arms: 'out' }); }); frog(b, 209, 121); heart(s, 209, 96); heart(s, 200, 84); heart(s, 219, 80);
    } else if (lost) {
      for (const [x, o] of [[176, { gown: 0x9c3f6e, skin: 'olive', hat: 'wimple', arms: 'hips' }], [202, { gown: 0x4a6bbd, skin: 'olive', hat: 'cap', hatColour: 0x3a2a55, beard: true, wide: 1.3, arms: 'hips' }], [230, { gown: 0xb8862f, skin: 'olive', hat: 'none', arms: 'wave' }]] as readonly (readonly [number, Folk])[]) { s.shadow(x, 138, 13); s.put(x, 138, true, (k) => folk(k, { ...o, face: 'cross' })); }
    } else { s.shadow(196, 142, 14); s.put(196, 142, true, (k) => wanderer(k, 'weeping', 'out', true)); }
    const spots: readonly Spot[] = won
      ? [{ x: 128, y: 149, pose: 'cheer' }, { x: 84, y: 147, pose: 'cheer' }, { x: 42, y: 151, pose: 'cheer' }, { x: 158, y: 157, pose: 'cheer' }]
      : lost ? [{ x: 118, y: 150, pose: 'sit' }, { x: 70, y: 148, pose: 'sit' }, { x: 26, y: 151, pose: 'sit' }, { x: 158, y: 157, pose: 'sit', flip: true }]
        : [{ x: 124, y: 149, pose: 'bow' }, { x: 78, y: 147, pose: 'point' }, { x: 38, y: 151, pose: 'stand' }, { x: 230, y: 156, pose: 'stand', flip: true }];
    const at = enter(s, cast, spots);
    if (lost) at.forEach(({ head: [x, y] }, i) => { frog(b, x, y - 11, i % 2 === 1); if (!i) stars(s, x, y - 24); });
    if (won) { frog(b, 104, 154); frog(b, 60, 157, true); s.scatter([0xffffff, 0xf7a8c0, 0xfff3b0], 40, 51, 6, 100); }
  },
};
