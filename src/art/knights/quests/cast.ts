// src/art/knights/quests/cast.ts — puts your own knights in the picture, in poses only a quest would ask for.
import { mix, type PixelBuffer } from '../../pixel';
import { dressed } from '../arms';
import { drawKnight, FRAMES } from '../body';
import { Brush, type Vec } from '../brush';
import { DAZED, fallPose } from '../fall';
import { luma, type HouseId } from '../palette';
import { poseAt, type Pose } from '../pose';
import type { Figure } from '../roster';
import { SIZES } from '../sprite';
import { STONE } from './props';
import { flipped, type Stage } from './stage';

export const POSES = ['stand', 'ready', 'swing', 'cheer', 'point', 'read', 'bow', 'lift', 'sit', 'flat'] as const;
export type PoseId = (typeof POSES)[number];

export interface Spot {
  x: number;
  /** The ground they are on. */
  y: number;
  pose: PoseId;
  /** Facing left. */
  flip?: boolean;
  /** Afloat or half hidden: no shadow. */
  bare?: boolean;
  state?: State;
}
/** Where things on or near them go, in the picture. */
export interface Placed { hand: Vec; head: Vec }

function pose(id: PoseId, { look }: Figure): Pose {
  const idle = poseAt('idle', 0, false);
  switch (id) {
    case 'stand': return look.weapon === 'axe' ? { ...idle, aim: -82, near: [-4, 8] } : idle;
    case 'ready': return poseAt('slash', 1, false);
    case 'swing': return poseAt('slash', 2, false);
    case 'cheer': return poseAt('cheer', 3, false);
    case 'point': return { ...idle, held: 'none', near: [-4, 9], far: [13, -5], lean: 4, head: [1, 0] };
    case 'read': return { ...idle, held: 'none', near: [14, 5], far: [4, 7], nod: 9, lean: 3 };
    case 'bow': return { ...idle, held: 'none', near: [18, 8], far: [-5, 9], lean: 20, nod: 6, farFoot: { x: 11, y: 0, toe: 0 }, nearFoot: { x: -7, y: 0, toe: 0 } };
    case 'lift': return { ...idle, held: 'none', near: [-6, -13], far: [9, -13], nod: -8, shout: true, nearFoot: { x: -7, y: 0, toe: 0 }, farFoot: { x: 8, y: 0, toe: 0 } };
    case 'sit': return {
      ...idle, held: 'none', hip: [-4, -FRAMES[look.build].hip - 6], lean: -5, nod: 10, near: [-6, 10], far: [8, 8], blink: true,
      nearFoot: { x: 13, y: 0, toe: -40 }, farFoot: { x: 18, y: 0, toe: -50 },
    };
    case 'flat': return fallPose(DAZED);
  }
}

/** What a quest can do to somebody. */
export type State = 'sooty' | 'stone';
function changed(src: PixelBuffer, state: State): PixelBuffer {
  const { data } = src;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const c = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!, l = luma(c);
    const to = state === 'stone' ? STONE[l < 45 ? 0 : l < 90 ? 1 : l < 150 ? 2 : l < 205 ? 3 : 4] : mix(c, 0x1d1922, 0.52);
    data[i] = to >> 16; data[i + 1] = (to >> 8) & 255; data[i + 2] = to & 255;
  }
  return src;
}

/** How tall each build stands to the middle of the head. */
const headUp = (f: Figure): number => { const { hip, torso } = FRAMES[f.look.build]; return torso - hip + 10; };

export function place(s: Stage, knight: Figure, house: HouseId, at: Spot): Placed {
  const { w, h, x, y } = SIZES.foot, b = new Brush(w, h, x, y), p = pose(at.pose, knight), side = at.flip ? -1 : 1;
  let hand: Vec = [0, 0], head: Vec = [2 + p.hip[0], p.hip[1] - headUp(knight)];
  if (at.pose === 'flat') {
    // Turned about the belt until they lie on their back, head to the left.
    b.at(0, -11, -90, () => b.at(0, -FRAMES[knight.look.build].hip + 6, 0, () => { drawKnight(b, knight, dressed(house, knight.look.pattern), p); }));
    head = [-24, -12];
  } else hand = drawKnight(b, knight, dressed(house, knight.look.pattern), p).hand;
  if (!at.bare) s.shadow(at.x, at.y, at.pose === 'flat' ? 26 : 15);
  if (at.state) changed(b.out, at.state);
  s.b.stamp();
  s.out.blit(at.flip ? flipped(b.out) : b.out, Math.round(at.x) - (at.flip ? w - 1 - x : x), Math.round(at.y) - y);
  return { hand: [at.x + hand[0] * side, at.y + hand[1]], head: [at.x + head[0] * side, at.y + head[1]] };
}

/** Up to four spots along the front, all doing the same thing. The leader's comes first. */
export function row(xs: readonly number[], pose: PoseId, more: Partial<Spot> = {}): readonly Spot[] {
  return xs.map((x, i) => ({ x, y: [149, 146, 152, 156][i]!, pose, ...more }));
}
