// src/art/knights/moments/index.ts — moments worth a postcard, painted: somebody leaving their horse, and
// somebody holding the cup. The same size as a quest's postcard, and on the same board.
import { noise2, PixelBuffer } from '../../pixel';
import { dye } from '../../../labs/art/chibi/ink';
import { FALL_SIZE, fallFrame } from '../fall';
import { bareheaded, HELMET_SIZE, helmetFrame } from '../helmet';
import { CREAM, GOLD, livery, SKIN, TAN, WOOD, type HouseId, type Ramp } from '../palette';
import { drawPig } from './pig';
import { place, type Spot } from '../quests/cast';
import { STONE } from '../quests/props';
import { CARD, flipped, Stage } from '../quests/stage';
import type { Figure } from '../roster';
import { figureFrame, horseFrame, SIZES } from '../sprite';

/** What somebody coming off a horse is about to meet. */
export const LANDINGS = ['grass', 'mud', 'roses', 'river'] as const;
export type Landing = (typeof LANDINGS)[number];

/** Somebody, and whose colours they are in. */
export interface Player extends Figure { house: HouseId; /** Keeps their helmet on whatever happens: nobody is to see who it is. */ masked?: boolean }

export type Picture =
  | { what: 'fall'; rider: Player; faller: Player; into: Landing }
  /** Your own in front, best first. `above` took the top step, if it wasn't one of them. */
  | { what: 'podium'; winners: readonly Player[]; above?: Player; on?: Landing };

/** The most of your knights there is room for beside a cup. */
export const ON_PODIUM = 4;

const TURF: Ramp = [0x2f4a35, 0x4c7040, 0x6f9347, 0x9dba5b, 0xd9e08a], MUD: Ramp = [0x33221f, 0x503529, 0x6f4c36, 0x8f6848, 0xb89066];
const SKY = [0x5fa8d8, 0x86c1e4, 0xb4dbee, 0xe6f1ec] as const;
const SMOCKS = [0x7d5a48, 0x5d6b7a, 0x8a7a4a, 0x6b4a6a, 0x4f7a68] as const, HAIR = [0x3b2a26, 0x65493a, 0xc0803a, 0xe6c07a, 0x8a8494] as const;

/** The stands, full of both sides. They are all looking at the same thing. */
function crowd(s: Stage, left: HouseId, right: HouseId, aghast: boolean): void {
  const { b } = s;
  s.sky(SKY, 0, 70);
  for (let i = 0; i < 5; i++) { const x = noise2(i, 1, 90) * CARD.w, y = 5 + noise2(i, 2, 90) * 16; s.oval(0xffffff, x, y, 15, 4, 0.8); s.oval(0xffffff, x + 7, y - 3, 8, 4, 0.8); }
  for (const x of [14, 90, 166, 242]) {
    const c = livery(x < 128 ? left : right);
    b.limb(WOOD, [x, 70], [x, 5], 1.3); b.stamp();
    b.poly(c.cloth, (px) => (px < x + 6 ? 3 : 2), x + 1, 7, x + 19, 9, x + 14, 14, x + 19, 19, x + 1, 20); b.stamp();
    b.line(c.trim[3], x + 2, 13, x + 13, 14); b.stamp(null);
  }
  s.b.out.fillRect(0, 34, CARD.w, 52, WOOD[0]);
  for (let row = 0; row < 4; row++) {
    const y = 40 + row * 12;
    for (let i = 0; i < 24; i++) {
      const x = i * 11 + (row % 2) * 5 - 2, loyal = noise2(i, row, 91) < 0.6, up = noise2(i, row, 92) < 0.4;
      const coat = dye(loyal ? livery(x < 128 ? left : right).cloth[2] : SMOCKS[(i * 3 + row) % 5]!), skin = (i + row) % 3 ? SKIN : TAN, lift = up ? 2 : 0;
      b.poly(coat, (px) => (px < x ? 3 : 1), x - 4, y - lift, x + 4, y - lift, x + 5, y + 9, x - 5, y + 9);
      if (up) { b.limb(coat, [x - 4, y - lift], [x - 5, y - 8], 1.1); b.limb(coat, [x + 4, y - lift], [x + 5, y - 8], 1.1); }
      b.stamp(WOOD[0]); b.ball(skin, x, y - 4 - lift, 3.4); b.stamp(WOOD[0]);
      b.line(HAIR[(i * 7 + row) % 5]!, x - 2, y - 7 - lift, x + 2, y - 7 - lift); b.line(HAIR[(i * 7 + row) % 5]!, x - 3, y - 6 - lift, x + 3, y - 6 - lift);
      if (aghast) b.line(0x5a1f2c, x, y - 3 - lift, x, y - 2 - lift);
      b.stamp(null);
    }
  }
  // Back a little, so nobody in the stands is mistaken for somebody in the air.
  s.out.fillRect(0, 34, CARD.w, 46, 0x2a2238, 0.34);
  // The rail in front of them, with cloth over it.
  for (let x = 0; x < CARD.w; x++) for (let y = 80; y < 92; y++) {
    const c = livery(x < 128 ? left : right), fold = Math.floor(x / 8) % 2;
    s.out.set(x, y, y < 82 ? WOOD[3] : y === 91 || y > 88 + (x % 8 < 4 ? 1 : 0) ? c.trim[2] : c.cloth[fold ? 2 : 1]);
  }
}

