// src/art/knights/pose.ts — where every joint is in every frame. Numbers only; body.ts draws them.
//
// The figure faces right in three-quarter view. x runs right, y runs down, and (0, 0) is the
// ground beneath them. Hands are measured from their own shoulder, angles are degrees clockwise.
import type { Vec } from './brush';
import { CLIPS, wrapFrame, type Fidget, type State } from './clips';

export interface Foot { x: number; y: number; toe: number }
export type Held = 'weapon' | 'lance' | 'banner' | 'none';

/** A joust may pin the point of the shaft to the rival's guard in local art pixels. */
export interface ContactPose { tip?: Vec; cracked?: boolean }
export const contactKey = ({ tip, cracked }: ContactPose): string => (tip ? `-tip${tip[0]},${tip[1]}` : '') + (cracked ? '-cracked' : '');

export interface Pose extends ContactPose {
  /** Hips, moved from where they rest. */
  hip: Vec;
  /** Torso tilt: positive leans into the charge. */
  lean: number;
  /** Chest and head drop as they breathe out. */
  sink: number;
  /** Head movement on top of the torso, and its nod. */
  head: Vec;
  nod: number;
  near: Vec;
  far: Vec;
  nearFoot: Foot;
  farFoot: Foot;
  held: Held;
  /** The lance has broken off short. */
  snapped?: boolean;
  /** Direction the held thing points. 0 is right, -90 is up. */
  aim: number;
  /** It passes behind the head and body. */
  behind: boolean;
  /** Cloth drift: negative trails behind. */
  sway: number;
  blink: boolean;
  shout: boolean;
}

const plant = (x: number, toe = 0): Foot => ({ x, y: 0, toe });

/** One foot of a stride. Half the cycle it is planted and slides straight back with the ground. */
export function stride(phase: number, half: number, lift: number): Foot {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.5) return plant(half - 4 * half * p);
  const t = (p - 0.5) * 2;
  return { x: -half + 2 * half * t, y: -lift * Math.sin(Math.PI * t), toe: t < 0.6 ? 35 * (1 - t) : -14 };
}

const REST: Pose = {
  hip: [0, 0], lean: 0, sink: 0, head: [0, 0], nod: 0, near: [-5, 9], far: [4, 10],
  nearFoot: plant(-5), farFoot: plant(6), held: 'weapon', aim: 148, behind: false, sway: 0, blink: false, shout: false,
};

const BREATH = [0, 0, 0, 1, 1, 1, 1, 0];
const SHIFT = [0, 0, 0, 0.5, 1, 1, 0.5, 0];
const DRIFT = [0, -0.6, -1, -0.6, 0, 0.6, 1, 0.6];

const SLASH: readonly Partial<Pose>[] = [
  { near: [5, 5], aim: -55, lean: 2, nearFoot: plant(-6), farFoot: plant(7) },
  { hip: [-2, 0], near: [-5, -3], aim: -140, lean: -7, behind: true, far: [8, 5], nearFoot: plant(-8), farFoot: { x: 6, y: -2, toe: -12 }, sway: 0.6 },
  { hip: [-3, 1], near: [-7, -8], aim: -168, lean: -13, behind: true, far: [9, 3], nearFoot: plant(-9), farFoot: { x: 7, y: -4, toe: -18 }, sway: 1, head: [1, 0] },
  { hip: [2, 1], near: [7, -9], aim: -62, lean: 8, far: [0, 8], nearFoot: plant(-9), farFoot: plant(12), sway: -1.4, shout: true },
  { hip: [5, 2], near: [12, 1], aim: 12, lean: 16, far: [-5, 8], nearFoot: { x: -9, y: 0, toe: 22 }, farFoot: plant(13), sway: -2, shout: true },
  { hip: [5, 3], near: [8, 9], aim: 74, lean: 19, far: [-6, 7], nearFoot: { x: -8, y: 0, toe: 26 }, farFoot: plant(13), sway: -1, shout: true },
  { hip: [4, 2], near: [2, 10], aim: 128, lean: 12, far: [-2, 8], nearFoot: { x: -7, y: 0, toe: 14 }, farFoot: plant(12), sway: 0.8 },
  { hip: [1, 0], near: [4, 9], aim: 20, lean: 4, far: [2, 9], nearFoot: plant(-6), farFoot: plant(8), sway: 0.4 },
];
/** How the blade's trail opens and closes over the strike: from and to angle, and how thick. */
export const SLASH_ARC: Readonly<Record<number, readonly [from: number, to: number, weight: number]>> = {
  3: [-150, -58, 0.7], 4: [-128, 16, 1], 5: [-40, 72, 0.6],
};

const JUMP = [2, -3, -8, -10, -8, -1, 2, 0];
const WAVE = [-88, -98, -104, -110, -104, -98, -90, -88];

