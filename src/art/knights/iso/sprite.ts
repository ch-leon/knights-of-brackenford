// src/art/knights/iso/sprite.ts — one finished isometric frame: a mounted knight, a loose horse, or a
// knight coming off one. Pure, like ../sprite.ts, and driven by the same clips and poses.
import { mix, PixelBuffer } from '../../pixel';
import { FRAMES, drawKnight } from '../body';
import { Brush } from '../brush';
import { wrapFrame, type Fidget, type Nerves, type State } from '../clips';
import { drawNerves, drawSparkles, drawTurf } from '../effects';
import { AIR_FRAMES, fallIndex, fallPose, JOUST_DAZED, LANDED, tumble } from '../fall';
import { dressed, type Pattern } from '../arms';
import { STEEL, IRON, SILVER, type HouseId } from '../palette';
import { contactKey, type ContactPose, fidget, poseAt } from '../pose';
import { figureKey, figureOf, type Coat, type Emblem, type Someone } from '../roster';
import { isoHorse } from './horse';
import { drawIsoRider } from './rider';
import { project, type Heading } from './rig';

/** Every mounted frame is this size, with the ground under the girth at (x, y). */
export const ISO_SIZE = { w: 204, h: 172, x: 102, y: 150 } as const;
export const ISO_FALL_SIZE = { w: 112, h: 112, x: 56, y: 56 } as const;

export interface IsoSpec extends ContactPose {
  knight: Someone; house: HouseId; heading: Heading; state: State; frame: number;
  snapped?: boolean; jolted?: boolean;
  /** Art pixels travelled since this drawing, for the moving legs only. */
  step?: number;
  /** What a waiting rider is giving away. Only shows in the idle. */
  fidget?: Fidget;
  /** Their nervous habit, if they have one. Shows while they wait, whatever they are giving away. */
  nerves?: Nerves;
}
export const isoKey = (s: IsoSpec): string =>
  `iso-${figureKey(s.knight)}-${s.house}-${s.heading}-${s.state}-${wrapFrame(s.state, s.frame)}${s.step ? `-step${s.step}` : ''}${contactKey(s)}${s.snapped ? '-snapped' : ''}${s.jolted ? '-jolted' : ''}${s.fidget ? `-${s.fidget}` : ''}${s.nerves ? `-${s.nerves}` : ''}`;

export function isoKnightFrame(s: IsoSpec): PixelBuffer {
  return measuredIso(s).pixels;
}

export function measuredIso(s: IsoSpec, castShadow?: (body: PixelBuffer) => void) {
  const { w, h, x, y } = ISO_SIZE, b = new Brush(w, h, x, y), back = new Brush(w, h, x, y), knight = figureOf(s.knight), f = wrapFrame(s.state, s.frame);
  const tic = s.state === 'idle' ? s.fidget : undefined, pose = tic ? fidget(poseAt('idle', f, true), tic, f) : poseAt(s.state, f, true);
  if (s.state === 'lanceCharge' && f >= 2) {
    // A short rein and lance tucked under the arm. The head settles a beat after the saddle.
    const k = f - 2;
    pose.near = [-1, 6];
    pose.aim = -1 + [0, 1, 1, 0, 0, -1, -1, 0][k]!;
    pose.lean += [0, 2, 3, 2, 1, -2, -3, -2][k]!;
    pose.sway = -2.5 + Math.sin(k * Math.PI / 4 - 0.6) * 1.6;
    pose.nod = [1, 2, 3, 1, 0, -2, -2, 0][k]!;
  }
  if (s.state === 'lanceCharge' && f === 0) { pose.aim = -77; pose.behind = true; }
  if (s.tip) pose.tip = s.tip;
  if (s.cracked) pose.cracked = true;
  if (s.snapped) pose.snapped = true;
  if (s.jolted) { pose.lean -= 27; pose.head = [-2, 0]; pose.nod -= 10; pose.far = [11, 2]; pose.blink = true; }
  if (s.state === 'cheer' && knight.look.raises === 'banner') pose.held = 'banner';
  const anchors = drawIsoRider(b, s.heading, knight, dressed(s.house, knight.look.pattern), s.state, f, pose, tic === 'horse', s.step);
  // Only the horse and rider intercept sunlight. The charge streaks, turf and glints come later.
  castShadow?.(b.out);
  const { head } = anchors;
  // Seen from behind, the horse hides its own forelegs, so the turf it throws up has to show, clear of its rump.
  if (tic === 'horse') drawTurf(s.heading === 'away' ? b : back, (behind, up, out) => project(s.heading, -behind * 0.9, -out, up), f);
  if (s.nerves && s.state === 'idle') { const what = s.nerves; b.at(head[0], head[1], 0, () => drawNerves(b, what, f)); }
  if (s.state === 'cheer' && f > 0 && f < 7) drawSparkles(b, [[-28, -84], [27, -92], [33, -70], [-34, -62]], f);
  if (s.state === 'lanceCharge' && f >= 2 && !s.snapped) drawStreaks(back, s.heading, f - 2);
  if (s.state === 'lanceCharge' && f >= 2) glint(b.out, x + Math.round(head[0]), y + Math.round(head[1]), f - 2);
  back.out.blit(b.out);
  return { pixels: back.out, anchors };
}