function field(s: Stage, into: Landing): void {
  s.ground(into === 'mud' ? MUD : TURF, () => 92, 94);
  if (into === 'mud') for (let i = 0; i < 9; i++) s.oval(MUD[1], noise2(i, 1, 95) * CARD.w, 104 + noise2(i, 2, 95) * 50, 14 + noise2(i, 3, 95) * 12, 3, 0.7);
  if (into === 'river') { s.water(0x2f6f9c, 0x7cc4e8, 118); for (let x = 0; x < CARD.w; x++) { const y = 116 + Math.round(noise2(x >> 3, 1, 96) * 3); s.out.set(x, y, TURF[1]); s.out.set(x, y + 1, 0xcfeaf6); } }
}

/** Where they are going to land, and who is there already. */
function waiting(s: Stage, into: Landing): void {
  const { b } = s;
  if (into === 'mud') { drawPig(s, 206, 152, true); drawPig(s, 244, 146, true); }
  if (into === 'roses') {
    for (const [x, y, rx, ry] of [[166, 150, 15, 11], [190, 146, 17, 14], [216, 148, 17, 13], [241, 145, 18, 15]] as const) b.ball(dye(0x3f7d3a), x, y, rx, ry);
    b.stamp();
    for (let i = 0; i < 17; i++) {
      const x = 156 + i * 5.8, y = 142 + noise2(i, 1, 99) * 14 - (i > 5 ? 4 : 0);
      b.ball(dye([0xe8486f, 0xf7a8c0, 0xfff0e8][i % 3]!), x, y, 3); b.stamp(); b.dot(0x8c2140, x, y); b.stamp(null);
    }
  }
}

