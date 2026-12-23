// src/art/knights/people/keepsakesLarge.ts — keepsakes painted for portraits, and on their own beside a trait's name.
// Each is about 22 pixels across with its middle at (0, 0).
import { PixelBuffer } from '../../pixel';
import type { Vec } from '../brush';
import { GOLD, IRON, LEATHER, STEEL, WOOD, type Ramp } from '../palette';
import { Easel, EDGE, PORTRAIT_SIZE, type Shade } from './easel';
import type { Face } from './face';
import type { Keepsake } from './keepsakes';

const WHITE: Ramp = [0x7c88a4, 0xb4c0d6, 0xe2e8f2, 0xf8fafd, 0xffffff], YELLOW: Ramp = [0x8a5a10, 0xd89a1c, 0xffd033, 0xffe878, 0xfffbd0], ORANGE: Ramp = [0x7c2c10, 0xc4541a, 0xf5842c, 0xffae5c, 0xffd8a4];
const RED: Ramp = [0x5c1020, 0xa02632, 0xdc3e3a, 0xf87462, 0xffb8a4], PINK: Ramp = [0x8a1c58, 0xcc3c80, 0xff6aa6, 0xff9cc4, 0xffdcea], GREEN: Ramp = [0x184a28, 0x2f7a35, 0x55ac44, 0x8ad468, 0xc8f4a0];
const MINT: Ramp = [0x0e4a3c, 0x1f7a5c, 0x38b886, 0x74e0b0, 0xc8fae0], BLUE: Ramp = [0x162e6c, 0x2458a0, 0x3d8be0, 0x7cb8f6, 0xc8e6ff], PURPLE: Ramp = [0x3a1068, 0x6a28ac, 0xa04ce4, 0xc88af8, 0xf0d8ff];
const GREY: Ramp = [0x3e465a, 0x68728a, 0x98a2b8, 0xc4ccdc, 0xf0f4fa], PASTRY: Ramp = [0x6e3c14, 0xb06c24, 0xe6a044, 0xffcc78, 0xfff0c0], PAPER: Ramp = [0x8f7654, 0xcfae78, 0xf4deac, 0xfff0cc, 0xfffaea], TEAL: Ramp = [0x14485c, 0x2a7a90, 0x46b4c0, 0x8ce0e2, 0xd8fafa], RUST: Ramp = [0x5a200c, 0x8e3c16, 0xc8622a, 0xe88a48, 0xffba80];

/** The easel with its corner moved, so a thing can be painted about its own middle. */
class Pen {
  constructor(private readonly e: Easel, private readonly x: number, private readonly y: number) {}
  private to(v: readonly number[]): number[] { return v.map((n, i) => n + (i % 2 ? this.y : this.x)); }
  shape(r: Ramp, s: Shade, v: readonly number[], smooth = true): this { this.e.shape(r, typeof s === 'number' ? s : (x, y) => s(x - this.x, y - this.y), this.to(v), smooth); return this; }
  ball(r: Ramp, x: number, y: number, rx: number, ry = rx, lift = 0): this { this.e.ball(r, x + this.x, y + this.y, rx, ry, lift); return this; }
  limb(r: Ramp, a: Vec, b: Vec, ra: number, rb = ra): this { this.e.limb(r, [a[0] + this.x, a[1] + this.y], [b[0] + this.x, b[1] + this.y], ra, rb); return this; }
  line(c: number, w: number, ...v: number[]): this { this.e.stroke(c, w, ...this.to(v)); return this; }
  dot(c: number, x: number, y: number, rx: number, ry = rx): this { this.e.dot(c, x + this.x, y + this.y, rx, ry); return this; }
  /** Inside a dark outline. */
  inked(width = 1): this { this.e.stamp(EDGE, width); return this; }
  bare(): this { this.e.stamp(null); return this; }
}
/** Lit from the top left. */
const lit = (base = 2.4): Shade => (x, y) => base - x * 0.08 - y * 0.05;
const steam = (p: Pen, ...at: readonly number[]): void => { for (const x of at) p.line(0xffffff, 1.5, x, -5, x + 1.6, -7.4, x - 0.6, -9.4, x + 1, -11.4); p.inked(0.7); };

