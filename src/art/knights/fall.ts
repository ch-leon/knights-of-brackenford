// src/art/knights/fall.ts — a knight coming off a horse, and the small shield that names a house.
//
// Drawn on their own, without the horse (which gallops on riderless: horseFrame()). They ride facing
// right, so a hit throws them backwards, head first to the left. The caller moves the frame along
// its arc; this only turns the body. (FALL_SIZE.x, FALL_SIZE.y) is the middle of the body.
import { PixelBuffer } from '../pixel';
import { FRAMES, drawKnight } from './body';
import { Brush } from './brush';
import { drawSparkles } from './effects';
import { drawShield } from './gear';
import { dressed, type Pattern } from './arms';
import type { HouseId } from './palette';
import { poseAt, type Pose } from './pose';
import { figureOf, type Emblem, type Someone } from './roster';

export const FALL_SIZE = { w: 112, h: 104, x: 56, y: 56 } as const;

/** Four in the air, one flat, one bounce, then lying there with four frames of stars going round. */
const TURN = [-22, -48, -72, -92, -88, -98, -90, -90, -90, -90] as const;
export const FALL_FRAMES = TURN.length;
export const LANDED = 4, DAZED = 6;

export function fallPose(frame: number): Pose {
  const airborne = frame < LANDED, wild = frame % 2 ? 1 : -1;
  const base = poseAt('idle', 0, false);
  if (airborne) {
    return {
      ...base, held: 'none', lean: -8, near: [-8, -8 + wild * 2], far: [11, -5 - wild * 2], nod: -8, sway: 1.4 * wild, shout: true,
      nearFoot: { x: 4 + wild * 3, y: -5, toe: -20 }, farFoot: { x: 13 - wild * 2, y: -7, toe: -34 },
    };
  }
  const bounce = frame === LANDED + 1;
  return {
    ...base, held: 'none', near: [-11, 3], far: [11, bounce ? -4 : 2], nod: bounce ? -8 : 0, sway: 0, blink: true,
    nearFoot: { x: -6, y: bounce ? -4 : 0, toe: 0 }, farFoot: { x: 9, y: bounce ? -6 : -1, toe: -16 },
  };
}

export function fallFrame(who: Someone, house: HouseId, frame: number): PixelBuffer {
  const f = Math.min(FALL_FRAMES - 1, Math.max(0, Math.trunc(frame))), knight = figureOf(who);
  const b = new Brush(FALL_SIZE.w, FALL_SIZE.h, FALL_SIZE.x, FALL_SIZE.y);
  // Turn about the belt, which sits a hip's height above their feet.
  b.at(0, 0, TURN[f]!, () => b.at(0, -FRAMES[knight.look.build].hip + 6, 0, () => { drawKnight(b, knight, dressed(house, knight.look.pattern), fallPose(f)); }));
  if (f >= DAZED) {
    const a = ((f - DAZED) / 4) * Math.PI;
    for (let i = 0; i < 3; i++) {
      const at = a + (i * 2 * Math.PI) / 3;
      drawSparkles(b, [[-22 + Math.cos(at) * 13, -24 + Math.sin(at) * 4]], 1);
    }
  }
  return b.out;
}

/** A house's arms on a heater shield, 20 by 24, for scoreboards. */
export function crestArt(house: HouseId, emblem: Emblem, pattern?: Pattern): PixelBuffer {
  const b = new Brush(20, 24, 10, 11);
  drawShield(b, 'heater', dressed(house, pattern), emblem);
  return b.out;
}
