// src/art/knights/iso/rider.ts — a knight in the saddle, three-quarter view, coming or going.
//
// Coming toward us they are the figure body.ts already draws, reseated. Going away they are new:
// the back of the surcoat, the shield arm on our side and the lance on the far one.
import type { Brush, Vec } from '../brush';
import { arm, cape, carried, kit, quiver, skirt, torso, type Kit, type MountedAnchors } from '../body';
import type { State } from '../clips';
import { drawAimedLance, drawBanner, drawEmblem, drawLance, drawPennon, drawShield, drawStump, drawWeapon } from '../gear';
import { drawHead } from '../heads';
import { FUR, GOLD, LEATHER, WOOD, type Livery } from '../palette';
import type { Pose } from '../pose';
import { drawFaceBack } from '../people/back';
import { drawFace } from '../people/head';
import type { Figure } from '../roster';
import { drawHeadBack } from './heads';
import { isoHorse, isoSeat } from './horse';
import type { Heading } from './rig';

/** Lowered, it is longer than side-on: it has to cross to the other lane as well as reach along this one. */
export const ISO_LANCE = { raised: 62, lowered: 83 } as const;
/** How far the lance turns in across the barrier once it is down. */
const ACROSS = 2;

/** The back of the surcoat: cloth, a seam, the belt, and mail or fur at the shoulders. */
function backplate(b: Brush, k: Kit): void {
  const { f, c, under, coat, knight: { look } } = k, w = f.wide, t = f.torso;
  b.poly(under, (x) => (x < -w * 0.4 ? 3 : x < w * 0.5 ? 2 : 1),
    -w + 1.5, 2, -w, -t + 5, -w * 0.62, -t, w * 0.62, -t, w, -t + 5, w - 1.5, 2);
  b.stamp();
  b.poly(coat, (x, y) => (x < -w * 0.45 ? 3 : x > w * 0.3 ? 1 : y > -1 ? 1 : 2),
    -w * 0.78, 2, -w * 0.82, -t + 4, -w * 0.6, -t, w * 0.5, -t, w * 0.7, -t + 4, w * 0.66, 2);
  b.line(c.trim[2], -w * 0.7, 1, -w * 0.76, -t + 4, -w * 0.52, -t + 1); b.line(c.trim[1], w * 0.6, 1, w * 0.64, -t + 4, w * 0.46, -t + 1);
  b.stamp(null);
  drawEmblem(b, look.emblem, { cloth: c.cloth, trim: look.creamSurcoat ? GOLD : c.trim }, -1, -t * 0.52); b.stamp(null);
  b.poly(LEATHER, (x) => (x < 0 ? 3 : 2), -w + 1, -1.5, w - 1, -1.5, w - 1.4, 1.2, -w + 1.4, 1.2); b.stamp(LEATHER[0]);
  if (k.cap === FUR) { b.limb(FUR, [-w * 0.8, -t + 3], [w * 0.8, -t + 3], 4.4); b.stamp(); for (const x of [-7, -3, 1, 5]) b.line(FUR[1], x, -t + 4, x + 1, -t + 7); b.stamp(null); }
}

/** A cape seen from behind covers the back entirely. */
function capeBack(b: Brush, k: Kit, neck: Vec, hip: Vec, sway: number): void {
  const { c, f } = k, w = f.wide, s = -sway * 2.2, foot = hip[1] + 13;
  b.poly(c.cloth, (x, y) => ([3, 2, 2, 1, 2, 1] as const)[(((Math.floor((x - neck[0]) / 3 + (y - neck[1]) / 14)) % 6) + 6) % 6],
    neck[0] - w * 0.7, neck[1] + 1, neck[0] + w * 0.7, neck[1] + 1, hip[0] + w + 2 + s * 0.5, hip[1] + 2, hip[0] + w + 5 + s * 1.4, foot + 1, hip[0] + 2 + s, foot + 4, hip[0] - w - 1 + s, foot, hip[0] - w - 1 + s * 0.4, hip[1]);
  b.stamp();
  b.line(c.trim[2], hip[0] + w + 4 + s * 1.4, foot, hip[0] + 2 + s, foot + 3, hip[0] - w + s, foot - 1); b.line(c.trim[3], neck[0] - w * 0.6, neck[1] + 2, neck[0] + w * 0.6, neck[1] + 2);
  b.stamp(null);
}

