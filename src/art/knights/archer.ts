// src/art/knights/archer.ts — anybody at all with a longbow: standing ready, drawing, and letting go.
//
// The bow is held in the far hand and points up at `aim`, because what they shoot at is on a pole.
// Shields are left with the horses, and everyone is lent a quiver.
import type { PixelBuffer } from '../pixel';
import { dressed } from './arms';
import { drawKnight, kit, torsoAt } from './body';
import { Brush, type Vec } from './brush';
import { CREAM, WOOD, type HouseId } from './palette';
import { poseAt, type Pose } from './pose';
import type { Figure } from './roster';
import type { Size } from './sprite';

export const ARCHER_SIZE: Size = { w: 116, h: 116, x: 50, y: 106 };
/** The string all the way back. 0 is at rest. */
export const DRAWN = 3;

export interface ArcherSpec {
  house: HouseId;
  /** How far the string is back, 0 to DRAWN. */
  draw: number;
  /** Degrees above level. */
  aim: number;
  /** There is an arrow on the string. */
  nocked: boolean;
  action?: BowAction;
  /** A walking archer keeps the bow in hand on the way to a stand. */
  stride?: number;
}

/** A shot from a stand. Omit this for the marching archers in the siege. */
export type BowAction = 'plant' | 'raise' | 'draw' | 'loose' | 'follow' | 'lower' | 'rest';

export const SHAFT = 26;
export const PULL = 15;
const STRING = 5;
const along = (from: Vec, aim: number, d: number): Vec => {
  const a = aim * Math.PI / 180;
  return [from[0] + Math.cos(a) * d, from[1] - Math.sin(a) * d];
};

/** Position the hands as a pair. Plate, build and lean all change the distance between shoulders. */
export function bowPose(figure: Figure, s: ArcherSpec) {
  const { aim, action } = s, back = Math.max(0, Math.min(DRAWN, s.draw)) / DRAWN;
  const pose: Pose = {
    ...poseAt('idle', 0, false), held: 'none', lean: -3 - aim * 0.1, nod: -aim * 0.28,
    nearFoot: { x: -8, y: 0, toe: 0 }, farFoot: { x: 9, y: 0, toe: 0 },
  };
  const planted = action === 'plant', released = action === 'loose' || action === 'follow';
  const load = released ? 1 : back;
  pose.sway = released ? 2 : -load;
  if (s.stride !== undefined) {
    const { nearFoot, farFoot, hip, sway } = poseAt('walk', s.stride, false);
    Object.assign(pose, { nearFoot, farFoot, hip, sway });
  } else if (planted) {
    pose.nearFoot = { x: -5, y: 0, toe: 20 }; pose.hip = [2, 1]; pose.sink = 2;
  }
  pose.lean += 6 - load * 9;
  // Keep the resting bow clear of the eyes. Full draw and release share the original grip.
  pose.far = along([1, -4 * load], aim, 18 - 4 * load);
  const { f } = kit(figure, dressed(s.house, figure.look.pattern));
  const { farShoulder, nearShoulder } = torsoAt(f, pose);
  const grip: Vec = [farShoulder[0] + pose.far[0], farShoulder[1] + pose.far[1]];
  const nock = along(grip, aim, -STRING - PULL * back);
  // The string runs forward, but the hand keeps travelling back past the cheek.
  const hand = released ? along(grip, aim, -STRING - PULL) : nock;
  pose.near = [hand[0] - nearShoulder[0], hand[1] - nearShoulder[1]];
  if (released) {
    const follow = action === 'follow' ? 1 : (1 - back) * 0.5;
    pose.near = [pose.near[0] - 10 * follow, pose.near[1] - 3 * follow];
  }
  if (action === 'lower') pose.near = [-3, 3];
  if (action === 'rest') pose.near = [-5, 10];
  return { pose, nock, tip: along(nock, aim, SHAFT) };
}

/** One arrow for both the drawn bow and the flight. The origin is the very tip. */
function shaft(b: Brush): void {
  b.line(CREAM[4], -SHAFT, 0, -2, 0);
  b.line(0xcf322f, -SHAFT, -2, 4 - SHAFT, 0, -SHAFT, 2);
  b.line(0xffbe64, 2 - SHAFT, -1, 5 - SHAFT, 0, 2 - SHAFT, 1);
  b.line(0xe8eef6, -4, -2, 0, 0, -4, 2);
  b.line(0x92afce, -3, -1, -3, 1);
  b.stamp();
}
export const ARROW_RADIUS = SHAFT + 3;
export function arrowArt(angle: number): PixelBuffer {
  const r = ARROW_RADIUS, b = new Brush(2 * r, 2 * r, r, r);
  b.at(0, 0, angle, () => shaft(b));
  return b.out;
}

export function archerFrame(figure: Figure, s: ArcherSpec): PixelBuffer {
  const { look: { shield: _left, ...look }, mount, traits } = figure;
  const { w, h, x, y } = ARCHER_SIZE, b = new Brush(w, h, x, y), rad = (s.aim * Math.PI) / 180, back = Math.max(0, Math.min(DRAWN, s.draw)) / DRAWN;
  const bow = s.action ? bowPose(figure, s) : null;
  const { hand, far } = drawKnight(b, { look: { ...look, quiver: true }, mount, ...(traits ? { traits } : {}) }, dressed(s.house, look.pattern), bow?.pose ?? {
    ...poseAt('idle', 0, false), held: 'none', far: along([0, 0], s.aim, 13), near: along([9, -1], s.aim, 9 - 17 * back), lean: -3 - s.aim * 0.1, nod: -s.aim * 0.28, blink: false,
    nearFoot: { x: -8, y: 0, toe: 0 }, farFoot: { x: 9, y: 0, toe: 0 },
  });
  // Drawn along +x like everything held, bending further as the string comes back.
  const bend = STRING + 4 * back, tall = 21 - 2.5 * back;
  b.at(far[0], far[1], -s.aim, () => {
    b.limb(WOOD, [-bend, -tall], [-1, -tall * 0.5], 1.1, 1.5); b.limb(WOOD, [-1, -tall * 0.5], [0.5, 0], 1.5, 1.8);
    b.limb(WOOD, [0.5, 0], [-1, tall * 0.5], 1.8, 1.5); b.limb(WOOD, [-1, tall * 0.5], [-bend, tall], 1.5, 1.1);
    b.stamp();
  });
  const turn = (px: number, py: number): Vec => [far[0] + px * Math.cos(rad) + py * Math.sin(rad), far[1] - px * Math.sin(rad) + py * Math.cos(rad)];
  const top = turn(-bend, -tall), foot = turn(-bend, tall), rest = bow?.nock ?? (back > 0 ? hand : turn(-bend, 0));
  b.line(CREAM[3], top[0], top[1], rest[0], rest[1], foot[0], foot[1]); b.stamp(bow ? WOOD[0] : null);
  if (s.nocked && bow) b.at(...bow.tip, -s.aim, () => shaft(b));
  else if (s.nocked) {
    const tip = along(far, s.aim, 7);
    b.line(WOOD[4], rest[0], rest[1], tip[0], tip[1]); b.stamp();
    b.dot(0xe8eef6, tip[0], tip[1]); b.stamp(null);
  }
  return b.out;
}
