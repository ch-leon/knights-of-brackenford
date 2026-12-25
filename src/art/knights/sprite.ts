// src/art/knights/sprite.ts — one finished frame: a knight, a house, a state, on foot or mounted.
//
// Every frame of a mode is the same size with the ground under the figure at the same pixel, so
// frames can be swapped without anything jumping. Pure and Phaser-free, like the rest of src/art.
import type { PixelBuffer } from '../pixel';
import { Brush } from './brush';
import { drawKnight } from './body';
import { frameCount, wrapFrame, type Fidget, type Nerves, type State } from './clips';
import { drawArc, drawDust, drawNerves, drawSparkles, drawSpeedLines, drawTurf } from './effects';
import { REACH } from './gear';
import { drawHorse, seatAt } from './horse';
import { dressed, type Pattern } from './arms';
import type { HouseId } from './palette';
import { contactKey, type ContactPose, fidget, poseAt, SLASH_ARC } from './pose';
import { figureKey, figureOf, type Coat, type Emblem, type Figure, type Someone } from './roster';

export type Mode = 'foot' | 'mounted';
export const MODES: readonly Mode[] = ['foot', 'mounted'];

export interface Size { w: number; h: number; /** The ground under the figure. */ x: number; y: number }
export const SIZES: Readonly<Record<Mode, Size>> = {
  foot: { w: 120, h: 104, x: 52, y: 97 },
  mounted: { w: 184, h: 140, x: 80, y: 132 },
};

export interface SpriteSpec extends ContactPose {
  knight: Someone;
  house: HouseId;
  state: State;
  frame: number;
  mode: Mode;
  /** The lance has shattered. */
  snapped?: boolean;
  /** Rocked back in the saddle by a hit. */
  jolted?: boolean;
  /** Art pixels travelled since this drawing, for the moving legs only. */
  step?: number;
  /** What a waiting rider is giving away. Only shows in the mounted idle. */
  fidget?: Fidget;
  /** Their nervous habit, if they have one. Shows while they wait, whatever they are giving away. */
  nerves?: Nerves;
}

export function spriteKey(s: SpriteSpec): string {
  return `knight-${figureKey(s.knight)}-${s.house}-${s.mode}-${s.state}-${wrapFrame(s.state, s.frame)}${s.step !== undefined ? `-step${s.step}` : ''}${contactKey(s)}${s.snapped ? '-snapped' : ''}${s.jolted ? '-jolted' : ''}${s.fidget ? `-${s.fidget}` : ''}${s.nerves ? `-${s.nerves}` : ''}`;
}

/** Paint a frame. Sixty or so parts, so callers that animate should cache by spriteKey(). */
export function knightFrame(s: SpriteSpec): PixelBuffer {
  return figureFrame(figureOf(s.knight), s);
}

/** The same frame for anyone with a look and a horse, such as a knight for hire. */
export function figureFrame(knight: Figure, s: Omit<SpriteSpec, 'knight'>): PixelBuffer {
  return measuredFigure(knight, s).pixels;
}

export function measuredFigure(knight: Figure, s: Omit<SpriteSpec, 'knight'>) {
  const size = SIZES[s.mode], colours = dressed(s.house, knight.look.pattern);
  const mounted = s.mode === 'mounted', f = wrapFrame(s.state, s.frame);
  // Dust, streaks and blade trails go on their own layer behind the figure, so faces stay clear.
  const b = new Brush(size.w, size.h, size.x, size.y), back = new Brush(size.w, size.h, size.x, size.y);
  const tic = mounted && s.state === 'idle' ? s.fidget : undefined, pose = tic ? fidget(poseAt('idle', f, true), tic, f) : poseAt(s.state, f, mounted);
  if (s.tip) pose.tip = s.tip;
  if (s.cracked) pose.cracked = true;
  if (s.snapped) pose.snapped = true;
  if (s.jolted) { pose.lean -= 27; pose.head = [-2, 0]; pose.nod -= 10; pose.far = [11, 2]; pose.blink = true; }
  if (s.state === 'cheer' && knight.look.raises === 'banner') pose.held = 'banner';
  // Too long to hold point down at a chibi's height, so the axe stands on its shaft.
  if (s.state === 'idle' && !mounted && knight.look.weapon === 'axe') { pose.aim = -82; pose.near = [-4, pose.near[1] - 1]; }

  const beat = f - 2;
  if (s.state === 'lanceCharge' && beat >= 0) {
    if (mounted) {
      drawSpeedLines(back, -34, -74, 62, beat, 30);
      if (s.step === undefined) { drawDust(back, -22, 0, ((beat + 6) % 8) / 8 + 0.1, 1.5); drawDust(back, -32, 0, ((beat + 3) % 8) / 8 + 0.1, 1.2); }
    } else {
      drawSpeedLines(back, -20, -50, 40, beat, 20);
      drawDust(back, -13, 0, ((beat + 4) % 4) / 4 + 0.15, 1);
    }
  }
  if (s.state === 'walk' && f % 4 === 1 && s.step === undefined) drawDust(back, mounted ? -20 : -8, 0, 0.25, 0.7);

  if (tic === 'horse') drawTurf(back, (behind, up) => [-behind, -up], f);

  const seat = mounted ? seatAt(s.state, f, tic === 'horse') : undefined;
  const at = drawKnight(b, knight, colours, pose, seat, mounted
    ? () => drawHorse(b, knight.mount.coat, s.state, f, { colours, emblem: knight.look.emblem, ...(knight.look.saddle ? { saddle: knight.look.saddle } : {}), ...(knight.look.made ? { made: knight.look.made } : {}) }, tic === 'horse', s.step)
    : undefined);

  if (s.nerves && mounted && s.state === 'idle') { const what = s.nerves; b.at(at.head[0], at.head[1], 0, () => drawNerves(b, what, f)); }

  const arc = s.state === 'slash' ? SLASH_ARC[f] : undefined;
  if (arc) back.at(at.shoulder[0] + 4, at.shoulder[1] + 1, 0, () => drawArc(back, REACH[knight.look.weapon] + 11, ...arc));
  if (s.state === 'cheer' && f > 0 && f < 7) {
    const top = mounted ? -84 : -58;
    drawSparkles(b, [[-26, top + 6], [27, top], [31, top + 20], [-30, top + 26]], f);
  }
  back.out.blit(b.out);
  return { pixels: back.out, anchors: at };
}

/** A horse on its own, in the same frame as a mounted knight. Without a house it wears only a saddle. */
export function horseFrame(coat: Coat, state: State, frame: number, house?: HouseId, emblem: Emblem = 'cross', pattern?: Pattern, step = 0): PixelBuffer {
  const { w, h, x, y } = SIZES.mounted, b = new Brush(w, h, x, y);
  drawHorse(b, coat, state, wrapFrame(state, frame), house ? { colours: dressed(house, pattern), emblem } : undefined, false, step);
  return b.out;
}

/** Every frame of one state, in order. */
export function knightStrip(s: Omit<SpriteSpec, 'frame'>): PixelBuffer[] {
  return Array.from({ length: frameCount(s.state) }, (_, frame) => knightFrame({ ...s, frame }));
}
