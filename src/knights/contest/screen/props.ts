// src/knights/contest/screen/props.ts — the things in the odd contests: pies, dragons, scarecrows and
// what gets thrown at poets. Pure pixels, painted once each and kept by the stage.
import type { PixelBuffer } from '../../../art/pixel';
import type { Costume } from './stage';
import type { Bite, Flight } from './acting';
import type { Figure } from '../../../art/knights/roster';
import { dressed } from '../../../art/knights/arms';
import { drawKnight } from '../../../art/knights/body';
import { poseAt } from '../../../art/knights/pose';
import { CLOSED } from '../../../art/knights/people/face';
import { Brush } from '../../../art/knights/brush';
import { CREAM, FUR, GOLD, IRON, LEATHER, STEEL, WOOD, type Ramp } from '../../../art/knights/palette';
import { dye } from '../../../labs/art/chibi/ink';

/** A picture and the point in it that stands on the spot. */
export interface Prop { art: PixelBuffer; x: number; y: number }
const paint = (w: number, h: number, x: number, y: number, draw: (b: Brush) => void): Prop => {
  const b = new Brush(w, h, x, y);
  draw(b); b.stamp();
  return { art: b.out, x, y };
};

const CRUST: Ramp = [0x6b3a1c, 0xa7642c, 0xd2934a, 0xeebb6e, 0xffe0a0];
const EMBER: Ramp = [0x8c211b, 0xd6452b, 0xf08a35, 0xf9d765, 0xfff6c4];
const LEAF: Ramp = [0x24591f, 0x3b8a34, 0x63b041, 0x92d466, 0xc8f09a];
const TURNIP: Ramp = [0x6a2f5c, 0xa04c86, 0xe6cfe0, 0xf6eaf2, 0xffffff];

/** A pie on its plate, with this many bites out of it (0 to 3). Four bites is an empty plate. */
export const BITES = 4;
export const pie = (bites: number, burning = false): Prop => paint(34, 34, 17, 28, (b) => {
  b.ball(CREAM, 0, 0, 13, 3); b.stamp();
  if (bites >= BITES) { b.ball(CRUST, -3, -2, 2, 1); b.ball(CRUST, 4, -1, 1.5, 1); b.stamp(null); return; }
  const right = 11 - bites * 5;
  b.poly(CRUST, (x) => (x < -4 ? 3 : x > 4 ? 1 : 2), -11, -8, right, -8, right - 2, -1, -9, -1); b.stamp();
  b.poly(CRUST, (_x, y) => (y < -10 ? 4 : 3), -12, -8, -8, -12, Math.max(-6, right - 4), -12, right + 1, -8); b.stamp();
  for (let x = -7; x < right - 3; x += 5) b.line(CRUST[1], x, -10, x + 2, -10);
  b.stamp(null);
  if (burning) { b.limb(EMBER, [-4, -13], [-5, -19], 3, 0.6, 0.2); b.limb(EMBER, [2, -13], [3, -23], 4, 0.6, 0.2); b.stamp(EMBER[0]); }
});

/** A length of trestle table with a cloth over it. Tiles side by side. */
export const TABLE = { w: 24, h: 26 } as const;
export const table = (cloth: Ramp): Prop => paint(TABLE.w, TABLE.h, 0, 0, (b) => {
  b.poly(CREAM, 3, 0, 0, TABLE.w, 0, TABLE.w, 4, 0, 4);
  b.poly(CREAM, (x) => (x % 12 < 1.5 ? 1 : 2), 0, 4, TABLE.w, 4, TABLE.w, 17, 0, 17);
  b.poly(cloth, 2, 0, 14, TABLE.w, 14, TABLE.w, 17, 0, 17);
  for (let x = 0; x < TABLE.w; x += 12) b.poly(cloth, 1, x, 17, x + 12, 17, x + 6, 21);
  b.stamp(null);
});

/** Keep the rider's real armour and colours. Both hands are needed here. */
function freeHands(who: Figure): Figure {
  const { shield: _shield, ...look } = who.look;
  return { ...who, look };
}

