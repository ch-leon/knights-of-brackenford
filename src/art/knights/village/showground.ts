// src/art/knights/village/showground.ts — your own tourney, seen from the back of the crowd: the lists, the
// tents, whatever you have paid for on the right, and as many heads as you can expect.
import { mix, noise2, PixelBuffer, shade } from '../../pixel';
import { HOUSE_IDS, livery, type Livery } from '../palette';
import { decorArt } from './decor';
import { villagerArt, type Looks } from './villagers';

export const SHOWGROUND = { w: 176, h: 100 } as const;
export interface Showground {
  heads: number;
  /** `pies`, `minstrels`, `bear` or `dragon`. Anything else is an empty patch of grass. */
  extra: string;
  /** Whoever stands in front of everybody, in their own clothes. */
  front?: readonly Looks[];
}

const { w: W, h: H } = SHOWGROUND, HORIZON = 34, WOOD = 0x8a5a34, CREAM = 0xf0e2c0, GOLD = 0xf2bb3c, DARK = 0x4a2f22;
/** One drawn head for this many real ones. */
const HEADS_EACH = 9, ROW = 24;
const SKIN = [0xffc79b, 0xe5b088, 0xb97a55, 0x7d4f38], HAIR = [0x3b2a26, 0x7d4e35, 0xc98f3f, 0xb8653a, 0xc9c6cf];

const EXTRAS: Readonly<Record<string, (b: PixelBuffer, c: Livery) => void>> = {
  pies(b, c) {
    b.fillRect(134, 36, 2, 24, WOOD); b.fillRect(166, 36, 2, 24, WOOD);
    for (let i = 0; i < 6; i++) { b.fillRect(132 + i * 6, 32, 6, 7, i % 2 ? CREAM : c.cloth[2]); b.fillRect(133 + i * 6, 39, 4, 1, i % 2 ? CREAM : c.cloth[2]); }
    b.fillRect(133, 50, 36, 10, WOOD); b.fillRect(133, 50, 36, 1, shade(WOOD, 1.3));
    for (const x of [137, 146, 155]) { b.fillRect(x, 47, 7, 3, 0xc98f3f); b.fillRect(x + 1, 46, 5, 1, 0xe8b85e); b.set(x + 3, 44, 0xffffff, 0.7); b.set(x + 4, 42, 0xffffff, 0.4); }
  },
  minstrels(b, c) {
    b.fillRect(130, 57, 40, 4, WOOD); b.fillRect(130, 57, 40, 1, shade(WOOD, 1.3));
    [134, 147, 160].forEach((x, i) => {
      b.fillRect(x, 46, 7, 8, i === 1 ? c.trim[2] : c.cloth[2]); b.fillRect(x + 1, 54, 2, 3, DARK); b.fillRect(x + 4, 54, 2, 3, DARK);
      b.fillRect(x + 1, 40, 5, 6, SKIN[i]!); b.fillRect(x, 38, 7, 2, i === 1 ? c.cloth[2] : c.trim[2]); b.set(x + 6, 37, 0xd8433f); b.set(x + 3, 44, DARK);
      if (i < 2) { b.fillRect(x + 1, 49, 4, 4, 0xc98f3f); b.line(x + 4, 50, x + 9, 46, DARK); b.set(x + 3, 51, DARK); } else b.line(x + 3, 44, x + 9, 47, 0xe8c04a);
    });
    for (const [x, y] of [[143, 34], [157, 31], [169, 35]] as const) { b.fillRect(x, y, 2, 2, DARK); b.fillRect(x + 1, y - 4, 1, 5, DARK); b.set(x + 2, y - 4, DARK); }
  },
  bear(b, c) {
    const FUR = 0x65493a;
    b.fillRect(142, 37, 4, 4, FUR); b.fillRect(155, 37, 4, 4, FUR); b.fillRect(143, 39, 15, 12, FUR); b.fillRect(143, 39, 15, 1, shade(FUR, 1.3)); b.fillRect(140, 50, 21, 10, FUR);
    b.fillRect(147, 45, 7, 5, 0xc0a07d); b.fillRect(149, 45, 3, 2, 0x1b1a28); b.set(146, 43, 0x1b1a28); b.set(154, 43, 0x1b1a28);
    // A judge's sash. It found that itself.
    for (let i = 0; i < 9; i++) b.fillRect(143 + i * 1.6, 51 + i * 0.6, 3, 2, c.cloth[2]);
    b.fillRect(134, 56, 34, 6, WOOD); b.fillRect(134, 56, 34, 1, shade(WOOD, 1.3)); b.fillRect(163, 45, 1, 11, DARK); b.fillRect(160, 40, 8, 8, CREAM); b.fillRect(163, 42, 1, 4, DARK); b.fillRect(162, 42, 1, 1, DARK);
  },
  dragon(b, c) {
    const GREEN = 0x3f8a40;
    // A green curtain, some card, and four feet that are not a dragon's.
    for (let x = 0; x < 28; x++) { const top = 45 - Math.round(Math.sin((x / 28) * Math.PI) * 6); b.fillRect(136 + x, top, 1, 13 + (x % 5 === 0 ? 0 : 1) + (45 - top), x % 5 === 0 ? shade(GREEN, 0.72) : GREEN); }
    for (let i = 0; i < 5; i++) { b.fillRect(140 + i * 5, 38 - (i === 2 ? 2 : i % 4 ? 1 : -2), 3, 3, 0xe03a33); b.fillRect(141 + i * 5, 36 - (i === 2 ? 2 : i % 4 ? 1 : -2), 1, 2, 0xe03a33); }
    for (const x of [139, 144, 154, 159]) { b.fillRect(x, 59, 2, 4, CREAM); b.fillRect(x, 62, 2, 1, DARK); }
    b.fillRect(127, 41, 11, 8, GREEN); b.fillRect(127, 41, 11, 1, shade(GREEN, 1.3)); b.fillRect(130, 43, 2, 2, 0xffffff); b.set(130, 44, 0x1b1a28);
    b.fillRect(127, 49, 4, 3, CREAM); b.fillRect(128, 52, 1, 3, CREAM);
    b.line(133, 40, 135, 35, 0xe8dcc3); b.line(136, 40, 139, 36, 0xe8dcc3);
    b.fillRect(168, 46, 1, 17, WOOD); b.fillRect(163, 40, 11, 8, CREAM); b.fillRect(165, 42, 7, 1, c.cloth[1]); b.fillRect(165, 45, 5, 1, c.cloth[1]);
  },
};