/** Everything about a frame except which knight it is. */
export function poseAt(state: State, frame: number, mounted: boolean): Pose {
  const f = wrapFrame(state, frame);
  switch (state) {
    case 'idle': {
      const base: Pose = { ...REST, sink: BREATH[f], hip: [SHIFT[f], 0], sway: DRIFT[f], blink: f === 5 };
      if (!mounted) return { ...base, near: [-5 - SHIFT[f], 9 - BREATH[f]], aim: REST.aim - SHIFT[f] * 3 };
      return { ...base, hip: [0, 0], held: 'lance', near: [-6, 9], aim: -94 + SHIFT[f], far: [8, 8] };
    }
    case 'walk': {
      const p = f / 8, bob = [0, 1, 0, -1][f % 4], swing = Math.cos(p * 2 * Math.PI);
      if (mounted) {
        return { ...REST, sink: [0, 1, 1, 0][f % 4], lean: 2, held: 'lance', near: [-6, 9], aim: -94 + [0, 1, 2, 1][f % 4], far: [8, 8], sway: -0.8 + DRIFT[f] * 0.6 };
      }
      const half = CLIPS.walk.travel.foot * 2;
      return {
        ...REST, hip: [0, bob], lean: 4, sway: -0.6 + DRIFT[(f * 2) % 8] * 0.8, nod: bob > 0 ? 2 : 0,
        // The blade rests on the shoulder; the free arm swings against the near leg.
        near: [4, 7 + (bob > 0 ? 1 : 0)], aim: -128, behind: true, far: [1 + 6 * swing, 9 - Math.abs(swing)],
        nearFoot: stride(p, half, 5), farFoot: stride(p + 0.5, half, 5),
      };
    }
    case 'cheer': {
      const up = f >= 1 && f <= 5, y = mounted ? 0 : JUMP[f];
      const airborne = !mounted && y < -2;
      return {
        ...REST, hip: [0, y], lean: mounted ? 0 : up ? -3 : 3, near: up ? [-9, -9] : [-7, -7], far: up ? [11, -8] : [11, -4],
        aim: WAVE[f], nod: up ? -7 : 0, sway: [0, 1, 1.4, 0.6, -0.8, -1.4, -0.6, 0][f], shout: f > 0 && f < 7,
        nearFoot: airborne ? { x: -7, y: y + 1, toe: 24 } : plant(-6), farFoot: airborne ? { x: 7, y: y - 2, toe: -10 } : plant(6),
      };
    }
    case 'slash': {
      const key = { ...REST, ...SLASH[f] };
      if (!mounted) return key;
      // From the saddle the hips stay put and the reach does the work.
      return { ...key, hip: [0, 0], lean: key.lean * 0.8, far: [8, 8] };
    }
    case 'lanceCharge': {
      const k = f < 2 ? f + 6 : f - 2, p = k / 8, ready = f < 2;
      const aim = f === 0 ? -58 : f === 1 ? -26 : mounted ? 3 : -2;
      const base: Pose = {
        ...REST, held: 'lance', aim: aim + (ready ? 0 : [0, 0, 1, 1, 0, 0, -1, -1][k]),
        near: ready ? [2, 7] : [-1, 8], far: [9, 5], shout: !ready,
        lean: [2, 9][f] ?? (mounted ? 15 : 17), sway: ready ? -0.8 : -2 + DRIFT[(k * 2) % 8] * 0.6, head: ready ? [0, 0] : [1, 1],
      };
      if (mounted) return { ...base, sink: [0, 0, 1, 1, 0, 0, 1, 0][k] };
      const half = CLIPS.lanceCharge.travel.foot * 2;
      return { ...base, hip: [0, [1, 1, -1, -2, 1, 1, -1, -2][k]], nearFoot: stride(p, half, 8), farFoot: stride(p + 0.5, half, 8) };
    }
  }
}

/** How high the shield has crept, so a waiting rider ends up peering over it. */
const CREEP = [-4, -7, -10, -11, -11, -10, -7, -5];
const POINT = [-34, -26, -20, -16, -16, -20, -28, -34], JIG = [0, -1, 0, -1, 0, 0, -1, 0];
/** Change a mounted idle to show what the rider is up to. Reduced motion holds frame 3, so each says the most there. */
export function fidget(pose: Pose, what: Fidget, frame: number): Pose {
  const f = wrapFrame('idle', frame);
  switch (what) {
    // Up in the stirrups with the lance down at eye level, picking a spot.
    case 'lance': return { ...pose, hip: [2, -6], sink: 0, lean: 7, near: [3, 3], aim: POINT[f]!, head: [2, 0], nod: 2, blink: false };
    // Down in the saddle, chin in, the shield creeping up in front of it.
    case 'seat': return { ...pose, hip: [-3, 1], sink: 4 + BREATH[f]!, lean: 20, near: [4, 5], aim: -96, far: [9, CREEP[f]!], head: [2, 4], nod: 8, sway: pose.sway * 0.4 };
    case 'horse': return { ...pose, hip: [0, JIG[f]!], lean: 4, aim: -84 + DRIFT[f]! * 5, sway: DRIFT[f]! * 1.6 };
  }
}