/** Draw the whole tabletop scene together so the food stays with the hands. */
export function diner(who: Costume, bite: Bite, lift: number, eaten: number, drop: number, idle: number): Prop {
  return paint(68, 80, 34, 77, (b) => {
    const colours = dressed(who.house, who.look.pattern);
    const p = poseAt('idle', idle, false), whole = bite === 'whole', tiny = bite === 'pinch', slice = bite === 'slice';
    const eating = tiny || whole || slice, reaching = bite === 'dab' || bite === 'fork';
    p.held = 'none';
    p.blink ||= bite === 'full' || bite === 'gulp' || bite === 'wince';
    p.shout = (eating && lift > 0.6) || bite === 'cheer';
    p.lean = bite === 'wince' ? -18 : bite === 'full' ? -10 : bite === 'peer' ? 16 : slice ? 10 * lift : whole ? -6 * lift : 0;
    p.nod = bite === 'peer' || bite === 'full' ? 18 : bite === 'gulp' ? -15 : 0;
    p.sink = bite === 'full' ? 4 : bite === 'peer' ? 3 : 0;
    p.near = whole ? [-3, 10 - lift * 14] : tiny ? [2 + lift * 10, 6 - lift * 10] : slice ? [7 + lift * 6, 5 - lift * 10]
      : bite === 'dab' ? [12, -3] : bite === 'fork' || bite === 'cheer' ? [-10, -11]
      : bite === 'full' ? [8, 6] : bite === 'wince' ? [-9, -4] : [-5, 7];
    p.far = whole ? [5, 10 - lift * 14] : tiny ? [9, -2] : bite === 'cheer' ? [9, -9] : [4, 8];
    const foot = -9 + drop;
    b.at(0, foot, 0, () => {
      const { head, hand, far } = drawKnight(b, freeHands(who), colours, p);
      // Even a masked knight can lift a little hatch. Leave the crest and eye slit intact.
      const { head: style, face } = who.look;
      const closed = face ? CLOSED.has(face.headgear) : style === 'bascinet' || style === 'greatHelm' || style === 'winged';
      if (closed && (eating || reaching)) b.at(head[0] + 6, head[1] + 7, 0, () => {
        b.poly(IRON, 0, -5, -3, 6, -3, 5, 3, -4, 3); b.stamp();
        b.line(GOLD[3], -5, -3, 5, -3); b.line(STEEL[4], -4, 3, 4, 3); b.stamp(null);
        b.limb(STEEL, [6, -3], [9, -5], 1.5); b.stamp();
      });
      if (tiny || slice) {
        const x = hand[0] + 4 + lift * 2, y = hand[1] - 2;
        b.ball(CRUST, x, y, tiny ? 2.6 : 5, tiny ? 2 : 3.6); b.stamp();
        b.line(CRUST[4], x - 1, y - 1, x + 1, y - 1); b.stamp(null);
      }
      if (bite === 'dab') b.at(...hand, 0, () => {
        b.poly(CREAM, 4, 0, -4, 8, -5, 9, 2, 5, 9, -2, 7); b.stamp();
        b.line(colours.cloth[2], 0, 5, 5, 7, 7, 3); b.stamp(null);
      });
      if (bite === 'fork') b.at(...hand, 0, () => {
        b.limb(STEEL, [0, -2], [0, -10], 1.4);
        for (const x of [-3, 0, 3]) b.line(STEEL[4], 0, -9, x, -10, x, -15);
        b.stamp();
      });
      if (whole && lift > 0) {
        const plate = pie(0);
        const [x, y] = b.p((hand[0] + far[0]) / 2, hand[1] + 3);
        b.out.blit(plate.art, Math.round(x) - plate.x, Math.round(y) - plate.y);
      }
    });
    // The trestle hides the legs, even when a knight slides all the way under it.
    const [mid, edge] = b.p(0, -TABLE.h + 2), top = table(colours.cloth);
    b.out.data.fill(0, edge * b.out.w * 4);
    for (const x of [-TABLE.w, 0]) b.out.blit(top.art, mid + x, edge);
    if (!whole || lift === 0) {
      const plate = pie(eaten);
      b.out.blit(plate.art, mid + 2 - plate.x, edge + 2 - plate.y);
    }
  });
}

