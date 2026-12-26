// src/art/knights/iso/horse.ts — the horses in three-quarter view, coming toward the viewer or
// going away. Same coats, barding and gaits as ../horse.ts; only the angle is new.
import { joint, type Brush, type ToneAt, type Vec } from '../brush';
import { GAITS, COATS, FORE, HIND, HOOF, SADDLE, stanceAt, turn, type Barding, type Leg } from '../horse';
import type { State } from '../clips';
import { dim } from '../body';
import { clothOver } from '../arms';
import { drawSnort } from '../effects';
import { drawEmblem, trimmed } from '../gear';
import { GOLD, LEATHER, STEEL, type Ramp } from '../palette';
import type { Coat } from '../roster';
import { placed, project, type Heading } from './rig';

/** Half the width of the horse: to the legs, to the cloth, and at the cloth's hem. */
const LEGS = 5.5, FLANK = 8.5, HEM = 10.5;

export interface IsoHorse {
  /** Legs, barrel, cloth and saddle. */
  body(): void;
  /** Neck and head: nearer than the rider coming toward us, beyond them going away. */
  neck(hand?: Vec): void;
  /** Tail: the first thing to draw coming toward us, the last going away. */
  tail(): void;
}

/** Where the rider's hips go, and the viewer's-side leg, for this frame. */
export function isoSeat(heading: Heading, state: State, frame: number, pawing = false): { hip: Vec; thigh: Vec; knee: Vec; foot: Vec; lean: number } {
  const s = stanceAt(state, frame, pawing), on = (f: number, n: number, y: number): Vec => { const [a, b] = turn([f, y], s.pitch, s.y); return project(heading, a, n, -b); };
  return { hip: on(SADDLE[0], 0, SADDLE[1]), thigh: on(-1, 5, -36), knee: on(7, 11, -28), foot: on(4, 12, -17), lean: s.pitch * 0.35 };
}