function saddleLeg(b: Brush, k: Kit, thigh: Vec, knee: Vec, foot: Vec, toe: 1 | -1): void {
  const { f, hose } = k, boot = hose === LEATHER ? WOOD : hose;
  b.limb(hose, thigh, knee, f.legR * 1.15, f.legR); b.stamp();
  b.limb(boot, knee, foot, f.legR * 0.95, f.legR * 0.8); b.limb(boot, [foot[0] - toe, foot[1] + 2], [foot[0] + 3.5 * toe, foot[1] + 2.6], 2.6, 1.9); b.stamp();
  b.line(GOLD[2], foot[0] - 2, foot[1] + 5, foot[0] + 3 * toe, foot[1] + 5); b.stamp(null);
  if (k.knight.look.saddle === 'straps') { for (const d of [0.25, 0.8]) { const x = thigh[0] + (knee[0] - thigh[0]) * d, y = thigh[1] + (knee[1] - thigh[1]) * d; b.limb(LEATHER, [x - 3.5, y - 4], [x + 3.5, y + 4.5], 1.8); b.stamp(); b.ball(GOLD, x, y, 1.5); b.stamp(); } }
}

/** Lance, stump, weapon or banner, in the hand at `at`. `flip` is for a rider heading left. */
function held(b: Brush, k: Kit, pose: Pose, at: Vec, flip: boolean): void {
  const { knight: { look }, c } = k, down = pose.held === 'lance' ? Math.max(0, 1 - Math.abs(pose.aim) / 60) : 0;
  const tilt = pose.aim + ACROSS * down, aim = flip ? 180 - pose.aim + ACROSS * down : tilt, long = ISO_LANCE.raised + (ISO_LANCE.lowered - ISO_LANCE.raised) * down;
  if (pose.held === 'none') return;
  if (pose.held === 'banner') {
    const top = at[1] - 33, x = at[0] + (flip ? -2 : 2);
    b.limb(WOOD, [at[0], at[1] + 10], [x, top - 3], 1.3); b.stamp();
    drawBanner(b, c, look.emblem, x, top, pose.sway); b.ball(GOLD, x, top - 4, 2); b.stamp();
    return;
  }
  if (pose.held === 'lance' && !pose.snapped && pose.tip) return drawAimedLance(b, c, at, pose.tip, look.lance, look.made?.lance);
  b.at(at[0], at[1], aim, () => (pose.held !== 'lance' ? drawWeapon(b, look.weapon, c) : pose.snapped ? drawStump(b, c) : drawLance(b, c, long, look.lance, look.made?.lance)));
  if (pose.held === 'lance' && !pose.snapped && pose.aim < -70) {
    const r = (aim * Math.PI) / 180, d = long - 5;
    drawPennon(b, c, at[0] + Math.cos(r) * d, at[1] + Math.sin(r) * d + 1, pose.sway);
  }
}

