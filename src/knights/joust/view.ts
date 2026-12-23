// src/knights/joust/view.ts — what a camera angle has to bring. scene.ts owns the film and its
// clock; a view only turns a moment of that film into pixels, so any view can take over mid-pass.
import { isHouseId, type Fidget, type Figure, type HouseId, type Nerves, type State } from '../../art/knights';
import type { CompetitionId } from '../tourney/content';
import type { JoustMatch, Side } from '../../match/joust';
import { css } from './backdrop';
import { GOLD } from '../../art/knights/palette';
import type { Particles } from './particles';
import type { RiderAt, Script } from './script';

export const VIEWS = ['side', 'iso'] as const;
/** Leon picked isometric for the game (23 December 2026). Side-on stays in the lab to compare against. */
export const DEFAULT_VIEW = 'iso';
export type ViewId = (typeof VIEWS)[number];

/** Who is on each side as the painter needs them: a look and a horse, and the colours they ride in. And whose field it is. */
export interface Cast { figures: Readonly<Record<Side, Figure>>; houses: Readonly<Record<Side, HouseId>>; field: CompetitionId }
/** Anyone can ride: the match brings the colours and `figures` brings the looks. */
export function castOf({ riders }: JoustMatch, figures: Cast['figures'], field: CompetitionId = 'quarterday'): Cast {
  const house = (side: Side): HouseId => {
    const { name, house: id } = riders[side];
    if (!isHouseId(id)) throw new Error(`${name} rides in no known colours: ${id}`);
    return id;
  };
  return { figures, field, houses: { left: house('left'), right: house('right') } };
}
/** How the lance and the rider are after the hit, or what they give away before it. */
export interface Worn { snapped?: boolean; jolted?: boolean; fidget?: Fidget; nerves?: Nerves }
/** Where the camera looks, in the view's own world pixels, and how many of them fit above that point. */
export interface Shot { x: number; y: number; tall: number }
/** The world canvas: its size, and where the world's (0, 0) falls on it. */
export interface Plate { ctx: CanvasRenderingContext2D; w: number; h: number; ox: number; oy: number; shot: Shot }
export interface Moment {
  riders: Readonly<Record<Side, RiderAt>>;
  /** The crowd's beat. */
  beat: 0 | 1;
  bits: Particles;
  /** The star where the lances meet, while it lasts. `at` is along the lane. */
  burst: { at: number; size: number } | null;
}

export interface JoustView {
  readonly id: ViewId;
  dress(cast: Cast): void;
  /** Paint and keep one picture, so it is ready when the film needs it. */
  rider(side: Side, state: State, frame: number, worn: Worn): HTMLCanvasElement;
  riderless(side: Side, state: State, frame: number): HTMLCanvasElement;
  faller(side: Side, frame: number): HTMLCanvasElement;
  /** Anything the yard needs painted for a fall on this side, a piece at a time. */
  aftermath?(fallen: Side): (() => void)[];
  shoot(s: Script, t: number): Shot;
  shootWaiting(t: number, opening: boolean, still: boolean): Shot;
  /** Dust off the hooves, and off a rider who has just landed. */
  kickUp(bits: Particles, side: Side, r: RiderAt, landing: boolean): void;
  impact(bits: Particles, s: Script): void;
  party(bits: Particles, s: Script, t: number, winner: Side): void;
  paint(p: Plate, m: Moment): void;
}

/** What to draw a horse and rider wearing at this moment of the film. */
export const wornBy = (r: RiderAt): Worn => ({ ...(r.snapped && r.state !== 'cheer' ? { snapped: true } : {}), ...(r.jolted ? { jolted: true } : {}), ...(r.fidget ? { fidget: r.fidget } : {}), ...(r.nerves ? { nerves: r.nerves } : {}) });

/** What a view keeps a rider's picture under. A new cast empties the shelf, so the side is enough to say who. */
export const riderKey = (side: Side, state: State, frame: number, w: Worn): string => `${side}-${state}-${frame}${w.snapped ? '-snapped' : ''}${w.jolted ? '-jolted' : ''}${w.fidget ? `-${w.fidget}` : ''}${w.nerves ? `-${w.nerves}` : ''}`;

/** The white star where the lances meet. */
export function drawBurst(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  for (const [r, color] of [[size, css(GOLD[3])], [size * 0.62, '#ffffff']] as const) {
    ctx.fillStyle = color;
    for (let row = -Math.floor(r); row <= r; row++) {
      const k = Math.abs(row) / r, half = Math.max(r * (1 - k) ** 2.6, k < 0.5 ? r * 0.36 * (1 - k * 2) + r * 0.2 : 0);
      if (half >= 0.5) ctx.fillRect(Math.round(x - half), Math.round(y + row), Math.max(1, Math.round(half * 2)), 1);
    }
  }
}
