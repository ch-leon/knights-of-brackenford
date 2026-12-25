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

/** Mounted falls have time to show the whole turn. The short strip above is
 * also used by melee, siege and postcards, where the first flat frame is 4. */
export const AIR_FRAMES = 24;
export const JOUST_DAZED = AIR_FRAMES + 2;
export const JOUST_FALL_FRAMES = JOUST_DAZED + (FALL_FRAMES - DAZED);
export const fallIndex = (frame: number): number => Math.min(JOUST_FALL_FRAMES - 1, Math.max(0, Math.trunc(frame)));

/** The shoulder goes first. The legs pull clear of the stirrups one after
 * the other, then the near hand opens out under the body to break the fall.
 * Finish at the original landing pose in each projection. */
export function tumble(frame: number, landingAngle: number): { pose: Pose; turn: number } {
  const p = frame / AIR_FRAMES;
  const sweep = (start: number, end: number): number => {
    const t = Math.max(0, Math.min(1, (p - start) / (end - start)));
    return t * t * (3 - 2 * t);
  };
  const recoil = sweep(0, 0.25) - sweep(0.29, 0.84);
  const reach = sweep(0.30, 0.82), brace = sweep(0.72, 1);
  const tuck = sweep(0.05, 0.41) - sweep(0.53, 0.94);
  const kick = sweep(0.17, 0.59) - sweep(0.64, 1);
  const trailing = sweep(0.13, 0.5) - sweep(0.58, 1);
  const turn = -3 + (landingAngle + 3) * (p * 0.4 + sweep(0, 1) * 0.6);
  const pose: Pose = {
    ...poseAt('idle', 0, false), held: 'none',
    lean: -12 * recoil + 5 * kick, nod: -14 * tuck + 10 * (reach - brace),
    head: [2 * (kick - recoil), 1.5 * (reach - brace)],
    near: [-2 - 11 * reach + 2 * brace, 6 - 14 * recoil - 3 * reach],
    far: [8 + 3 * reach, 5 - 14 * tuck - 3 * reach],
    nearFoot: { x: -3 - 10 * tuck - 3 * reach, y: 2 - 5 * tuck - 2 * reach, toe: 16 * tuck + 13 * (reach - brace) },
    farFoot: { x: 9 + 7 * kick, y: -1 + 3 * tuck - 5 * kick, toe: -16 - 22 * kick },
    sway: -2 + 2 * reach + 5 * trailing, blink: p < 0.09 || p > 0.9, shout: p >= 0.09 && p < 0.9,
  };
  return { pose, turn };
}

/** Side-on joust. Turn around the same point just above the belt as the bounce. */
export function joustFallFrame(who: Someone, house: HouseId, frame: number): PixelBuffer {
  const f = fallIndex(frame);
  if (f >= AIR_FRAMES) return fallFrame(who, house, LANDED + f - AIR_FRAMES);
  const knight = figureOf(who), b = new Brush(FALL_SIZE.w, FALL_SIZE.h, FALL_SIZE.x, FALL_SIZE.y);
  const { turn, pose } = tumble(f, TURN[LANDED]);
  b.at(0, 0, turn, () => b.at(0, -FRAMES[knight.look.build].hip + 6, 0, () => { drawKnight(b, knight, dressed(house, knight.look.pattern), pose); }));
  return b.out;
}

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
