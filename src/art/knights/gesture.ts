// Salutes for the introductions and the result. No match, call, tell or dice reach this file.
import { dressed } from './arms';
import { drawKnight } from './body';
import { Brush, type Vec } from './brush';
import { drawHorse, seatAt } from './horse';
import type { HouseId } from './palette';
import { poseAt, type Pose } from './pose';
import { isKnightId, type Figure, type KnightId } from './roster';
import { withReaction } from './reaction';
import { SIZES, type Mode } from './sprite';

export const GESTURES = ['prepare', 'victory', 'defeat'] as const;
export type Gesture = typeof GESTURES[number];
export const isGesture = (value: string): value is Gesture => GESTURES.some((gesture) => gesture === value);
/** Window inside SIZES for the pennants and gallery. Leave room for plumes and nervous shakes. */
export const GESTURE_CROP = {
  foot: { x: 17, y: 21, w: 75, h: 79 },
  mounted: { x: 28, y: 30, w: 112, h: 105 },
};
export const PEAK = 4;
const TIMES = [0, 110, 210, 310, 430, 720, 840, 970] as const;
export const gestureAt = (ms: number, still: boolean): number => still ? PEAK : TIMES.reduce<number>((n, start, i) => ms >= start ? i : n, 0);

/** The coach's view uses the rider's id, including after winning a hat. */
export function manner(id: string, who: Figure): KnightId {
  if (isKnightId(id)) return id;
  const { face, build, quiver, robe, fur } = who.look;
  // Only visible characteristics. A recoloured house or a different opponent changes nothing.
  if (face?.temper === 'furious') return 'bram';
  if (face?.temper === 'bruised' || face?.temper === 'nervous') return 'hesper';
  if (face?.temper === 'smug') return 'aldous';
  if (face?.expression === 'fierce' || fur) return 'bram';
  if (quiver) return 'cael';
  if (robe) return 'osric';
  if (face?.headgear === 'cap' || build === 'compact') return 'pip';
  if (face?.headgear === 'winglet' || face?.expression === 'bright') return 'iri';
  if (face?.headgear === 'bascinet' || face?.headgear === 'greathelm') return 'torra';
  return face?.expression === 'stern' ? 'aldous' : 'hesper';
}

interface Stance { near: Vec; far: Vec; lean: number; nod: number }
const stance = (near: Vec, far: Vec, lean: number, nod: number): Stance => ({ near, far, lean, nod });
const rest = stance([-5, 9], [5, 9], 0, 0);
function signature(name: KnightId, moment: Gesture, who: Figure): Stance {
  const hat = who.look.face?.headgear;
  const ready = moment === 'prepare', won = moment === 'victory';
  switch (name) {
    // Tap the hinge, then punch straight up.
    case 'torra': return ready ? stance([-1, -12], [5, 7], 3, 6)
      : won ? stance([-12, -14], [8, 3], -8, -13) : stance([1, -9], [2, 12], 9, 21);
    // Roll the fur mantle, roar, or throw both hands out in disbelief.
    case 'bram': return ready ? stance([-10, -4], [10, -4], -9, 15)
      : won ? stance([-13, -10], [13, -10], -12, -20) : stance([-14, 0], [14, 0], -6, -12);
    // Reach back for a fletching. Trace an imaginary shot with the other hand.
    case 'cael': return ready ? stance([-8, -9], [6, 5], 9, -13)
      : won ? stance([-3, -7], [16, -4], 12, -9) : stance([-8, 5], [13, 4], -12, 17);
    // Get both hands under that brim. Without a hat, smooth the hair.
    case 'pip': return ready ? stance([-4, hat === 'none' ? -13 : -16], [6, -14], 1, 10)
      : won ? stance([-13, -7], [11, 5], -17, 9) : stance([-5, -8], [2, 10], 13, 14);
    // Fasten the cape, then echo the wings of the helm.
    case 'iri': return ready ? stance([10, -2], [9, 5], -6, 10)
      : won ? stance([-15, -4], [15, -4], 0, -13) : stance([11, 2], [-7, 4], 6, 18);
    // Glove over the sun. A formal bow even to a beaten opponent.
    case 'hesper': return ready ? stance([9, 3], [2, 10], 0, 18)
      : won ? stance([9, 2], [7, 9], 24, 12) : stance([1, 11], [1, 11], 13, 22);
    // Fold the sleeves in, then give a blessing.
    case 'osric': return ready ? stance([9, 6], [-6, 6], 5, 15)
      : won ? stance([5, -7], [14, -9], -5, -14) : stance([8, 7], [-5, 6], -8, -20);
    // Settle the belt. Salute at the temple below the crown.
    case 'aldous': return ready ? stance([6, 10], [-3, 10], -4, 12)
      : won ? stance([-4, -14], [5, 7], -3, -6) : stance([-6, 9], [6, 9], 0, 16);
  }
}

