// src/art/knights/arms.ts — a house's arms: how the cloth is divided, and the badge on it. The same few
// rules paint a shield 12 pixels wide, a horse's cloth and the big banner you design.
import type { PixelBuffer } from '../pixel';
import { Brush, type RampAt } from './brush';
import { GOLD, livery, WOOD, type HouseId, type Livery, type Ramp } from './palette';

export const PATTERNS = ['plain', 'halves', 'quarters', 'stripes', 'bars', 'chevron', 'slash', 'checks'] as const;
export type Pattern = (typeof PATTERNS)[number];
export const PATTERN_NAMES: Readonly<Record<Pattern, string>> = {
  plain: 'Plain', halves: 'Halves', quarters: 'Quarters', stripes: 'Stripes', bars: 'Bars', chevron: 'Chevron', slash: 'Slash', checks: 'Checks',
};

/** The first seven are the ones knights bring with them. The rest are only ever chosen. */
export const BADGES = ['cross', 'lion', 'star', 'sun', 'wing', 'leaf', 'claw', 'goose', 'boot', 'pie', 'toe', 'snail'] as const;
export type Badge = (typeof BADGES)[number];
export const BADGE_NAMES: Readonly<Record<Badge, string>> = {
  cross: 'Cross', lion: 'Lion', star: 'Star', sun: 'Sun', wing: 'Wings', leaf: 'Leaf', claw: 'Claw marks',
  goose: 'Goose', boot: 'Boot', pie: 'Pie', toe: 'The toe of Saint Odd', snail: 'Snail',
};

export interface Arms { pattern: Pattern; badge: Badge }
export const isPattern = (v: unknown): v is Pattern => (PATTERNS as readonly unknown[]).includes(v);
export const isBadge = (v: unknown): v is Badge => (BADGES as readonly unknown[]).includes(v);

/** Whether the second colour shows at a point of the cloth. (0, 0) is its middle, and its edges are at -1 and 1. */
export function isTrimAt(pattern: Pattern, x: number, y: number): boolean {
  switch (pattern) {
    case 'plain': return false;
    case 'halves': return x >= 0;
    case 'quarters': return (x >= 0) !== (y >= 0);
    case 'stripes': return Math.abs(x) > 0.2 && Math.abs(x) < 0.62;
    case 'bars': return Math.abs(y) > 0.24 && Math.abs(y) < 0.62;
    case 'chevron': { const d = y - Math.abs(x) * 0.8; return d > -0.3 && d < 0.3; }
    case 'slash': return Math.abs(x - y) < 0.42;
    case 'checks': return (Math.floor((x + 1) * 2) + Math.floor((y + 1) * 2)) % 2 !== 0;
  }
}

/** A house's colours with its pattern on them, for whatever wears it. */
export function dressed(house: HouseId, pattern?: Pattern): Livery {
  const c = livery(house);
  return pattern && pattern !== 'plain' ? { ...c, pattern } : c;
}

/** Cloth `c` stretched over a shape with its middle at (x, y), reaching `rx` and `ry` each way. */
export function clothOver(c: Livery, x: number, y: number, rx: number, ry: number, ground: Ramp = c.cloth, figure: Ramp = c.trim): Ramp | RampAt {
  const { pattern } = c;
  return pattern ? (px, py) => (isTrimAt(pattern, (px - x) / rx, (py - y) / ry) ? figure : ground) : ground;
}