// A narrow reflection crosses the helm once per stride. Leave the dark eye slit,
// outlines and house colours alone. Only visit the strip that can catch the light.
const polished = new Set([STEEL, SILVER, IRON].flatMap((r) => r.slice(2, 4)));
function glint({ data, w }: PixelBuffer, cx: number, cy: number, beat: number): void {
  for (let y = -14; y <= 13; y++) {
    const mid = Math.round((beat - 3.5) * 6 - y * 0.5);
    for (let dx = -1; dx <= 1; dx++) {
      const x = mid + dx;
      if (Math.abs(x) > 14) continue;
      const i = ((cy + y) * w + cx + x) * 4;
      const colour = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!;
      if (!polished.has(colour)) continue;
      const hit = mix(colour, 0xfff9ce, dx === 0 ? 0.7 : 0.32);
      data[i] = hit >> 16; data[i + 1] = (hit >> 8) & 255; data[i + 2] = hit & 255;
    }
  }
}

/** Streaks left in the air behind a charge, lying along the lane. */
function drawStreaks(b: Brush, heading: Heading, beat: number): void {
  for (let i = 0; i < 3; i++) {
    const from = -26 - ((i * 7 + beat * 5) % 9), long = 22 * (0.5 + 0.5 * (((i * 5 + beat * 3) % 4) / 3)), up = 14 + Math.round((52 * ((i * 3 + beat) % 7)) / 7);
    const a = project(heading, from, 0, up), z = project(heading, from - long, 0, up);
    b.line(i % 2 ? 0xd2e8f8 : 0xf2fbff, a[0], a[1], z[0], z[1]);
  }
  b.stamp(null);
}

/** The horse galloping on without its rider. */
export function isoHorseFrame(coat: Coat, heading: Heading, state: State, frame: number, house: HouseId, emblem: Emblem, pattern?: Pattern, step = 0): PixelBuffer {
  const { w, h, x, y } = ISO_SIZE, b = new Brush(w, h, x, y);
  const horse = isoHorse(b, heading, coat, state, wrapFrame(state, frame), { colours: dressed(house, pattern), emblem }, false, step);
  if (heading === 'toward') { horse.tail(); horse.body(); horse.neck(); } else { horse.neck(); horse.body(); horse.tail(); }
  return b.out;
}

/**
 * How far over they are in each frame of the fall. They always go off backwards, and end lying along
 * the lane: up it if they were coming toward us, down it with their head to us if they were going away.
 */
const TURN: Readonly<Record<Heading, readonly number[]>> = {
  toward: [-60, -70, -63], away: [-112, -124, -117],
};

/** Someone falling, their middle at (ISO_FALL_SIZE.x, ISO_FALL_SIZE.y). The caller moves them along the arc. */
export function isoFallFrame(who: Someone, house: HouseId, heading: Heading, frame: number): PixelBuffer {
  const f = fallIndex(frame), knight = figureOf(who), { w, h, x, y } = ISO_FALL_SIZE, b = new Brush(w, h, x, y);
  const angles = TURN[heading], ground = f - AIR_FRAMES;
  const { turn, pose } = ground < 0 ? tumble(f, angles[0]!) : { turn: angles[Math.min(ground, 2)]!, pose: fallPose(LANDED + ground) };
  b.at(0, 0, turn, () => b.at(0, -FRAMES[knight.look.build].hip + 6, 0, () => { drawKnight(b, knight, dressed(house, knight.look.pattern), pose); }));
  if (f >= JOUST_DAZED) {
    const a = ((f - JOUST_DAZED) / 4) * Math.PI, at = heading === 'toward' ? [-25, -30] as const : [-25, -8] as const;
    for (let i = 0; i < 3; i++) { const r = a + (i * 2 * Math.PI) / 3; drawSparkles(b, [[at[0] + Math.cos(r) * 13, at[1] + Math.sin(r) * 4]], 1); }
  }
  // Going away the hit spins them round to face us, so the picture is the other hand's.
  return heading === 'toward' ? b.out : mirrored(b.out);
}

function mirrored(src: PixelBuffer): PixelBuffer {
  const out = new PixelBuffer(src.w, src.h);
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    const from = (y * src.w + x) * 4, to = (y * src.w + src.w - 1 - x) * 4;
    out.data.set(src.data.subarray(from, from + 4), to);
  }
  return out;
}
