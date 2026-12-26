// src/art/knights/body.ts — draws one knight in one pose, on foot or in the saddle.
import { joint, type Brush, type Vec } from './brush';
import { drawAimedLance, drawBanner, drawEmblem, drawLance, drawPennon, drawShield, drawStump, drawWeapon, LANCE, trimmed } from './gear';
import { drawHead } from './heads';
import { CREAM, FUR, GOLD, IRON, LEATHER, SILVER, STEEL, WOOD, type Livery, type Ramp } from './palette';
import type { Foot, Pose } from './pose';
import { drawFace } from './people/head';
import { telltalesOf } from './people/telltales';
import { drawTelltale } from './people/telltalesSmall';
import type { Build, Figure } from './roster';

export interface Frame {
  /** Half the chest's width. */
  wide: number;
  torso: number;
  hip: number;
  leg: number;
  legR: number;
  arm: number;
  armR: number;
  pauldron: number;
}
export const FRAMES: Readonly<Record<Build, Frame>> = {
  heavy: { wide: 12, torso: 16, hip: -15, leg: 8, legR: 4.5, arm: 7.6, armR: 3.8, pauldron: 6.4 },
  balanced: { wide: 10, torso: 15, hip: -15, leg: 8, legR: 3.7, arm: 7.2, armR: 3.2, pauldron: 5.2 },
  nimble: { wide: 8.6, torso: 15, hip: -16, leg: 8.6, legR: 3.2, arm: 7.2, armR: 2.8, pauldron: 4.2 },
  compact: { wide: 8.2, torso: 12, hip: -12, leg: 6.6, legR: 3.2, arm: 6.2, armR: 2.8, pauldron: 3.4 },
};

const METALS = { steel: STEEL, iron: IRON, silver: SILVER } as const;
/** The same ramp a step darker, for the side away from the light. */
export const dim = (r: Ramp): Ramp => [r[0], r[0], r[1], r[2], r[3]];

/** Where a rider sits, and how their near leg hangs. Points are on the ground frame. */
export interface Seat { hip: Vec; foot: Vec; lean: number }

/** What the figure is wearing, resolved from who they are and whose colours they carry. */
export interface Kit { knight: Figure; c: Livery; f: Frame; metal: Ramp; coat: Ramp; sleeve: Ramp; hose: Ramp; /** Under the surcoat, showing at the sides. */ under: Ramp; /** On the shoulders. */ cap: Ramp }

export function kit(knight: Figure, c: Livery): Kit {
  const { look } = knight, light = look.head === 'cap' || look.head === 'hood', f = FRAMES[look.build];
  // Dressed for the lists, it goes by what they were given: a quilted coat, mail, or plate that makes anybody look bigger.
  if (look.armour) {
    const metal = look.armour === 'plate' ? SILVER : look.armour === 'mail' ? IRON : METALS[look.metal], coat = look.creamSurcoat ? CREAM : c.cloth;
    if (look.armour === 'light') return { knight, c, f, metal, coat, sleeve: CREAM, hose: LEATHER, under: CREAM, cap: look.fur ? FUR : c.cloth };
    if (look.armour === 'mail') return { knight, c, f, metal, coat, sleeve: metal, hose: metal, under: metal, cap: look.fur ? FUR : metal };
    return { knight, c, f: { ...f, wide: f.wide + 1.4, armR: f.armR + 0.7, legR: f.legR + 0.6, pauldron: f.pauldron + 2 }, metal, coat, sleeve: metal, hose: metal, under: metal, cap: metal };
  }
  const metal = METALS[look.metal];
  return {
    knight, c, f, metal, under: look.robe ? c.cloth : light ? LEATHER : metal, cap: look.fur ? FUR : look.robe || light ? c.cloth : metal,
    coat: look.creamSurcoat ? CREAM : c.cloth,
    sleeve: look.robe ? c.cloth : look.head === 'cap' ? CREAM : look.head === 'hood' ? LEATHER : metal,
    hose: light ? LEATHER : metal,
  };
}

function leg(b: Brush, k: Kit, hip: Vec, foot: Foot, far: boolean): void {
  const { f } = k, r = far ? dim(k.hose) : k.hose, boot = k.hose === LEATHER ? (far ? dim(WOOD) : WOOD) : r;
  // A turned toe would dip under the ground, so the heel comes up with it.
  const ankle: Vec = [foot.x - 0.5, foot.y - 4 - Math.abs(foot.toe) * 0.07];
  const knee = joint(hip, ankle, f.leg, f.leg, -1);
  b.limb(r, hip, knee, f.legR, f.legR * 0.9);
  b.limb(boot, knee, ankle, f.legR * 0.88, f.legR * 0.76);
  b.at(ankle[0], ankle[1], foot.toe, () => b.limb(boot, [-1, 1.6], [4.5, 2], 2.5, 1.8));
  b.stamp();
  if (k.hose !== LEATHER) { b.ball(r, knee[0], knee[1], f.legR * 0.72, f.legR * 0.72, 0, 0.25); b.stamp(r[0]); }
}

