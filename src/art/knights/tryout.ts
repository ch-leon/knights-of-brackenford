// A recruit demonstrates their stance without being issued a weapon or a shield.
import type { Order } from '../../knights/people/tuning';
import { PixelBuffer } from '../pixel';
import type { Vec } from './brush';
import { gesturePose, PEAK, unarmedFrame } from './gesture';
import { livery, type HouseId } from './palette';
import type { Pose } from './pose';
import type { Figure } from './roster';
import { SIZES, type Mode } from './sprite';

type Candidate = Figure & { id: string; order: Order };
type Guard = Pick<Pose, 'near' | 'far' | 'lean' | 'nod'>;
const GUARD: Record<Order, Guard> = {
  Archer:    { near: [-9, -6], far: [14, -2], lean: 6, nod: -6 },   // Pull back the string.
  Berserker: { near: [-9, -4], far: [8, -6], lean: 12, nod: 8 },    // Hunch, fists out.
  Cleric:    { near: [12, 2], far: [-4, 2], lean: 7, nod: 16 },     // Hands together.
  Commander: { near: [6, 10], far: [14, -6], lean: -5, nod: -6 },   // Send them forward.
  Crusader:  { near: [4, -5], far: [9, 2], lean: 10, nod: 9 },      // Guard the chin.
  Paladin:   { near: [10, 0], far: [6, 9], lean: -6, nod: 12 },     // Fist to collar.
  Squire:    { near: [-9, 3], far: [11, 4], lean: 17, nod: -8 },    // Ready to spring.
  Templar:   { near: [11, 4], far: [-6, 1], lean: 2, nod: 19 },     // Cross the wrists.
};

const STARTS = [0, 190, 300, 390, 480, 560, 790, 930, 1050, 1160, 1250, 1340, 1420, 1510, 1620];
export const LAST = STARTS.length - 1;
export const tryoutAt = (ms: number): number => STARTS.reduce((frame, at, i) => ms >= at ? i : frame, 0);

/** Lean into the guard, dip, then recover into their personal flourish. Keep both boots planted at rest. */
export function tryoutPose(who: Candidate, mode: Mode, frame: number): Pose {
  const mounted = mode === 'mounted';
  const pose = gesturePose(who.id, who, 'prepare', 0, mounted);
  const guard = GUARD[who.order], flourish = gesturePose(who.id, who, 'victory', PEAK, mounted);
  const g = [0, 0, -0.1, 0.3, 0.8, 1, 1, 0.92, 0.66, 0.35, 0.12, 0, 0, 0, 0][frame]!;
  const f = [0, 0, 0, 0, 0, 0, 0, 0, -0.06, 0.13, 0.5, 0.88, 1.09, 1.03, 1][frame]!;
  const hand = (a: Vec, b: Vec, c: Vec): Vec => [
    a[0] + (b[0] - a[0]) * g + (c[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * g + (c[1] - a[1]) * f,
  ];
  pose.near = hand(pose.near, guard.near, flourish.near);
  pose.far = hand(pose.far, guard.far, flourish.far);
  pose.lean = guard.lean * g + flourish.lean * f;
  pose.nod = guard.nod * g + flourish.nod * f;
  pose.sink = [0, 1, -1, 0, 1, 2, 2, 2, 3, 2, 0, -1, -2, -1, 0][frame]!;
  pose.sway = -pose.lean / 8;
  pose.blink = frame === 2 || frame === 8;
  pose.shout = flourish.shout && f > 0.8 && frame < LAST;
  return pose;
}

/** A strip of the practice green, with a house pennant on each side. */
function green(house: HouseId, mode: Mode): PixelBuffer {
  const mounted = mode === 'mounted', w = mounted ? 134 : 96, h = mounted ? 112 : 80;
  const b = new PixelBuffer(w, h), { cloth, trim } = livery(house), rail = h - 26;
  b.fillRect(0, 0, w, h, 0x99d6da);
  b.fillRect(0, 19, w, h, 0xbce2cc);
  for (let x = 0; x < w; x++) {
    const y = rail - 13 + Math.round(4 * Math.sin(x / 8) + 2 * Math.cos(x / 3));
    b.fillRect(x, y, 1, 24, 0x709f83);
    b.fillRect(x, y + 6 + (x % 3), 1, 21, 0x477669);
  }
  b.fillRect(0, rail + 8, w, 18, 0x91b553);
  for (let x = 0; x < w; x += 3) b.fillRect(x, rail + 10 + (x * 7 % 15), 2, 1, x % 2 ? 0xc1cd67 : 0x729146);
  for (const y of [rail, rail + 6]) {
    b.fillRect(0, y, w, 4, 0x684038); b.fillRect(0, y, w, 1, 0xe2b474); b.fillRect(0, y + 1, w, 2, 0xa36a46);
  }
  for (const x of [7, w - 8]) {
    b.fillRect(x - 2, 8, 4, rail + 5, 0x633830); b.fillRect(x - 1, 8, 2, rail + 4, 0xb77844);
    b.fillRect(x - 2, 4, 4, 4, 0xffdc72);
    b.fillRect(x - 6, 10, 12, 2, 0x502e30);
    for (let i = -5; i < 5; i++) {
      const end = 20 - Math.floor(Math.abs(i + 0.5));
      b.fillRect(x + i, 12, 1, end, trim[3]); b.fillRect(x + i, 12, 1, end - 2, cloth[i < 0 ? 3 : 2]);
    }
    b.fillRect(x - 1, 12, 2, 15, trim[3]);
  }
  const half = mounted ? 32 : 16;
  for (let i = -3; i <= 3; i++) b.fillRect(w / 2 - half + i * i, h - 6 + i, 2 * (half - i * i), 1, 0x54723e);
  return b;
}

export function tryoutFrame(who: Candidate, house: HouseId, mode: Mode, frame: number): PixelBuffer {
  const b = green(house, mode), { x, y } = SIZES[mode];
  b.blit(unarmedFrame(who, house, mode, tryoutPose(who, mode, frame)), b.w / 2 - x - 2, b.h - 6 - y);
  return b;
}