/** Whose dragon is whose. */
export const HIDES: readonly Ramp[] = [0x4aa84a, 0xd65a4a, 0x4b86d6, 0xb06ad0, 0xe0a13a].map((c) => dye(c));
/** (0, 0) is the saddle. Keep its wings, feet and rider in the same frame. */
export function dragon(who: Costume, hide: Ramp, f: Flight): Prop {
  const { wing: wings, grounded, cross, ride, turned, napping, snack, reach } = f;
  const belly: Ramp = [hide[0], CREAM[1], CREAM[2], CREAM[3], CREAM[4]];
  const wing = (b: Brush, side: number, lift: number): void => {
    const top = grounded ? 2 : [-30, -12, 8][wings]! + lift, out = grounded ? -18 : -24;
    b.poly(hide, (px, py) => ((px + py) % 9 < 1.4 ? 1 : 3), side, 4, side - 4, top * 0.7, side + out, top, side + out + 3, top * 0.4 + 6, side + out + 9, 9, side - 12, 10);
    b.stamp(); b.limb(hide, [side, 4], [side - 4, top * 0.7], 1.6, 1.2); b.limb(hide, [side - 4, top * 0.7], [side + out, top], 1.2, 0.8); b.stamp();
  };
  return paint(94, 90, 46, 64, (b) => {
    if (!grounded) wing(b, 4, -3);
    b.limb(hide, [-14, 10], [-30, 14], 5, 3); b.limb(hide, [-30, 14], [-40, grounded ? 16 : 6], 3, 1.4); b.stamp();
    b.poly(EMBER, 2, -44, grounded ? 14 : 2, -36, grounded ? 13 : 1, -39, grounded ? 20 : 9); b.stamp();

    const rider = freeHands(who), colours = dressed(who.house, who.look.pattern);
    if (napping) {
      // Peeping out under the folded wing. The same rider and saddle all the way down.
      const flat = poseAt('idle', 0, true);
      flat.held = 'none'; flat.blink = true; flat.lean = -60; flat.nod = 18;
      flat.near = [-7, -6];
      drawKnight(b, rider, colours, flat, { hip: [-7, 13], foot: [4, 16], lean: 0 });
    }
    for (const lx of [-10, 9]) { b.limb(hide, [lx, 14], [lx + (lx < 0 && f.kick ? -11 : grounded ? 5 : -2), grounded ? 19 : 22], 3.4, 2.6); b.stamp(); }
    b.ball(hide, 0, 9, 20, 10); b.stamp();
    b.ball(belly, 3, 14, 13, 4); b.stamp(null);
    // One continuous neck. Turn back towards the rider's raised hand for a snack.
    const hx = turned ? 37 - reach : grounded ? 30 : 28;
    const hy = napping ? 13 : turned ? -20 + reach : ride === 'race' ? -5 : -13;
    const d = turned ? -1 : 1;
    b.limb(hide, [14, 6], [hx - 3, hy + 3], 6.5, 5); b.stamp();
    b.at(hx, hy, 0, () => {
      b.limb(LEATHER, [-4 * d, -5], [-9 * d, -11], 1.8, 0.7); b.stamp();
      b.ball(hide, 0, 0, 8, 7); b.limb(hide, [4 * d, 2], [12 * d, 3], 4.6, 3.6); b.stamp();
      b.dot(hide[0], 13 * d, 1);
      b.line(hide[0], 6 * d, 3, 8 * d, 5, 15 * d, 5);
      b.dot(CREAM[4], 10 * d, 5); b.dot(CREAM[4], 10 * d, 6);
      if (napping || (turned && !snack)) b.line(hide[0], d, -1, 3 * d, -2, 6 * d, -1);
      else {
        b.poly(CREAM, 4, 0, -5, 5 * d, -5, 5 * d, 0, 0, 0);
        b.poly(STEEL, 0, 3 * d, -4, 5 * d, -4, 5 * d, 0, 3 * d, 0);
        if (cross) { b.line(hide[0], -d, -7, 5 * d, -4); b.line(hide[0], -d, -6, 5 * d, -3); }
      }
      b.stamp(null);
    });
    if (!grounded && !turned) for (const [sx, sy] of [[13, -4], [18, -9]] as const) b.poly(EMBER, 2, sx, sy + 4, sx - 3, sy - 2, sx + 4, sy);
    b.stamp();
    b.poly(LEATHER, 2, -11, -3, 8, -3, 10, 5, -13, 5); b.stamp();
    b.limb(LEATHER, [7, 1], [8, -6], 2); b.stamp();
    b.ball(GOLD, 8, -6, 2); b.stamp();

    if (napping) { wing(b, -10, 0); return; }

    // The hips stay in the saddle even when the wings throw the shoulders forward.
    const p = poseAt('idle', 0, true), beat = wings - 1;
    p.held = 'none';
    p.lean = ride === 'grip' ? 19 + beat * 7 : ride === 'race' ? 24 : ride === 'brake' ? -21
      : ride === 'slump' ? 15 : ride === 'spur' ? -10 : turned ? 6 : 0;
    p.sink = ride === 'slump' ? 5 : ride === 'grip' ? 3 - beat : 0;
    p.nod = ride === 'slump' ? 18 : ride === 'brake' ? -12 : 0;
    p.blink = ride === 'grip' || ride === 'slump';
    p.shout = ride === 'spur' || ride === 'grip' || ride === 'brake';
    p.sway = ride === 'race' ? -3 : beat;
    p.near = ride === 'spur' ? [-11, 4 - reach * 4] : ride === 'cheer' ? [-9, -10] : ride === 'brake' ? [-8, -5] : [12, 7];
    p.far = ride === 'scratch' ? [13, -6 + beat * 2] : turned ? [6 + reach, 8 - reach * 2] : [4, 8];
    const at = drawKnight(b, rider, colours, p, { hip: [-3, -3], foot: [ride === 'spur' ? -2 * reach : 0, 10], lean: 0 });
    if (ride === 'grip' || ride === 'race') {
      b.limb(LEATHER, at.hand, [8, -6], 1.5); b.stamp();
    }
    // Start in the gauntlet. Finish on the lower jaw, whatever the rider's build.
    const handToJaw = (hand: number, jaw: number) => hand + (jaw - hand) * reach / 4;
    if (snack) b.at(handToJaw(at.far[0] + 3, hx - 15), handToJaw(at.far[1], hy + 5), 0, () => {
      if (snack === 'carrot') {
        b.limb(LEAF, [-4, 0], [-8, -4], 2); b.limb(EMBER, [-4, 0], [5, 0], 3.4, 1); b.stamp();
      } else {
        if (snack === 'bag') { b.ball(LEATHER, -3, 4, 5); b.stamp(); }
        b.limb(dye(0xba402c), [-5, 1], [5, -1], 3); b.stamp();
        b.line(CREAM[3], -3, 0, 2, -1); b.stamp(null);
      }
    });
    wing(b, -10, 0);
  });
}