export function arm(b: Brush, k: Kit, shoulder: Vec, hand: Vec, far: boolean, bend: 1 | -1 = far ? -1 : 1): void {
  const { f, cap, knight: { look } } = k;
  const r = far ? dim(k.sleeve) : k.sleeve, glove = far ? dim(k.sleeve === k.metal ? k.metal : LEATHER) : k.sleeve === k.metal ? k.metal : LEATHER;
  const elbow = joint(shoulder, hand, f.arm, f.arm, bend);
  b.limb(r, shoulder, elbow, f.armR, f.armR * 0.95);
  b.limb(r, elbow, hand, f.armR * 0.95, look.robe ? f.armR * 1.35 : f.armR * 0.9);
  b.stamp();
  b.ball(glove, hand[0], hand[1], f.armR * 0.98); b.stamp();
  // Pauldron, or a fur mantle for the Berserker.
  b.ball(far ? dim(cap) : cap, shoulder[0], shoulder[1] + 0.5, f.pauldron, f.pauldron * 0.92);
  b.stamp();
  if (!far && cap === k.metal) {
    b.line(k.c.trim[2], shoulder[0] - f.pauldron + 1.5, shoulder[1] + 3, shoulder[0], shoulder[1] + 4, shoulder[0] + f.pauldron - 1.5, shoulder[1] + 3);
    b.stamp(null);
  }
  if (look.made?.armour && !far) {
    const [x, y] = shoulder, p = f.pauldron, cuff: Vec = [elbow[0] + (hand[0] - elbow[0]) * 0.6, elbow[1] + (hand[1] - elbow[1]) * 0.6];
    trimmed(b, k.c, look.made.armour, [x - 2, y - 2], [x - p + 0.5, y + 1, x - p * 0.6, y - p * 0.6, x, y - p + 1, x + p * 0.6, y - p * 0.6, x + p - 0.5, y + 1], [cuff[0] - 2, cuff[1] - 2, cuff[0] + 2, cuff[1] + 2]);
  }
  if (cap === FUR) {
    for (const [x, y] of [[-3, 3], [0, 4], [3, 3]]) b.line(FUR[far ? 0 : 1], shoulder[0] + x, shoulder[1] + y - 1, shoulder[0] + x, shoulder[1] + y + 1);
    b.stamp(null);
  }
}

export function torso(b: Brush, k: Kit): void {
  const { f, c, under, coat, knight: { look } } = k, w = f.wide, t = f.torso;
  // Plate or tunic underneath, showing at the flanks.
  b.poly(under, (x) => (x < -w * 0.5 ? 3 : x < w * 0.5 ? 2 : 1),
    -w + 1.5, 2, -w, -t + 5, -w * 0.62, -t, w * 0.62, -t, w, -t + 5, w - 1.5, 2);
  b.stamp();
  // Surcoat down the front, bordered in the house's second colour.
  b.poly(coat, (x, y) => (x < -w * 0.35 ? 3 : x > w * 0.55 ? 1 : y > 0 ? 1 : 2),
    -w * 0.66, 2, -w * 0.7, -t + 4, -w * 0.45, -t, w * 0.62, -t, w * 0.8, -t + 4, w * 0.74, 2);
  b.line(c.trim[2], -w * 0.62, 1, -w * 0.66, -t + 4, -w * 0.42, -t + 1);
  b.line(c.trim[1], w * 0.68, 1, w * 0.74, -t + 4, w * 0.58, -t + 1);
  b.stamp(null);
  drawEmblem(b, look.emblem, { cloth: c.cloth, trim: look.creamSurcoat ? GOLD : c.trim }, 1.5, -t * 0.55);
  b.stamp(null);
  // Belt.
  b.poly(LEATHER, (x) => (x < 0 ? 3 : 2), -w + 1, -1.5, w - 1, -1.5, w - 1.4, 1.2, -w + 1.4, 1.2); b.stamp(LEATHER[0]);
  b.poly(GOLD, 3, 0, -1.8, 4, -1.8, 4, 1.4, 0, 1.4); b.stamp(null);
}