// ── The badges, as big as they come ────────────────────────────────────────
// T light, t shade, d deep. The small ones, for shields, are in gear.ts.
const BIG: Readonly<Record<Badge, readonly string[]>> = {
  cross: [
    '....TTTTT....', '.....TTt.....', '.....TTt.....', '.....TTt.....', 'T....TTt....T', 'TT...TTt...Tt', 'TTTTTTTTTTTTt', 'TTTTTTTTTTTTt', 'Tttt.TTt.tttt',
    'T....TTt....t', '.....TTt.....', '.....TTt.....', '.....TTt.....', '.....TTt.....', '....TTTtt....'],
  lion: [
    '....TT.........', '..TTTTTT.....TT', '.TTdTTTTT....tT', 'TTTTTTTTTT....T', '.ttTTTTTTt...TT', '..TTTTTTTTT..T.', '.TTtTTTTTTTT.T.', 'TT..TTTTTTTTTT.', 'T.TTtTTTTTTTT..',
    '.TTt.TTTTTTTT..', '.T...TTttTTTT..', '....TTt..tTTT..', '....TT....tTT..', '...TTt.....TT..', '..TTT....TTTT..'],
  star: [
    '......T......', '......T......', '.....TTt.....', '.....TTt.....', 'TTTTTTTTTtttt', '.TTTTTTTTttt.', '..TTTTTTttt..', '...TTTTttt...', '...TTTTttt...', '..TTTTttttt..', '..TTTt.tttt..', '.TTt.....ttt.', '.T.........t.'],
  sun: [
    '.......T.......', '..T....T....T..', '...T...T...T...', '....TTTTTTT....', '...TTTTTTTTT...', '..TTTTTTTTTtt..', '..TTdTTTTdTtt..', 'TTTTTTTTTTTttTT', '..TTTTTTTTTtt..', '..TTdTTTTdTtt..', '...TTddddTtt...', '....TTTtttt....', '...T...T...T...', '..T....T....T..', '.......T.......'],
  wing: [
    'TT...........TT', 'TTT.........TTT', 'TTTT.......TTTT', '.TTTT.....TTTT.', 'tTTTTT...TTTTTt', '.tTTTT...TTTTt.', '.TtTTTT.TTTTtT.', '..TtTTT.TTTtT..', '..tTtTT.TTtTt..', '...tTtTTTtTt...', '....tTtTtTt....', '.....tTTTt.....', '......tTt......', '.......t.......'],
  leaf: [
    '...........TT', '.......TTTTTT', '.....TTTTTTtT', '...TTTTTTTtTT', '..TTTTTTTtTTT', '.TTTtTTTtTTT.', '.TTTTtTtTTTT.', 'TTTTTTtTTTTT.', 'TtttttTtTTT..', 'TTTTTtTTTT...', '.TTTtTTTT....', '..TtTTTT.....', '..t..........', '.t...........', 't............'],
  claw: [
    '..T....T....T..', '..TT...TT...TT.', '..TTt..TTt..TTt', '..TTt..TTt..TTt', '..TTt..TTt..TTt', '..TTt..TTt..TTt', '.TTt..TTt..TTt.', '.TTt..TTt..TTt.', '.TTt..TTt..TTt.', 'TTt..TTt..TTt..', 'TTt..TTt..TTt..', 'TT...TT...TT...', 'T....T....T....'],
  goose: [
    '...TTTT........', '..TTTTTT.......', 'dddTdTTT.......', '.ddTTTTT.......', '...ttTTT.......', '.....TTT.......', '.....TTT......T', '....TTTT....TTT', '....TTTTTTTTTTT', '...TTTTtTTTTTT.', '...TTTTTtttTTT.', '...tTTTTTTTTt..', '....tTTTTTTt...', '.....ttttt.....', '......d..d.....', '.....dd.dd.....'],
  boot: [
    '..TTTTTTTT...', '..dddddddd...', '..TTTTTTtt...', '...TTTTTt....', '...TTTTTt....', '...TTTTTt....', '...TTTTTt....', '...TTTTTTt...', '...TTTTdTTt..', '...TTTTTTTTTT', '...TTTTTdTTTT', '...tTTTTTTTTT', '..dddddddddddd', '..dddd...ddddd'],
  pie: [
    '....T...T......', '...T...T...T...', '....T...T...T..', '...T...T...T...', '...............', '.....TTTTT.....', '...TTTTTTTTT...', '..TTTdTdTdTTT..', '.TTTTTTTTTTTTT.', 'TTtTTtTTtTTtTTT', '.ddddddddddddd.', '.TtTtTtTtTtTtT.', '..TtTtTtTtTtT..', '..tttttttttt...'],
  toe: [
    '....TTTTT....', '..TTTTTTTTT..', '.TTtttttttTT.', '.TtTTTTTTTtT.', 'TTtTTTTTTTtTT', 'TTtTTTTTTTtTT', 'TTtTTTTTTTtTt', 'TTTtttttttTTt', '.TTTTTTTTTTt.', '.TTTTTTTTTTt.', '..TdddddddT..', '..TTTTTTTTt..', '..TTdddddTt..', '..TTTTTTTTt..', '..TTTTTTTTt..', '...tttttttt..'],
  snail: [
    '..............T.T', '....TTTTT.....T.T', '..TTTTTTTTT...T.T', '.TTTdddddTTT..TTT', '.TTdTTTTTdTT.TTdT', 'TTdTTdddTTdTTTTTT', 'TTdTdTTdTTdTTTTT.', 'TTdTTdTdTTdTTTT..', 'TTTdTTTdTdTTTTT..', '.TTTdddddTTTTT...', '.tTTTTTTTTTTTT...', 'tTTTTTTTTTTTT....', 'ttttttttttttt....'],
};

const pad = (rows: readonly string[]): string[] => { const w = Math.max(...rows.map((r) => r.length)); return rows.map((r) => r.padEnd(w, '.')); };

/** The size of the hanging banner. */
export const BANNER_SIZE = { w: 42, h: 54 } as const;
/** The house banner on its pole, for designing and for showing off. */
export function bannerArt(house: HouseId, { pattern, badge }: Arms): PixelBuffer {
  const { w, h } = BANNER_SIZE, b = new Brush(w, h, w / 2, 5), c = dressed(house, pattern), half = 15, mid = 21;
  const tone = (x: number): 1 | 2 | 3 => (x < -9 ? 3 : x < 8 ? 2 : 1);
  b.poly(clothOver(c, 0, mid, half, 21), tone, -half, 1, half, 1, half, 46, half / 2, 40, 0, 46, -half / 2, 40, -half, 46); b.stamp();
  // A border, so a pattern never runs off into whatever is behind.
  b.line(c.trim[3], -half + 1, 2, -half + 1, 42); b.line(c.trim[1], half - 1, 2, half - 1, 42); b.stamp(null);
  drawBadge(b, badge, c, 0, mid);
  b.limb(WOOD, [-18, 0], [18, 0], 1.5); b.stamp();
  b.ball(GOLD, -18, 0, 2.2); b.ball(GOLD, 18, 0, 2.2); b.stamp();
  return b.out;
}

export const BADGE_SIZE = 22;
/** A badge alone, for choosing one. The cloth behind it is the page's to paint. */
export function badgeArt(house: HouseId, badge: Badge): PixelBuffer {
  const b = new Brush(BADGE_SIZE, BADGE_SIZE, BADGE_SIZE / 2, BADGE_SIZE / 2);
  drawBadge(b, badge, livery(house), 0, 0);
  return b.out;
}

function drawBadge(b: Brush, badge: Badge, c: Livery, x: number, y: number): void {
  b.grid(pad(BIG[badge]), { T: c.trim[3], t: c.trim[2], d: c.cloth[0] }, x, y); b.stamp(c.cloth[0]);
}