export function showgroundArt(c: Livery, { heads, extra, front = [] }: Showground): PixelBuffer {
  const b = new PixelBuffer(W, H);
  for (let y = 0; y < HORIZON; y++) b.fillRect(0, y, W, 1, mix(0x7ec3e6, 0xd8eef2, Math.floor((y / HORIZON) * 6) / 6));
  for (const [x, y, n] of [[14, 8, 16], [96, 5, 22], [150, 14, 14]] as const) { b.fillRect(x, y, n, 3, 0xffffff); b.fillRect(x + 3, y - 2, n - 8, 2, 0xffffff); }
  for (let x = 0; x < W; x++) { const top = Math.round(27 + Math.sin(x / 23) * 3 + Math.sin(x / 9) * 1.4); b.fillRect(x, top, 1, HORIZON - top, 0x5b9a5a); }
  for (let y = HORIZON; y < H; y++) for (let x = 0; x < W; x++) b.set(x, y, noise2(x, y, 7) > 0.88 ? 0x86c45a : (Math.floor(y / 6) % 2 ? 0x6fae4c : 0x76b551));

  const stand = (id: 'tent' | 'tentCream' | 'oak', x: number, y: number, n = 0): void => { const d = decorArt(id, c, n); b.blit(d.buf, x - d.x, y - d.y); };
  stand('oak', 4, 42); stand('oak', 172, 40, 1); stand('tent', 28, 50); stand('tentCream', 112, 47);
  // Bunting, pole to pole.
  for (const x of [50, 92]) { b.fillRect(x, 14, 1, 38, WOOD); b.fillRect(x + 1, 14, 8, 5, c.cloth[2]); b.fillRect(x + 1, 16, 8, 1, c.trim[2]); }
  for (let x = 0; x < 42; x++) { const y = 22 + Math.round(Math.sin((x / 41) * Math.PI) * 5); b.set(50 + x, y, CREAM); if (x % 6 < 3 && x > 1) b.fillRect(50 + x, y + 1, 1, 3 - (x % 6 === 1 ? 0 : 1), x % 12 < 6 ? c.cloth[2] : c.trim[2]); }
  // The lists.
  b.fillRect(12, 55, 108, 9, 0xc9a56b); b.fillRect(12, 55, 108, 1, 0xb08d55);
  b.fillRect(20, 56, 92, 4, WOOD); for (let i = 0; i < 12; i++) b.fillRect(20 + i * 8, 56, 4, 4, i % 2 ? c.cloth[2] : CREAM);
  EXTRAS[extra]?.(b, c);

  // The crowd fills from the front and the middle, like any crowd that thinks it might be fed.
  const drawn = Math.min(ROW * 4, Math.round(heads / HEADS_EACH));
  for (let row = 3; row >= 0; row--) {
    const n = Math.max(0, Math.min(ROW, drawn - (3 - row) * ROW)), y = 69 + row * 7;
    for (let i = 0; i < n; i++) {
      const seat = ROW / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2), r = (k: number): number => noise2(seat, row, 300 + k), x = Math.round(seat * 7.4 + (row % 2) * 3 + r(1) * 2 - 3), up = Math.floor(r(2) * 3);
      const cloth = livery(HOUSE_IDS[Math.floor(r(3) * HOUSE_IDS.length)]!).cloth, hat = r(4);
      b.fillRect(x - 1, y + 5 - up, 7, H - y, cloth[1]); b.fillRect(x - 1, y + 5 - up, 7, 1, cloth[2]);
      b.fillRect(x, y - up, 5, 5, HAIR[Math.floor(r(5) * HAIR.length)]!); b.fillRect(x, y + 3 - up, 5, 2, SKIN[Math.floor(r(6) * SKIN.length)]!);
      if (hat > 0.72) { b.fillRect(x - 1, y - up, 7, 1, cloth[3]); b.fillRect(x + 1, y - 2 - up, 3, 2, cloth[3]); }
      else if (hat < 0.14) { b.fillRect(x + 6, y - 6 - up, 1, 11, WOOD); b.fillRect(x + 7, y - 6 - up, 5, 4, i % 2 ? c.cloth[2] : GOLD); }
    }
  }
  // Your own people, whom you should be able to pick out: whole, waving, and in front of the rest.
  const step = Math.min(16, (W - 24) / Math.max(1, front.length)), from = W / 2 - ((front.length - 1) * step) / 2;
  front.forEach((k, i) => b.blit(villagerArt(k, 'cheer', i), Math.round(from + i * step) - 22, H - 39));
  return b;
}