export function gesturePose(id: string, who: Figure, moment: Gesture, frame: number, mounted: boolean): Pose {
  const name = manner(id, who), target = signature(name, moment, who);
  const p = poseAt('idle', 0, mounted);
  const t = [0, -0.12, 0.38, 0.79, 1, 0.83, 0.61, 0.48][frame]!;
  const hand = (a: Vec, b: Vec): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  p.held = 'none';
  p.near = hand(rest.near, target.near); p.far = hand(rest.far, target.far);
  p.lean = target.lean * t; p.nod = target.nod * t; p.sway = -p.lean / 8;
  // Small differences in the wind-up matter as much as the final silhouette.
  if (name === 'bram' && moment === 'prepare') {
    p.lean += [0, 5, 12, 6, 0, -3, -1, 0][frame]!;
    p.sink = [0, 2, 0, -2, -2, 0, 1, 0][frame]!;
  }
  if (name === 'pip') {
    if (moment === 'prepare') p.head = [0, 3 * t];
    if (moment === 'victory' && !mounted) {
      const lift = [0, -2, 0, 3, 5, 2, 0, 0][frame]!;
      p.hip = [0, -lift];
      if (lift > 0) {
        p.nearFoot = { x: -6, y: -lift, toe: 20 };
        p.farFoot = { x: 7, y: 1 - lift, toe: -10 };
      }
    }
  }
  if (name === 'aldous' && moment === 'victory' && frame < 3) p.nod += [0, 11, 7][frame]!;
  // Reduced motion holds PEAK. Let the eyes tell the result there.
  p.blink = frame === 1;
  p.shout = moment === 'victory' && (name === 'bram' || name === 'pip') && t > 0.75;
  return p;
}

export function gestureFrame(id: string, who: Figure, house: HouseId, mode: Mode, moment: Gesture, frame: number) {
  const actor = withReaction(who, moment === 'prepare' ? undefined : moment);
  return unarmedFrame(actor, house, mode, gesturePose(id, who, moment, frame, mode === 'mounted'));
}

/** Both hands are free for a salute or a practice stance. */
export function unarmedFrame(who: Figure, house: HouseId, mode: Mode, pose: Pose) {
  const { w, h, x, y } = SIZES[mode], b = new Brush(w, h, x, y), mounted = mode === 'mounted';
  // These are portraits, with lance and shield put down. No part of a tell plays here.
  const { shield: _shield, ...look } = who.look, colours = dressed(house, look.pattern);
  drawKnight(b, { ...who, look }, colours, { ...pose, held: 'none' }, mounted ? seatAt('idle', 0) : undefined, mounted ? () =>
    drawHorse(b, who.mount.coat, 'idle', 0, { colours, emblem: look.emblem, ...(look.saddle ? { saddle: look.saddle } : {}), ...(look.made ? { made: look.made } : {}) }) : undefined);
  return b.out;
}