export const HATS = ['bonnet', 'topper', 'straw'] as const;
export type Hat = (typeof HATS)[number];
/** Stands on its brim. */
export const hat = (kind: Hat): Prop => paint(28, 22, 14, 18, (b) => {
  const cloth: Ramp = kind === 'straw' ? GOLD : kind === 'topper' ? STEEL : dye(0xd65a8a);
  b.ball(cloth, 0, 0, 11, 2.6); b.stamp();
  if (kind === 'topper') b.poly(cloth, (x) => (x < -2 ? 2 : 1), -6, -1, -7, -13, 7, -13, 6, -1); else b.ball(cloth, 0, -3, 7, kind === 'straw' ? 6 : 7);
  b.stamp();
  b.poly(EMBER, 1, -6, -3, 6, -3, 6, -1, -6, -1); b.stamp(null);
});
/** A turnip on a stick, without a hat. Its head is `CROWN` above the ground. */
export const CROWN = 40;
export const scarecrow = (coat: Ramp): Prop => paint(48, 58, 24, 54, (b) => {
  b.limb(WOOD, [0, 0], [0, -30], 1.6); b.stamp();
  b.limb(WOOD, [-17, -22], [17, -22], 1.4); b.stamp();
  b.poly(coat, (x) => (x < -2 ? 3 : 2), -6, -26, 6, -26, 9, -7, 5, -9, 1, -6, -4, -9, -9, -7); b.stamp();
  for (const s of [-1, 1]) { b.limb(coat, [s * 5, -23], [s * 13, -22], 3.4, 3); b.stamp(); b.limb(GOLD, [s * 15, -22], [s * 19, -19], 1.4, 0.7); b.stamp(); }
  b.ball(TURNIP, 0, -32, 7, 7); b.stamp();
  b.dot(TURNIP[0], -3, -33); b.dot(TURNIP[0], 2, -33); b.line(TURNIP[0], -3, -29, 0, -28, 3, -29); b.stamp(null);
});