const LARGE: Readonly<Record<Keepsake, (p: Pen) => void>> = {
  'iron-seat': (p) => {
    p.shape(GREY, lit(2.6), [-9, -9, -3.6, -9.6, -4.4, -1, -3, 3.6, 0, 5, 3, 3.6, 4.4, -1, 3.6, -9.6, 9, -9, 9.8, 0, 7, 8, 0, 11, -7, 8, -9.8, 0]).inked();
    for (const [x, y] of [[-6.4, -5.6], [-6.8, 0], [-5, 5], [0, 8], [5, 5], [6.8, 0], [6.4, -5.6]] as const) p.dot(EDGE, x, y, 0.9);
    p.bare();
  },
  'takes-notes': (p) => {
    p.shape(LEATHER, lit(2.6), [-9, -6, 7, -8, 9, 8, -7, 10], false).inked().shape(PAPER, lit(3), [-6.6, -4.4, 5.4, -5.8, 7, 6.4, -5, 8], false).bare();
    for (const y of [-1.4, 1.4, 4.2]) p.line(0x7a6a5c, 0.9, -4.4, y, 4.4, y - 1); p.bare();
    p.shape(WHITE, (x, y) => (x + y > 0 ? 2 : 3.4), [1, 3, 2.4, -4, 7, -10, 11, -12, 11, -6, 7, 0]).inked().line(0x7c88a4, 0.7, 1, 3.4, 9.6, -10).bare();
  },
  'heavy-sleeper': (p) => {
    p.shape(WHITE, lit(3), [-12, -8, -5, -6.6, 5, -6.6, 12, -8, 10.4, 0, 12, 8, 5, 6.8, -5, 6.8, -12, 8, -10.4, 0]).inked();
    for (const x of [-6, -1, 4]) p.line(0x7fb4ea, 1.7, x, -5.4, x + 0.6, 0, x, 5.4); p.bare().line(0xb4c0d6, 0.8, 9.6, -4.6, 8.4, 0, 9.6, 4.6).bare();
  },
  'crowd-darling': (p) => {
    p.shape(PINK, lit(2.4), [0, -4.6, 4.4, -8.6, 9.6, -6.4, 10, -0.6, 5.4, 5.4, 0, 10, -5.4, 5.4, -10, -0.6, -9.6, -6.4, -4.4, -8.6]).inked().dot(0xffffff, -5.4, -4.2, 2.2, 1.5).bare();
  },
  'show-off': (p) => {
    p.line(0x2f7a35, 1.6, -1, 12, 0, 4, 0, 0).inked(0.7);
    p.shape(GREEN, (x, y) => 2.2 + Math.sin(Math.atan2(y + 4, x) * 14) * 0.9, [0, -14, 6.4, -11, 9, -4, 5.6, 2, 0, 5, -5.6, 2, -9, -4, -6.4, -11]).inked();
    p.dot(0xffcf4a, 0, -4.6, 5, 5.6).bare().dot(0x2aa8c8, 0, -4.2, 3.7, 4.2).bare().dot(0x1e2f9c, 0, -3.6, 2.3, 2.6).bare();
  },
  'carrot-pockets': (p) => {
    for (const [x, y] of [[-8, -11], [-3, -12.6], [2, -12], [7, -11]] as const) p.limb(GREEN, [x * 0.3, -2], [x, y], 1.3, 2); p.inked();
    for (const [x, t] of [[-6, -7], [6, 7], [0, 0]] as const) p.limb(ORANGE, [x, -1], [t, 11], 3.8, 0.8).inked().line(0xc4541a, 0.8, x - 2, 2, x + 0.6, 2.4).line(0xc4541a, 0.8, x * 1.05, 5.4, x * 1.05 + 1.8, 5.2).bare();
  },
  'hay-fever': (p) => {
    p.shape(BLUE, (x, y) => 2.6 - x * 0.06 + Math.sin(x * 0.9) * 0.5 - y * 0.03, [-11, -8, -4, -4, 0, -6, 4, -4, 11, -8, 9, 2, 3, 6, 0, 12, -3, 6, -9, 2]).inked();
    for (const [x, y] of [[-7.4, -3.4], [-2.6, -0.6], [2.6, -1], [7.4, -3.8], [-4.6, 3], [0.2, 4.6], [5, 2.4], [0, 8.4]] as const) p.dot(0xffffff, x, y, 1.15); p.bare();
  },
  'lone-wolf': (p) => {
    p.shape(GREY, lit(2.3), [-10, -12, -4, -6.4, 4, -6.4, 10, -12, 10.4, -1, 5, 6, 0, 11, -5, 6, -10.4, -1], false).inked();
    p.shape(WHITE, 3, [-6.4, 2, -2, 1.4, 0, -2, 2, 1.4, 6.4, 2, 3, 6.6, 0, 9.4, -3, 6.6]).bare();
    for (const s of [-1, 1]) p.shape(PINK, 1.6, [s * 8.6, -8.6, s * 8.4, -3.8, s * 5.4, -5.4], false).bare().dot(0xffd033, s * 4.4, -0.6, 1.9, 1.3).bare().dot(EDGE, s * 4, -0.6, 0.8).bare();
    p.dot(EDGE, 0, 5.4, 1.8, 1.3).bare();
  },
  'mother-hen': (p) => {
    for (const x of [-2.4, 2]) p.line(0xf5842c, 1.3, x, 7, x, 11, x + 2, 11.4); p.inked(0.7);
    p.ball(YELLOW, -1, 3.4, 8.4, 6.4).limb(YELLOW, [-7, 2], [-11, -1.6], 3, 1).ball(YELLOW, 2, -5, 6.2).inked();
    p.shape(YELLOW, 1.5, [-5.6, 1.4, 1.6, 1.6, 0, 6, -4, 6.4]).bare().shape(ORANGE, 2.4, [7.4, -6, 12, -3.8, 7.4, -2.2], false).inked(0.8);
    p.dot(EDGE, 4.4, -5.8, 1.3, 1.6).bare().dot(0xffffff, 4, -6.4, 0.6).bare().dot(0xf5842c, 1.6, -3.2, 1.3, 0.8).bare();
  },
  'eagle-eye': (p) => {
    p.limb(GOLD, [-8, 8], [-3, 3], 3).inked().limb(WOOD, [-3, 3], [3, -3], 4).inked().limb(GOLD, [3, -3], [8, -8], 5).inked();
    p.ball(STEEL, 9.6, -9.6, 3.8).inked(0.7).dot(0x9fe0ff, 9.8, -9.8, 2.8).bare().dot(0xffffff, 8.8, -10.8, 1).bare();
  },
  'barn-door': (p) => {
    p.limb(WOOD, [-9, -9], [8, 7], 1.2).inked();
    p.shape(RED, (x, y) => (x > y ? 3 : 1.8), [-14, -9, -10, -13, -3, -7.4, -3.4, -3, -7.6, -3.2], false).inked().line(0x5c1020, 0.8, -12, -11.4, -4, -4).bare();
    // Where it went in.
    p.shape(IRON, 0.4, [5, 8, 7, 3.6, 11, 4, 10, 8.6, 7, 10.4], false).bare().limb(WOOD, [2, 1.4], [7.4, 6.4], 1.2).bare();
  },
  'giant-killer': (p) => {
    p.line(0xdc3e3a, 1.7, -8, -9, -2, -3.4).line(0xdc3e3a, 1.7, 8, -9, 2, -3.4).inked(0.7);
    p.limb(WOOD, [0, 2], [0, 12], 2.4).limb(WOOD, [0, 2], [-7.6, -9.6], 2.4, 2).limb(WOOD, [0, 2], [7.6, -9.6], 2.4, 2).inked();
    p.ball(GREY, 0, -4, 3).inked(0.8);
  },
  hothead: (p) => {
    p.shape(RED, 2.3, [0, 10.6, -7, 8, -9.6, 1.4, -7, -5, -4.8, -1.6, -3.4, -8, 1, -14, 2, -7.4, 5, -4, 7, -8, 9.6, 1, 7, 8]).inked();
    p.shape(ORANGE, 2.5, [0, 9.6, -5, 7.4, -6.4, 2, -3, -1, -1, -6, 2.4, -1, 5.4, -0.6, 6.4, 3, 4.6, 7.4]).bare().shape(YELLOW, 3, [0, 9, -3, 7, -3, 3.4, 0, -0.4, 3, 4, 2.6, 7.4]).bare();
  },
  sunny: (p) => {
    p.limb(GREEN, [0, 4], [1, 13], 1.4).limb(GREEN, [1, 11], [7, 8], 1, 2).inked(0.8);
    for (let i = 0; i < 12; i++) { const a = i * 0.5236; p.limb(YELLOW, [Math.cos(a) * 4, Math.sin(a) * 4 - 2], [Math.cos(a) * 9.4, Math.sin(a) * 9.4 - 2], 2, 1.1); } p.inked();
    p.ball(WOOD, 0, -2, 5).inked(0.6); for (const [x, y] of [[-2, -4], [1.4, -4.4], [0, -1.6], [-2.6, 0], [2.6, -0.6]] as const) p.dot(0x4c2614, x, y, 0.7); p.bare();
  },
  'dragon-manners': (p) => {
    p.shape(PURPLE, lit(2.2), [-2, 1, -5, -8, -13, -10, -11.4, -3, -12.4, 2, -8, 2, -5, 6], false).inked();
    p.limb(MINT, [0, 8], [-9, 10], 3.4, 1).ball(MINT, 1, 5, 5.6, 6).limb(MINT, [2, 1], [3, -5], 3.4).ball(MINT, 3.6, -6, 5).limb(MINT, [5, -4.6], [10.4, -3.4], 3.2, 2.6).inked();
    for (const x of [0.6, 4.4]) p.limb(YELLOW, [x, -10], [x - 1.6, -13.4], 1.3, 0.5); p.inked(0.7);
    p.shape(YELLOW, 3.2, [2.4, 0, 5.2, 1, 6, 6, 3.4, 10, 1.4, 5]).bare().dot(0xffffff, 4.8, -7, 1.8, 2).bare().dot(EDGE, 5.4, -6.8, 1, 1.4).bare().dot(EDGE, 11, -4.6, 0.7).line(0x0e4a3c, 0.8, 6.4, -1.8, 10.6, -1.6).bare();
  },
  geese: (p) => {
    p.shape(WHITE, lit(2.7), [-11, 13, -9, 6, -4, 2, -4, -4, -6, -9, -2, -13, 4, -12.6, 6, -8, 4, -4, 4.4, 2, 9, 7, 11, 13]).inked();
    p.shape(ORANGE, (_x, y) => (y < -7 ? 2.8 : 1.6), [4.4, -10.6, 9, -9, 13, -6.8, 8.6, -5.4, 4, -5.8]).inked(0.8).line(0x7c2c10, 0.7, 5, -7.6, 11.4, -7).bare();
    // It is always looking at you.
    p.dot(EDGE, 1.8, -9.4, 1.3, 1.5).bare().dot(0xffffff, 1.4, -10, 0.5).bare().line(EDGE, 1.1, -0.6, -12, 3.6, -11).bare();
  },
  'good-nose': (p) => {
    p.shape(LEATHER, lit(2.5), [-3.6, -4, 3.6, -4, 9, 2, 9.6, 9, 5, 12, -5, 12, -9.6, 9, -9, 2]).inked();
    for (const [x, y] of [[-5, -8], [4.6, -8.4], [0, -10], [-1.6, -6.4], [3, -6]] as const) p.ball(GOLD, x, y, 3).inked(0.6);
    p.limb(RED, [-4.6, -3.4], [4.6, -3.4], 1.4).inked(0.7).ball(GOLD, 0, 5, 3.6).inked(0.5).line(0x8a5a10, 0.9, 0, 3, 0, 7).bare();
  },
  'no-direction': (p) => {
    p.shape(PAPER, (x) => (Math.floor((x + 12) / 6) % 2 ? 2.1 : 3.1), [-12, -7, -6, -9, 0, -7, 6, -9, 12, -7, 12, 8, 6, 6, 0, 8, -6, 6, -12, 8], false).inked();
    p.line(0x3d8be0, 1.8, 11, -3, 6, -1, 3, 3, 4, 6).bare().dot(0x55ac44, -7, -4.4, 2.6, 2).dot(0x55ac44, -4.4, -2.6, 2.2, 1.8).bare();
    for (const [x, y] of [[-9, 4.6], [-6, 3], [-3, 2.6], [-0.4, 0.6]] as const) p.dot(0xa02632, x, y, 0.8); p.bare();
    p.line(0xdc3e3a, 1.4, 1, -5, 4.6, -1.4).line(0xdc3e3a, 1.4, 4.6, -5, 1, -1.4).bare();
  },
  'silver-tongue': (p) => {
    p.limb(GREEN, [0, 1], [-1, 13], 1.2).limb(GREEN, [-0.6, 9], [-7, 5.6], 1, 2.2).limb(GREEN, [-0.6, 7], [6, 4.4], 1, 2.2).inked(0.8);
    p.ball(RED, 0, -5, 8, 7.4).inked().line(0x5c1020, 1.1, -5, -6, -2, -9, 2.4, -8.6, 4, -5.4, 1.6, -3, -1.4, -4, -0.6, -6.2).line(0x5c1020, 1.1, -6, -3, -2.6, 0, 2.6, 0, 6, -3.4).bare();
  },
  'works-for-pie': (p) => {
    steam(p, -4, 3);
    p.shape(GREY, lit(2.4), [-9.4, 3, 9.4, 3, 6.6, 10.6, -6.6, 10.6], false).inked();
    p.shape(PASTRY, (x, y) => 2.8 - x * 0.06 - (y + 1) * 0.1, [-11.4, 3.4, -9, -2, 0, -5, 9, -2, 11.4, 3.4, 0, 5]).inked();
    for (const x of [-9, -4.6, 0, 4.6, 9]) p.ball(PASTRY, x, 3.6, 2.5, 1.9); p.inked(0.6).line(0x8a2a3c, 1.5, -3.4, -2.4, -2, 0.4).line(0x8a2a3c, 1.5, 0.6, -3, 0.6, 0).line(0x8a2a3c, 1.5, 4.4, -2.4, 3, 0.4).bare();
  },
  'expensive-tastes': (p) => {
    for (const x of [-4.4, 0, 4.4]) p.ball(WHITE, x, 11 - Math.abs(x) * 0.3, 2); p.inked(0.7);
    for (let i = 0; i < 10; i++) p.ball(GOLD, Math.cos(i * 0.628) * 8.4, Math.sin(i * 0.628) * 7.8 - 2, 2.4); p.inked();
    p.shape(PURPLE, (x, y) => (Math.abs(x) + Math.abs(y + 2) < 3.4 ? 3 : x + y < -2 ? 3.6 : 1.4), [-6.6, -4, -3, -8, 3, -8, 6.6, -4, 6.6, 0, 3, 4, -3, 4, -6.6, 0], false).inked(0.6).dot(0xffffff, -2.8, -5, 1.4).bare();
  },
  'old-campaigner': (p) => {
    const medal = (x: number, y: number, ribbon: Ramp, metal: Ramp): void => { p.shape(ribbon, 2.3, [x - 2.8, -10, x + 2.8, -10, x + 2.4, y, x - 2.4, y], false).inked().line(0xffffff, 1.3, x, -9.4, x, y - 1).bare().ball(metal, x, y + 2.6, 3.8).inked().dot(metal[4], x - 1, y + 1.4, 1).bare(); };
    medal(-7.6, 2, RED, GOLD); medal(7.6, 2, GREEN, ORANGE); medal(0, 5, BLUE, WHITE);
  },
  homebody: (p) => {
    steam(p, -4, 1.6);
    p.line(TEAL[2], 2.4, 5.4, 0, 10, 0.4, 10, 5.6, 5, 7).inked();
    p.shape(TEAL, lit(2.3), [-8.6, -2.6, 6, -2.6, 5.4, 10.6, -8, 10.6], false).inked().shape(WOOD, 1.4, [-7.4, -2.8, 4.8, -2.8, 4, -1, -6.6, -1], false).bare().line(TEAL[4], 1.5, -5.8, 1.4, -5.6, 7.6).bare();
  },
  polishes: (p) => {
    const star = (x: number, y: number, r: number): void => { const k = r * 0.17; p.shape(YELLOW, 4, [x, y - r, x + k, y - k, x + r, y, x + k, y + k, x, y + r, x - k, y + k, x - r, y, x - k, y - k], false).bare().dot(0xffffff, x, y, r * 0.3).bare(); };
    for (const [x, y, r] of [[-2, -2, 12.4], [7.4, 6.6, 6.6], [7, -9, 4.6]] as const) {
      const k = r * 0.24; p.shape(YELLOW, 1, [x, y - r - 1, x + k, y - k, x + r + 1, y, x + k, y + k, x, y + r + 1, x - k, y + k, x - r - 1, y, x - k, y - k], false).bare(); star(x, y, r);
    }
  },
  rusty: (p) => {
    p.shape(RUST, (x, y) => 2 + Math.sin(x * 1.3 + y * 0.7) * Math.sin(y * 1.1 - x * 0.4) * 1.5, [-10, -3, -6, -8.4, 0, -6.6, 5, -9, 10, -3, 9, 3, 7, 5, 6.6, 11, 4.4, 11, 4, 4.4, 0, 4, -1, 8.6, -3.4, 8.6, -4, 3.6, -8.4, 3]).inked(0.7);
    for (const [x, y] of [[-5, -3], [1, -2.4], [5.4, -4.4], [3, 1], [-3, 0.6]] as const) p.dot(0x5a200c, x, y, 1.1); p.bare();
  },
  'lucky-socks': (p) => {
    p.shape(WHITE, lit(2.9), [-6, -11.4, 2.6, -11.4, 2.8, 1, 9, 4.4, 10.6, 8.6, 7.4, 11.4, -1, 10.6, -5.6, 5.6], false).inked();
    for (const y of [-10, -5.4, -0.8]) p.shape(RED, lit(2.4), [-5.8, y, 2.6, y, 2.6, y + 2.4, -5.8, y + 2.4], false); p.shape(RED, 2.1, [-3.4, 7.8, 2.6, 2, 4.8, 3, -1, 10], false).bare().shape(YELLOW, 2.2, [6, 11, 7.6, 4.4, 10, 6.4, 10.4, 9.4, 7.4, 11.2]).bare();
  },
  'healing-hands': (p) => {
    p.limb(WOOD, [0, -11], [0, -8], 2.4).inked().shape(WHITE, 2.8, [-3, -8.4, 3, -8.4, 3, -3, 8, 2, 8.6, 9, 5, 12, -5, 12, -8.6, 9, -8, 2, -3, -3]).inked();
    p.shape(MINT, lit(2.4), [-7, 2.6, 0, 1.8, 7, 2.6, 7.4, 8.6, 4.4, 10.8, -4.4, 10.8, -7.4, 8.6]).bare().dot(0xffffff, -4.4, 4.6, 1.2, 2.2).dot(0xc8fae0, 2, 6, 1.2).dot(0xc8fae0, 4, 8.6, 0.8).bare();
  },
};