/** The bang: lance, and whatever it was fastened to. */
function splinters(s: Stage, x: number, y: number, colours: readonly number[]): void {
  const { b } = s;
  const star: number[] = [];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, r = i % 2 ? 7 : 13 + noise2(i, 1, 97) * 6; star.push(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  b.poly(GOLD, 4, ...star); b.stamp(GOLD[2]);
  for (let i = 0; i < 26; i++) {
    const a = noise2(i, 2, 97) * Math.PI * 2, r = 16 + noise2(i, 3, 97) * 36, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.8, turn = noise2(i, 4, 97) * 180, long = 2 + noise2(i, 5, 97) * 5;
    b.at(px, py, turn, () => b.poly(dye(colours[i % colours.length]!), 3, -long, -1, long, -1.4, long - 1, 1, -long, 1)); b.stamp();
  }
}

const turned = (who: PixelBuffer, left: boolean): PixelBuffer => (left ? flipped(who) : who);

function fall(s: Stage, { rider, faller, into }: Extract<Picture, { what: 'fall' }>): void {
  const M = SIZES.mounted, foot = into === 'river' ? 134 : 152;
  crowd(s, rider.house, faller.house, true);
  field(s, into);
  waiting(s, into);
  // Their horse, which saw it coming and has kept going.
  const horse = turned(horseFrame(faller.mount.coat, 'lanceCharge', 5, faller.house, faller.look.emblem), true);
  if (into !== 'river') s.shadow(170, 118, 32);
  s.out.blit(horse, 170 - (M.w - 1 - M.x), 118 - M.y);
  if (into === 'river') s.wade(0x2f6f9c, 0x7cc4e8, 170, 122, 6, 36);
  if (into !== 'river') s.shadow(58, foot, 34);
  s.out.blit(figureFrame(rider, { house: rider.house, state: 'lanceCharge', frame: 4, mode: 'mounted', snapped: true }), 58 - M.x, foot - M.y);
  if (into === 'river') s.wade(0x2f6f9c, 0x7cc4e8, 58, foot, 9, 40);
  splinters(s, 118, 72, [CREAM[2], WOOD[3], livery(rider.house).cloth[2], WOOD[4], livery(rider.house).trim[2]]);
  // In the air, at their worst, with their hat making its own way.
  if (into !== 'river') s.shadow(204, 148, 20);
  const hatless = faller.masked ? faller : bareheaded(faller);
  s.out.blit(flipped(fallFrame(hatless, faller.house, 2)), 206 - (FALL_SIZE.w - 1 - FALL_SIZE.x), 60 - FALL_SIZE.y);
  if (hatless !== faller) s.out.blit(helmetFrame(faller, faller.house, 3, true), 236 - HELMET_SIZE.x, 24 - HELMET_SIZE.y);
}

function cup({ b }: Stage, x: number, y: number): void {
  b.poly(GOLD, (px) => (px < x ? 3 : 1), x - 7, y - 4, x + 7, y - 4, x + 9, y, x - 9, y); b.stamp();
  b.limb(GOLD, [x, y - 5], [x, y - 12], 2); b.stamp();
  for (const d of [-1, 1]) { b.limb(GOLD, [x + 9 * d, y - 26], [x + 15 * d, y - 24], 1.4); b.limb(GOLD, [x + 15 * d, y - 24], [x + 8 * d, y - 15], 1.4); b.stamp(); }
  b.poly(GOLD, (px) => (px < x - 5 ? 4 : px < x + 2 ? 3 : px < x + 7 ? 2 : 1), x - 11, y - 30, x + 11, y - 30, x + 9, y - 18, x + 4, y - 11, x - 4, y - 11, x - 9, y - 18); b.stamp();
  b.ball(GOLD, x, y - 30, 11, 2.4, 0, -0.5); b.stamp();
}

/** A stone step with its number on it. */
const NUMBERS = { 1: ['.w.', 'ww.', '.w.', '.w.', 'www'], 2: ['ww.', '..w', '.w.', 'w..', 'www'], 3: ['ww.', '..w', '.w.', '..w', 'ww.'] } as const;
function step({ b }: Stage, n: 1 | 2 | 3, x: number, top: number, half: number): void {
  b.poly(STONE, (_x, y) => (y < top + 5 ? 4 : 2), x - half, top, x + half, top, x + half, 146, x - half, 146); b.stamp();
  const rows = NUMBERS[n].flatMap((r) => { const wide = [...r].map((p) => p + p).join(''); return [wide, wide]; });
  b.grid(rows, { w: STONE[0] }, x, top + 9); b.stamp(null);
}

function podium(s: Stage, { winners, above, on = 'grass' }: Extract<Picture, { what: 'podium' }>): void {
  const mine = winners.slice(0, ON_PODIUM), house = mine[0]!.house, theirs = above?.house ?? house;
  crowd(s, house, theirs, false);
  // Nobody holds a prize-giving in a river, or on the roses.
  field(s, on === 'mud' ? 'mud' : 'grass');
  if (on === 'mud') { drawPig(s, 26, 126, false); drawPig(s, 232, 116, true); }
  const onStep = !above && mine.length === 1, spots: Spot[] = [];
  if (above || onStep) {
    s.shadow(128, 147, 74);
    step(s, 2, 82, 124, 23); step(s, 3, 174, 130, 23); step(s, 1, 128, 112, 25);
    if (above) place(s, above, above.house, { x: 128, y: 114, pose: 'cheer', bare: true });
    // Second is a step down, and they have thoughts about it.
    spots.push(onStep ? { x: 128, y: 114, pose: 'cheer', bare: true } : { x: 82, y: 126, pose: 'stand', bare: true });
    cup(s, onStep ? 174 : 208, onStep ? 131 : 150);
  } else {
    spots.push({ x: 104, y: 138, pose: 'cheer' }, { x: 160, y: 138, pose: 'cheer', flip: true }, { x: 50, y: 144, pose: 'cheer' }, { x: 212, y: 144, pose: 'cheer', flip: true });
    s.shadow(131, 154, 12);
  }
  spots.slice(0, mine.length).forEach((at, i) => place(s, mine[i]!, mine[i]!.house, at));
  if (!above && !onStep) cup(s, 131, 154);
  const flag = livery(theirs);
  s.scatter([flag.cloth[2], flag.cloth[3], flag.trim[3], CREAM[3]], above ? 60 : 130, 98, 2, 150);
}

/** Paint one. It takes a few hundredths of a second. */
export function momentArt(p: Picture): PixelBuffer {
  const s = new Stage();
  if (p.what === 'fall') fall(s, p); else podium(s, p);
  return s.out;
}