export const bow = (): Prop => paint(18, 40, 6, 20, (b) => {
  b.limb(WOOD, [0, -16], [6, -6], 1.2, 1.6); b.limb(WOOD, [6, -6], [6, 6], 1.6); b.limb(WOOD, [6, 6], [0, 16], 1.6, 1.2); b.stamp();
  b.line(CREAM[3], 0, -16, 0, 16); b.stamp(null);
});
export const arrow = (): Prop => paint(26, 9, 13, 4, (b) => {
  b.line(WOOD[3], -10, 0, 9, 0); b.line(EMBER[1], -11, -1, -7, -1); b.line(EMBER[1], -11, 1, -7, 1); b.line(STEEL[3], 9, -1, 11, 0); b.line(STEEL[3], 9, 1, 11, 0); b.stamp();
});
export const turnip = (): Prop => paint(22, 24, 11, 14, (b) => {
  b.limb(LEAF, [0, -5], [-4, -11], 1.6, 0.8); b.limb(LEAF, [0, -5], [4, -11], 1.6, 0.8); b.stamp();
  b.ball(TURNIP, 0, 0, 7, 6.5); b.stamp();
});
export const lectern = (): Prop => paint(30, 38, 15, 35, (b) => {
  b.limb(WOOD, [0, 0], [0, -20], 2); b.stamp(); b.limb(WOOD, [-6, 0], [6, 0], 1.6); b.stamp();
  b.poly(WOOD, 3, -10, -18, 10, -18, 8, -26, -8, -26); b.stamp(); b.poly(CREAM, 3, -7, -20, 7, -20, 6, -25, -6, -25); b.line(FUR[1], -4, -23, 4, -23); b.stamp(null);
});

/** Little signs that pop up over people. */
const SIGNS = {
  heart: ['.oo.oo.', 'orrorro', 'orrrrro', '.orrro.', '..oro..', '...o...'],
  laugh: ['.ooooo.', 'oyyyyyo', 'oyoyoyo', 'oyyyyyo', 'oyoooyo', 'oyyyyyo', '.ooooo.'],
  shock: ['ooooo', 'orrro', 'orrro', 'orrro', 'orrro', 'ooooo', 'orrro', 'orrro', 'ooooo'],
  star: ['...o...', '..oyo..', 'oooyooo', 'oyyyyyo', '.oyyyo.', 'oyyoyyo', 'ooo.ooo'],
  sleep: ['ooooooooo', 'owwwwwwwo', 'oooooowwo', '...oowwo.', '..owwoo..', '.owwooooo', 'owwwwwwwo', 'ooooooooo'],
} as const;
export type Sign = keyof typeof SIGNS;
const INKS = { o: 0x2a1d2b, r: 0xe8505b, y: 0xf9d765, w: 0xffffff } as const;
export const sign = (id: Sign): Prop => paint(13, 11, 6, 5, (b) => { b.grid(SIGNS[id], INKS, 0, 0); b.stamp(null); });
