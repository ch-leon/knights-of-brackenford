// src/art/knights/quests/cast.ts — puts your own knights in the picture, in poses only a quest would ask for.
import { PixelBuffer } from '../../pixel';
import { drawKnight, FRAMES } from '../body';
import { Brush, type Vec } from '../brush';
import { DAZED, fallPose } from '../fall';
import { livery, type HouseId } from '../palette';
import { poseAt, type Pose } from '../pose';
import type { Figure } from '../roster';
import { SIZES } from '../sprite';
import type { Stage } from './stage';

export const POSES = ['stand', 'ready', 'swing', 'cheer', 'point', 'read', 'bow', 'sit', 'flat'] as const;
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
    case 'sit': return {
      ...idle, held: 'none', hip: [-4, -FRAMES[look.build].hip - 6], lean: -5, nod: 10, near: [-6, 10], far: [8, 8], blink: true,
      nearFoot: { x: 13, y: 0, toe: -40 }, farFoot: { x: 18, y: 0, toe: -50 },
    };
    case 'flat': return fallPose(DAZED);
  }
}

const flipped = (src: PixelBuffer): PixelBuffer => {
  const out = new PixelBuffer(src.w, src.h), from = new Uint32Array(src.data.buffer), to = new Uint32Array(out.data.buffer);
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) to[y * src.w + x] = from[y * src.w + src.w - 1 - x]!;
  return out;
};

/** How tall each build stands to the middle of the head. */
const headUp = (f: Figure): number => { const { hip, torso } = FRAMES[f.look.build]; return torso - hip + 10; };

export function place(s: Stage, knight: Figure, house: HouseId, at: Spot): Placed {
  const { w, h, x, y } = SIZES.foot, b = new Brush(w, h, x, y), p = pose(at.pose, knight), side = at.flip ? -1 : 1;
  let hand: Vec = [0, 0], head: Vec = [2 + p.hip[0], p.hip[1] - headUp(knight)];
  if (at.pose === 'flat') {
    // Turned about the belt until they lie on their back, head to the left.
    b.at(0, -11, -90, () => b.at(0, -FRAMES[knight.look.build].hip + 6, 0, () => { drawKnight(b, knight, livery(house), p); }));
    head = [-24, -12];
  } else hand = drawKnight(b, knight, livery(house), p).hand;
  if (!at.bare) s.shadow(at.x, at.y, at.pose === 'flat' ? 26 : 15);
  s.b.stamp();
  s.out.blit(at.flip ? flipped(b.out) : b.out, Math.round(at.x) - (at.flip ? w - 1 - x : x), Math.round(at.y) - y);
  return { hand: [at.x + hand[0] * side, at.y + hand[1]], head: [at.x + head[0] * side, at.y + head[1]] };
}
