// src/knights/joust/view.ts — what a camera angle has to bring. scene.ts owns the film and its
// clock; a view only turns a moment of that film into pixels, so any view can take over mid-pass.
import { isHouseId, type Fidget, type Figure, type HouseId, type Nerves, type State } from '../../art/knights';
import type { CompetitionId } from '../tourney/content';
import type { JoustMatch, Side } from '../../match/joust';
import { css } from './backdrop';
import { GOLD } from '../../art/knights/palette';
import { contactKey, type ContactPose } from '../../art/knights/pose';
import type { Contacts } from './impact';
import type { Particles } from './particles';
import { stanceAt } from '../../art/knights/horse';
import type { Vec } from '../../art/knights/brush';
import { facing, HELMET_HEIGHT, motionTime, riderAt, type RiderAt, type Script } from './script';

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
export interface Worn extends ContactPose { step?: number; snapped?: boolean; jolted?: boolean; fidget?: Fidget; nerves?: Nerves }
/** Where the camera looks, in the view's own world pixels, and how many of them fit above that point. */
export interface Shot { x: number; y: number; tall: number }
/** The world canvas: its size, and where the world's (0, 0) falls on it. */
export interface Plate { ctx: CanvasRenderingContext2D; w: number; h: number; ox: number; oy: number; shot: Shot; hits: Contacts; alpha: number }
export interface Moment {
  riders: Readonly<Record<Side, RiderAt>>;
  /** Time since the audible response. Negative keeps everyone seated. */
  cheer?: number;
  /** The scenery beat. */
  beat: 0 | 1;
  bits: Particles;
  /** From the last beat of aiming through recoil. Zero on the last held frame. */
  burst: { sinceRelease: number } | null;
}

export interface JoustView {
  readonly id: ViewId;
  dress(cast: Cast): void;
  /** Paint and keep one picture, so it is ready when the film needs it. */
  rider(side: Side, state: State, frame: number, worn: Worn): HTMLCanvasElement;
  riderless(side: Side, state: State, frame: number, step?: number): HTMLCanvasElement;
  faller(side: Side, frame: number): HTMLCanvasElement;
  helmet(side: Side, turn: number): HTMLCanvasElement | null;
  /** Anything the yard needs painted for a fall on this side, a piece at a time. */
  aftermath?(fallen: Side): (() => void)[];
  shoot(s: Script, t: number): Shot;
  shootWaiting(t: number, opening: boolean, still: boolean): Shot;
  /** Dust off the hooves, and off a rider who has just landed. */
  kickUp(bits: Particles, side: Side, r: RiderAt, landing: boolean): void;
  contacts(s: Script): Contacts;
  party(bits: Particles, s: Script, t: number, winner: Side): void;
  paint(p: Plate, m: Moment): void;
}

/** What to draw a horse and rider wearing at this moment of the film. */
export const wornBy = (r: RiderAt): Worn => ({ ...(r.step !== undefined ? { step: r.step } : {}), ...(r.snapped && r.state !== 'cheer' ? { snapped: true } : {}), ...(r.jolted ? { jolted: true } : {}), ...(r.fidget ? { fidget: r.fidget } : {}), ...(r.nerves ? { nerves: r.nerves } : {}) });

/** What a view keeps a rider's picture under. A new cast empties the shelf, so the side is enough to say who. */
export const riderKey = (side: Side, state: State, frame: number, w: Worn): string => `${side}-${state}-${frame}${w.step !== undefined ? `-step${w.step}` : ''}${contactKey(w)}${w.snapped ? '-snapped' : ''}${w.jolted ? '-jolted' : ''}${w.fidget ? `-${w.fidget}` : ''}${w.nerves ? `-${w.nerves}` : ''}`;