/** The two shoulders of a portrait. Every one of them, painted or cut from the sheet, is framed the same. */
const SHOULDERS: readonly Vec[] = [[13, 57], [59, 57]];
/** On the shoulders of a portrait. Somebody smug has a rosette on the first, so that one stays clear. */
export function paintKeepsakes(e: Easel, ids: readonly Keepsake[], face?: Face): void {
  const places = face?.temper === 'smug' ? SHOULDERS.slice(1) : SHOULDERS;
  places.forEach(([x, y], i) => { const id = ids[i]; if (id) LARGE[id](new Pen(e, x, y)); });
  e.stamp(null);
}

/** Just the keepsakes, clear all round, to lay over one of the eight named knights' portraits. */
export function keepsakesOver(ids: readonly Keepsake[]): PixelBuffer {
  const e = new Easel();
  paintKeepsakes(e, ids);
  return e.finish(true);
}

export const KEEPSAKE_SIZE = 32;
/** One by itself, to put beside the trait it stands for. */
export function keepsakeArt(id: Keepsake): PixelBuffer {
  const e = new Easel(), mid = PORTRAIT_SIZE / 2, out = new PixelBuffer(KEEPSAKE_SIZE, KEEPSAKE_SIZE), from = mid - KEEPSAKE_SIZE / 2;
  LARGE[id](new Pen(e, mid, mid)); e.stamp(null);
  const { data } = e.finish(true);
  for (let y = 0; y < KEEPSAKE_SIZE; y++) { const k = ((y + from) * PORTRAIT_SIZE + from) * 4; out.data.set(data.subarray(k, k + KEEPSAKE_SIZE * 4), y * KEEPSAKE_SIZE * 4); }
  return out;
}