/** Draw horse and rider together: they overlap in a different order each way. Report the same anchors used by the drawing. */
export function drawIsoRider(b: Brush, heading: Heading, knight: Figure, c: Livery, state: State, frame: number, pose: Pose, pawing = false, step = 0): MountedAnchors {
  const k = kit(knight, c), { f } = k, { look } = knight, seat = isoSeat(heading, state, frame, pawing);
  const horse = isoHorse(b, heading, knight.mount.coat, state, frame, { colours: c, emblem: look.emblem, ...(look.saddle ? { saddle: look.saddle } : {}), ...(look.made ? { made: look.made } : {}) }, pawing, step);
  // One set of numbers, facing right; going away they are read in a mirror.
  const m = heading === 'toward' ? 1 : -1, hip: Vec = [seat.hip[0] + pose.hip[0] * m, seat.hip[1] + pose.hip[1]];
  const lean = (pose.lean + seat.lean) * m, a = (lean * Math.PI) / 180, up = f.torso - pose.sink;
  const chest = (x: number, y: number): Vec => [hip[0] + x * Math.cos(a) - y * Math.sin(a), hip[1] + x * Math.sin(a) + y * Math.cos(a)];
  const neck = chest(0, -up), head = chest((2 + pose.head[0]) * m, -up - 9.5 + pose.head[1]);
  const nod = (pose.nod + Math.round((pose.lean + seat.lean) / 5) * 2) * m;

  if (heading === 'toward') {
    const right = chest(-f.wide * 0.74, -up + 4), left = chest(f.wide * 0.8, -up + 4);
    const lanceHand: Vec = [right[0] + pose.near[0], right[1] + pose.near[1]], shieldHand: Vec = [left[0] + pose.far[0], left[1] + pose.far[1]];
    horse.tail();
    horse.body();
    if (look.cape) cape(b, k, neck, hip, pose.sway, 11);
    if (look.quiver) quiver(b, neck);
    if (pose.behind) held(b, k, pose, lanceHand, false);
    arm(b, k, left, shieldHand, true);
    skirt(b, k, hip, pose.sway, 5);
    saddleLeg(b, k, seat.thigh, seat.knee, seat.foot, 1);
    b.at(hip[0], hip[1], lean, () => b.at(0, pose.sink, 0, () => torso(b, k)));
    horse.neck(shieldHand);
    // Held up beside the horse's crest: any lower and its neck hides what the rival is aiming at.
    const guard: Vec = look.shield ? [shieldHand[0] + 1, shieldHand[1] - 12] : chest(0, -up + 6);
    if (look.shield) { const s = look.shield; b.at(guard[0], guard[1], lean * 0.5, () => drawShield(b, s, c, look.emblem, look.made?.shield, pose.cracked)); }
    const mood = look.reaction ? { ...pose, reaction: look.reaction } : pose;
    b.at(Math.round(head[0]), Math.round(head[1]), nod, () => (look.face ? drawFace(b, look.face, look.metal, c, mood) : drawHead(b, look.head, c, mood)));
    if (!pose.behind) held(b, k, pose, lanceHand, false);
    arm(b, k, right, lanceHand, false);
    carried(b, knight, [right[0] - f.pauldron, right[1]], [hip[0] - f.wide * 0.8, hip[1] + 4]);
    return { head, hand: lanceHand, guard };
  }
  const left = chest(-f.wide * 0.78, -up + 4), right = chest(f.wide * 0.76, -up + 4);
  const lanceHand: Vec = [right[0] - pose.near[0], right[1] + pose.near[1]], shieldHand: Vec = [left[0] - pose.far[0], left[1] + pose.far[1] + 1];
  horse.neck(shieldHand);
  horse.body();
  held(b, k, pose, lanceHand, true);
  arm(b, k, right, lanceHand, true, -1);
  skirt(b, k, hip, -pose.sway, 5);
  saddleLeg(b, k, seat.thigh, seat.knee, seat.foot, -1);
  b.at(hip[0], hip[1], lean, () => b.at(0, pose.sink, 0, () => backplate(b, k)));
  if (look.cape) capeBack(b, k, neck, hip, pose.sway);
  if (look.quiver) quiver(b, [neck[0] + 11, neck[1] + 1]);
  b.at(Math.round(head[0]), Math.round(head[1]), nod, () => (look.face ? drawFaceBack(b, look.face, look.metal, c, pose) : drawHeadBack(b, look.head, c, pose)));
  arm(b, k, left, shieldHand, false, -1);
  const guard: Vec = look.shield ? [shieldHand[0] - 1, shieldHand[1]] : chest(0, -up + 6);
  if (look.shield) { const s = look.shield; b.at(guard[0], guard[1], lean * 0.5, () => drawShield(b, s, c, look.emblem, look.made?.shield, pose.cracked)); }
  carried(b, knight, [left[0] - f.pauldron, left[1]], [hip[0] + f.wide * 0.5, hip[1]]);
  horse.tail();
  return { head, hand: lanceHand, guard };
}