export function isoHorse(b: Brush, heading: Heading, coat: Coat, state: State, frame: number, barding?: Barding, pawing = false, step = 0): IsoHorse {
  const s = stanceAt(state, frame, pawing, step), { hide, mane, sock } = COATS[coat], back = dim(hide), toward = heading === 'toward', w = s.sway;
  const cloth = barding?.colours.cloth, trim = barding?.colours.trim;
  /** A point on the body, pitched with it. */
  const on = (f: number, n: number, y: number): Vec => { const [a, c] = turn([f, y], s.pitch, s.y); return project(heading, a, n, -c); };
  const flat = (...pts: Vec[]): number[] => pts.flatMap((p) => [p[0], p[1]]);

  const leg = (root: Vec, home: number, foot: Leg, hind: boolean, far: boolean): void => {
    const n = far ? -LEGS : LEGS, r = far ? back : hide, top = turn(root, s.pitch, s.y), rearing = GAITS[state] === 'rear' && !hind;
    const base: Vec = rearing ? turn([home + foot.x, -2 + foot.y], s.pitch, s.y) : [home + foot.x, foot.y - 4], mid = joint(top, base, 11, 11, hind ? 1 : -1);
    const at = (p: Vec): Vec => project(heading, p[0], n, -p[1]), a = at(top), m = at(mid), z = at(base), shin = sock ? (far ? dim(COATS.white.hide) : COATS.white.hide) : r;
    b.limb(r, a, m, hind ? 5.6 : 4.9, 3.4); b.limb(shin, m, z, 3.1, 2.7); b.stamp();
    b.poly(HOOF, (x) => (x < z[0] ? 3 : 1), z[0] - 2.8, z[1] + 0.5, z[0] + 2.8, z[1] + 0.5, z[0] + 3.6, z[1] + 4, z[0] - 3.4, z[1] + 4); b.stamp();
  };

  const legs = (): void => {
    const hind = (): void => { leg([HIND[0] + 3, HIND[1]], -11, s.farHind, true, true); leg(HIND, -15, s.nearHind, true, false); };
    const fore = (): void => { leg([FORE[0] + 2, FORE[1]], 15, s.farFore, false, true); leg(FORE, 12, s.nearFore, false, false); };
    if (toward) { hind(); fore(); } else { fore(); hind(); }
  };

  const drape = (): void => {
    if (!cloth || !trim || !barding) return;
    const fold: ToneAt = (x) => ([3, 2, 3, 2, 2, 1] as const)[((Math.floor((x - w) / 3) % 6) + 6) % 6];
    const shade: ToneAt = (x) => ([2, 1, 1, 2] as const)[((Math.floor((x - w) / 3) % 4) + 4) % 4];
    // Down the viewer's side: two cloths, parted at the girth. The hem lags behind the horse.
    const side = (from: number, to: number): void => {
      const n = 4, step = (to - from) / n, hem: Vec[] = [];
      for (let i = 0; i <= n * 2; i++) hem.push(on(from + (step * i) / 2 + w * 1.4, HEM, i % 2 ? -12 : -14.5));
      const [x, y] = on((from + to) / 2, HEM, -22), [a] = on(from, HEM, -22), [z] = on(to, HEM, -22);
      b.poly(clothOver(barding.colours, x, y, Math.max(6, Math.abs(z - a) / 2), 13), fold, ...flat(on(to, FLANK - 2, -33), on(from, FLANK - 2, -33), on(from, FLANK, -24), ...hem, on(to, FLANK, -24))); b.stamp();
      const band = hem.map((p): Vec => [p[0], p[1] - 1.5]); b.line(trim[3], ...flat(...band)); b.line(trim[1], ...flat(...band.map((p): Vec => [p[0], p[1] - 1]))); b.stamp(null);
      drawEmblem(b, barding.emblem, barding.colours, x, y); b.stamp(null);
    };
    // Across the end that faces us: the chest coming, the rump going.
    const end = (): void => {
      const f = toward ? 21 : -24, reach = toward ? 1.5 : -1.5, hem: Vec[] = [];
      for (let i = 0; i <= 6; i++) hem.push(on(f + reach + w * 0.8, HEM - (HEM * 2 * i) / 6, i % 2 ? -12 : -14.5));
      const [x, y] = on(f + reach, 0, -21), [a] = on(f, FLANK, -21);
      b.poly(clothOver(barding.colours, x, y, Math.max(5, Math.abs(a - x)), 13), shade, ...flat(on(f - reach * 2, -FLANK + 3, -33), on(f - reach * 2, FLANK - 3, -33), on(f, FLANK, -26), ...hem, on(f, -FLANK, -26))); b.stamp();
      const band = hem.map((p): Vec => [p[0], p[1] - 1.5]); b.line(trim[2], ...flat(...band)); b.stamp(null);
      drawEmblem(b, barding.emblem, barding.colours, x, y); b.stamp(null);
    };
    if (toward) { side(-24, -4); side(3, 21); } else { side(3, 21); side(-24, -4); }
    end();
  };

  const body = (): void => {
    legs();
    const rump = on(-13.5, 0, -26), loin = on(-9, 0, -26), chest = on(13, 0, -26), r = cloth ?? hide;
    const parts = [(): void => b.ball(r, rump[0], rump[1], 11.4, 10.6), (): void => b.limb(hide, loin, on(10, 0, -25.5), 9.8, 9.6), (): void => b.ball(r, chest[0], chest[1], 10.4, 10.4)];
    for (const draw of toward ? parts : parts.reverse()) draw();
    b.stamp();
    drape();
    // Girth and saddle.
    b.limb(LEATHER, on(0, FLANK, -33), on(0, HEM - 1, -17), 1.6); b.stamp();
    b.limb(LEATHER, on(-8, 2, -37), on(6, 2, -36.4), 4.4, 4); b.stamp();
    b.limb(LEATHER, on(-10, 4, -39), on(-10, -4, -39), 2.4); b.stamp();
    if (barding?.saddle === 'high') { b.poly(LEATHER, (x) => (x < on(-11, 0, -44)[0] ? 3 : 2), ...flat(on(-10, 8, -37), on(-13, 8, -53), on(-13, -8, -53), on(-10, -8, -37))); b.stamp(); b.line(GOLD[3], ...flat(on(-10, 8, -38), on(-13, 8, -53), on(-13, -8, -53), on(-10, -8, -38))); b.stamp(null); }
    b.line(GOLD[2], ...flat(on(-8, 6, -35), on(5, 6, -34))); b.stamp(null);
    if (barding?.made?.saddle) trimmed(b, barding.colours, barding.made.saddle, on(-9, 6, -38), flat(on(-11, 6, -39), on(-8, 7, -35), on(6, 7, -34), on(8, 6, -38)), flat(on(-3, 8, -31), on(3, 8, -31)), flat(on(-12, 0, -38), on(-24, 0, -34)), flat(on(-17, -8, -34), on(-17, 0, -37), on(-17, 8, -34)));
  };

  const neck = (hand?: Vec): void => {
    const gallop = GAITS[state] === 'gallop';
    const bend = s.nod - s.pitch * 0.35 + (gallop ? 11 : 4);
    const N = (n: number, p: Vec): Vec => { const q = placed([18, -30], bend, [p[0] * 1.32, p[1]]); return on(q[0], n, q[1]); };
    const H = (n: number, x: number, y: number): Vec => N(n, placed([9, -17], 24, [x, y]));
    const nape = (): void => {
      b.limb(cloth ?? hide, N(0, [-1, 0]), N(0, [8, -15]), 8.8, 6.6); b.stamp();
      if (cloth && trim) { b.line(trim[2], ...flat(N(6, [3, 5]), N(6, [9, -4]), N(5, [12, -11]))); b.stamp(null); }
      for (const [x, y] of [[-7, -3], [-5, -8], [-2, -13], [2, -18]] as const) b.limb(mane, N(0, [x + 2, y]), N(1.5, [x - 2 + w * 0.8, y + 4]), 3, 1.7);
      b.stamp();
      if (barding?.made?.horse) trimmed(b, barding.colours, barding.made.horse, N(6, [5, -5]), ...([[-7, -2], [-5, -7], [-2, -12], [2, -17]] as const).map(([x, y]) => flat(N(2, [x - 1, y]), N(4, [x + 3, y - 1]))), ...(barding.made.horse === 2 ? [flat(N(6, [2, 4]), N(6, [7, -5]), N(5, [10, -11]))] : []));
    };
    const face = (): void => {
      const ear = (n: number, r: Ramp): void => { b.limb(r, H(n, -2, -4), H(n * 1.3, s.ear ? -8 : -6, s.ear ? -8 : -12), 2.4, 0.9); b.stamp(); };
      if (toward) ear(-3.6, back); else { ear(-3.6, back); ear(3.6, hide); }
      b.limb(hide, H(0, 0, 0), H(0, 12.5, 1), 7, 4.8); b.ball(hide, ...H(0, 14, 1.4), 5, 4.6); b.stamp();
      if (toward) ear(3.6, hide);
      const strap = trim ?? GOLD;
      if (toward) {
        for (const n of [2, -2]) { const [x, y] = H(n, 17, -1); b.dot(hide[0], x, y); b.dot(hide[0], x, y + 1); }
        b.stamp(null);
        if (barding && trim) {
          b.limb(STEEL, H(0, -2, -5), H(0, 10, -4), 3.6, 2.4); b.stamp();
          const [x, y] = H(0, 3, -6); b.dot(trim[3], x, y); b.dot(trim[3], x, y + 1); b.stamp(null);
        }
      }
      b.line(strap[1], ...flat(H(4, 9, -3), H(4, 9, 5))); b.line(strap[1], ...flat(H(4, 8, 2), H(5, -2, 5))); b.stamp(null);
      const eye = (n: number): void => { b.grid(['kkk', 'kwk', 'kkk'], { k: 0x20161f, w: 0xffffff }, ...H(n, 3.5, -1)); b.stamp(null); };
      eye(toward ? 6 : 5); if (toward) eye(-5.4);
    };
    const crest = (): void => {
      const root = N(0, [9, -23]), up: Vec = [root[0], root[1] - 7], trail = toward ? -1 : 1;
      if (!barding || !cloth) { b.limb(mane, N(0, [6, -23]), H(0, 3, -5), 2.8, 1.8); b.stamp(); return; }
      const mid: Vec = [root[0] + 6 * trail, up[1] - 3 - w * 0.3], end: Vec = [root[0] + 11 * trail, up[1] + 1];
      b.limb(cloth, root, up, 2, 2.8); b.limb(cloth, up, mid, 3, 2.4); b.limb(cloth, mid, end, 2.4, 1); b.stamp();
      b.ball(GOLD, root[0], root[1] + 1, 2.2); b.stamp();
    };
    const snort = (): void => {
      if (!pawing) return;
      const nose = H(0, 19, 2), on = H(0, 29, -2), long = Math.hypot(on[0] - nose[0], on[1] - nose[1]);
      b.at(nose[0], nose[1], 0, () => drawSnort(b, [(on[0] - nose[0]) / long, (on[1] - nose[1]) / long], frame));
    };
    snort();
    if (toward) { nape(); face(); crest(); } else { face(); crest(); nape(); }
    if (hand) {
      // The reins follow the bit and the shield hand, even when the rider recoils.
      const bit = H(4, 9, 5), slack = gallop ? 3 : 5;
      const mid: Vec = [(bit[0] + hand[0]) / 2, bit[1] + slack];
      b.line(LEATHER[0], ...flat(bit, mid, hand));
      b.line(LEATHER[3], bit[0], bit[1] - 1, mid[0], mid[1] - 1, hand[0], hand[1] - 1);
      b.stamp(null); b.ball(GOLD, ...bit, 1.4); b.stamp();
    }
  };

  const tail = (): void => {
    const root = on(-23, 0, -31), mid = on(-30 + w * 1.4, 0.5, -28 + s.tail), tip = on(-32 + w * 3, 1, -13 + s.tail * 2.4);
    b.limb(mane, root, mid, 3, 4); b.limb(mane, mid, tip, 4.4, 1.7); b.stamp();
    b.line(mane[3], ...flat([root[0] - 1, root[1]], [mid[0] - 1.5, mid[1]], [tip[0] - 1, tip[1] - 3])); b.line(mane[1], ...flat([mid[0] + 1.5, mid[1]], [tip[0] + 0.5, tip[1] - 2])); b.stamp(null);
    if (barding?.made?.horse) trimmed(b, barding.colours, barding.made.horse, [mid[0], mid[1] - 1], [mid[0] - 4, mid[1], mid[0] + 4, mid[1] + 1], [mid[0] - 4, mid[1] + 2, mid[0] + 4, mid[1] + 3]);
  };
  return { body, neck, tail };
}