/** The surcoat's skirt. It hangs from the hips, so it stays upright when the chest leans. */
export function skirt(b: Brush, k: Kit, hip: Vec, sway: number, long: number): void {
  const { f, c, coat, under, knight: { look } } = k, w = f.wide * 0.86, [x, y] = hip, s = sway;
  if (!look.robe) {
    // Mail showing either side.
    b.poly(under, (px, py) => ((Math.floor(px) + Math.floor(py)) % 2 ? 1 : 2),
      x - w, y - 1, x + w, y - 1, x + w + 1 + s * 0.4, y + 5.5, x - w - 1 + s * 0.4, y + 5.5);
    b.stamp();
  }
  const half = look.robe ? w + 1 : w * 0.62, hem = look.robe ? long + 2.5 : long;
  b.poly(coat, (px) => (px < x - half * 0.3 ? 3 : px > x + half * 0.6 ? 1 : 2),
    x - half, y - 1, x + half + 1, y - 1, x + half + 2 + s * 0.6, y + hem * 0.55, x + half + 1.5 + s * 1.6, y + hem,
    x + s * 1.6, y + hem + 1, x - half - 1 + s * 1.6, y + hem, x - half - 0.5 + s * 0.6, y + hem * 0.55);
  b.stamp();
  b.line(c.trim[3], x - half - 0.5 + s * 1.6, y + hem - 1, x + s * 1.6, y + hem, x + half + 1 + s * 1.6, y + hem - 1);
  b.line(coat[1], x + 1, y + 2, x + 1 + s * 0.8, y + hem - 2);
  b.stamp(null);
}

export function cape(b: Brush, k: Kit, neck: Vec, hip: Vec, sway: number, drop: number): void {
  const { c, f } = k, s = sway * 2.6, w = f.wide;
  b.poly(c.cloth, (x, y) => ((Math.floor((x - neck[0]) / 3 + (y - neck[1]) / 12) & 1) ? 1 : 2),
    neck[0] - w * 0.2, neck[1], neck[0] - w - 1, neck[1] + 4, hip[0] - w - 4 + s * 0.6, hip[1] + drop * 0.3,
    hip[0] - w - 5 + s * 1.5, hip[1] + drop, hip[0] - w * 0.2 + s, hip[1] + drop + 1, hip[0] + w * 0.4, hip[1]);
  b.stamp();
  b.line(c.trim[2], hip[0] - w - 4 + s * 1.5, hip[1] + drop - 1, hip[0] - w * 0.2 + s, hip[1] + drop);
  b.stamp(null);
}

export function quiver(b: Brush, neck: Vec): void {
  b.at(neck[0] - 9, neck[1] + 6, 24, () => {
    for (const x of [-2, 0.5, 3]) { b.line(WOOD[3], x, -6, x, -10); b.poly(CREAM, 3, x - 1.5, -13, x + 1.5, -13, x + 1.5, -9, x - 1.5, -9); }
    b.stamp();
    b.poly(LEATHER, (x) => (x < 0 ? 3 : 1), -4, -7, 4.5, -7, 3.6, 9, -3, 9); b.stamp();
    b.line(GOLD[2], -3, -5, 4, -5); b.stamp(null);
  });
}

/** What their traits have them carry: the first on the shoulder, the second at the belt. Last of all, so nothing they wear covers it. */
export function carried(b: Brush, who: Figure, shoulder: Vec, belt: Vec): void {
  const [first, second] = telltalesOf(who);
  if (second) drawTelltale(b, second, belt);
  if (first) drawTelltale(b, first, shoulder);
}

/** Points other drawings need: the shoulder a blade swings round, and where each hand and the head ended up. */
export interface MountedAnchors { hand: Vec; guard: Vec; head: Vec }
export interface Anchors extends MountedAnchors { shoulder: Vec; far: Vec }

/** Shoulder positions in ground coordinates, for lining up both hands on a weapon. */
export function torsoAt(f: Frame, pose: Pose, seat?: Seat) {
  const hip: Vec = seat ? [seat.hip[0] + pose.hip[0], seat.hip[1] + pose.hip[1]] : [pose.hip[0], f.hip + pose.hip[1]];
  const lean = pose.lean + (seat?.lean ?? 0), a = (lean * Math.PI) / 180;
  const up = f.torso - pose.sink;
  /** From the leaning chest's frame to the ground's. */
  const chest = (x: number, y: number): Vec => [hip[0] + x * Math.cos(a) - y * Math.sin(a), hip[1] + x * Math.sin(a) + y * Math.cos(a)];
  const neck = chest(0, -up);
  const nearShoulder = chest(-f.wide * 0.74, -up + 4), farShoulder = chest(f.wide * 0.8, -up + 4);
  return { hip, lean, up, chest, neck, nearShoulder, farShoulder };
}

/**
 * Draw the knight. With a `seat` they ride: `steed` is called once the parts behind the horse are
 * down, so its neck covers the shield arm and its back carries the cape and near leg.
 */