/** One shared flash envelope even when both lances land. */
export function drawBurst(ctx: CanvasRenderingContext2D, ox: number, oy: number, hits: Contacts, alpha: number): void {
  if (!alpha) return;
  ctx.globalAlpha = alpha;
  for (const { x, y, outcome } of Object.values(hits)) {
    star(ctx, ox + x, oy + y, outcome === 'glance' ? 7 : outcome === 'unhorse' ? 15 : 11);
  }
  ctx.globalAlpha = 1;
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  for (const [r, color] of [[size, css(GOLD[3])], [size * 0.62, '#ffffff']] as const) {
    ctx.fillStyle = color;
    for (let row = -Math.floor(r); row <= r; row++) {
      const k = Math.abs(row) / r, half = Math.max(r * (1 - k) ** 2.6, k < 0.5 ? r * 0.36 * (1 - k * 2) + r * 0.2 : 0);
      if (half >= 0.5) ctx.fillRect(Math.round(x - half), Math.round(y + row), Math.max(1, Math.round(half * 2)), 1);
    }
  }
}

type GroundPoint = Pick<Shot, 'x' | 'y'>;
const ease = (p: number): number => { const k = Math.max(0, Math.min(1, p)); return k * k * (3 - 2 * k); };
const blend = (a: Shot, b: Shot, p: number): Shot => ({
  x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p, tall: a.tall + (b.tall - a.tall) * p,
});

/** The scene fits this rectangle between the scoreboard and the caller. Leave 116 art pixels
 * above the girth for a raised lance, 105 once down, and 18 below for the far hooves.
 * Both endpoints of the pull-back contain the rival, so every intermediate shot does too.
 * Under reduced motion use the two starting marks for the entire pass. */
export function chargeShot(s: Script, t: number, ground: (side: Side, x: number) => GroundPoint, rideOut: Shot): Shot {
  const now = motionTime(s, t);
  if (!s.still && now >= s.contact + 500) return rideOut;
  const at = (side: Side) => ground(side, riderAt(s, side, s.still ? 0 : Math.min(t, s.contact)).x);
  const left = at('left'), right = at('right');
  const head = 116 - 11 * ease((s.still ? 0 : t) / 500), foot = 18;
  // The scene always shows at least three times as much width as height.
  const pair = {
    x: (left.x + right.x) / 2, y: Math.max(left.y, right.y) + foot,
    tall: Math.max(head + Math.abs(right.y - left.y) + foot, (Math.abs(right.x - left.x) + 180) / 3),
  };
  if (s.still) return pair;
  if (now >= s.contact) return blend(pair, rideOut, ease((now - s.contact) / 500));
  const first = t < 1040, rider = first ? left : right;
  const close = { x: rider.x + (first ? 48 : -48), y: rider.y + foot, tall: head + foot };
  return blend(close, pair, ease((t - 1720) / 510));
}

/** Start on the drawn head and ease out the difference to the shared helmet path
 * by the crest of the throw. The bounces and roll are untouched. */
export function helmetLift(gone: number, head: Vec): Vec {
  const blend = Math.max(0, 1 - gone * 4) ** 2;
  return [Math.round(head[0] * blend), Math.round((head[1] + HELMET_HEIGHT) * blend)];
}

/** Allow for the horns or wings rotating above the loose helmet's centre.
 * Leave the charge, the held hit, and the fixed calm shot alone. */
export function frameFall(shot: Shot, f: NonNullable<RiderAt['fall']>, ground: number): Shot {
  const room = shot.y - ground + f.helmet.height + 26;
  const tall = shot.tall + Math.max(0, room - shot.tall) * ease(f.gone * 5);
  return { ...shot, tall };
}

/** Match the hind hoof anchors in both horse drawings. No dust while both are in the air. */
export function plantedHind(side: Side, r: RiderAt): { along: number; across: number } | null {
  const { nearHind, farHind } = stanceAt(r.state, r.frame, false, r.step);
  if (nearHind.y === 0) return { along: r.x + facing(side) * (nearHind.x - 15), across: 5.5 };
  if (farHind.y === 0) return { along: r.x + facing(side) * (farHind.x - 11), across: -5.5 };
  return null;
}