export function drawKnight(b: Brush, knight: Figure, c: Livery, pose: Pose, seat?: Seat, steed?: () => void): Anchors {
  const k = kit(knight, c), { f } = k, { look } = knight;
  const { hip, lean, up, chest, neck, nearShoulder, farShoulder } = torsoAt(f, pose, seat);
  const near: Vec = [nearShoulder[0] + pose.near[0], nearShoulder[1] + pose.near[1]];
  const far: Vec = [farShoulder[0] + pose.far[0], farShoulder[1] + pose.far[1]];
  const drop = seat ? 13 : -hip[1] - 5;

  const held = (): void => {
    if (pose.held === 'none') return;
    if (pose.held === 'banner') {
      const top = near[1] - 33, x = near[0] + 2;
      b.limb(WOOD, [near[0] - 1, near[1] + 10], [x, top - 3], 1.3); b.stamp();
      drawBanner(b, c, look.emblem, x, top, pose.sway);
      b.ball(GOLD, x, top - 4, 2); b.stamp();
      return;
    }
    const lance = pose.held === 'lance', length = seat ? LANCE.mounted : LANCE.foot;
    if (lance && !pose.snapped && pose.tip) return drawAimedLance(b, c, near, pose.tip, look.lance, look.made?.lance);
    b.at(near[0], near[1], pose.aim, () => (!lance ? drawWeapon(b, look.weapon, c) : pose.snapped ? drawStump(b, c) : drawLance(b, c, length, look.lance, look.made?.lance)));
    if (lance && !pose.snapped && pose.aim < -70) {
      const r = (pose.aim * Math.PI) / 180, d = length - 5;
      drawPennon(b, c, near[0] + Math.cos(r) * d, near[1] + Math.sin(r) * d + 1, pose.sway);
    }
  };

  if (!seat) {
    if (look.cape) cape(b, k, neck, hip, pose.sway, drop);
    if (look.quiver) quiver(b, neck);
    leg(b, k, [hip[0] + f.wide * 0.38, hip[1]], pose.farFoot, true);
  }
  if (pose.behind) held();
  arm(b, k, farShoulder, far, true);
  const guard: Vec = look.shield ? [far[0] + 2, far[1]] : chest(0, -up + 6);
  if (look.shield) { const s = look.shield; b.at(guard[0], guard[1], lean * 0.5, () => drawShield(b, s, c, look.emblem, look.made?.shield, pose.cracked)); }
  steed?.();
  if (seat) {
    if (look.cape) cape(b, k, neck, hip, pose.sway, drop);
    if (look.quiver) quiver(b, neck);
  } else {
    leg(b, k, [hip[0] - f.wide * 0.38, hip[1]], pose.nearFoot, false);
  }
  skirt(b, k, hip, pose.sway, seat ? 5 : f.leg - 1);
  if (seat) {
    const knee: Vec = [hip[0] + 7, hip[1] + 5], ankle: Vec = [seat.foot[0], seat.foot[1]];
    b.limb(k.hose, [hip[0] + 0.5, hip[1] + 1], knee, f.legR * 1.05, f.legR); b.limb(k.hose === LEATHER ? WOOD : k.hose, knee, ankle, f.legR * 0.9, f.legR * 0.78);
    b.limb(k.hose === LEATHER ? WOOD : k.hose, [ankle[0] - 1, ankle[1] + 2], [ankle[0] + 4.5, ankle[1] + 1.4], 2.5, 1.8);
    b.stamp();
    b.line(GOLD[2], ankle[0] - 1, ankle[1] + 5, ankle[0] + 4, ankle[1] + 4); b.stamp(null);
    if (look.saddle === 'straps') { b.limb(LEATHER, [hip[0] - 5, hip[1] - 1], [hip[0] + 9, hip[1] + 7], 1.9); b.stamp(); b.limb(LEATHER, [hip[0] + 9, hip[1] - 3], [hip[0] - 1, hip[1] + 8], 1.9); b.stamp(); b.ball(GOLD, hip[0] + 4, hip[1] + 3, 2); b.stamp(); }
  }
  b.at(hip[0], hip[1], lean, () => b.at(0, pose.sink, 0, () => torso(b, k)));
  const head = chest(2 + pose.head[0], -up - 9.5 + pose.head[1]);
  const mood = look.reaction ? { ...pose, reaction: look.reaction } : pose;
  b.at(Math.round(head[0]), Math.round(head[1]), pose.nod + Math.round(lean / 5) * 2, () => (look.face ? drawFace(b, look.face, look.metal, c, mood) : drawHead(b, look.head, c, mood)));
  if (!pose.behind) held();
  arm(b, k, nearShoulder, near, false);
  carried(b, knight, [nearShoulder[0] - f.pauldron, nearShoulder[1]], [hip[0] - f.wide * 0.8, hip[1] + 4]);
  return { shoulder: nearShoulder, hand: near, far, head, guard };
}
