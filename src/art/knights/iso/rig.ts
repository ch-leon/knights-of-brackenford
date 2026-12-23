// src/art/knights/iso/rig.ts — turns the side-on riders' joints into three dimensions.
//
// The horses' legs, pitch and nod are already worked out side-on (horse.ts). Here each of those
// points gets a third number, how far it is to the viewer's side, and is projected with the
// village's own 2:1 diamond. So both isometric directions move exactly as the side view does.
import type { Vec } from '../brush';

/** Which way a rider faces. The lane falls to the right: `toward` rides down it, `away` rides up it. */
export const HEADINGS = ['toward', 'away'] as const;
export type Heading = (typeof HEADINGS)[number];

/**
 * Screen pixels for one art pixel along the ground. Any 2:1 pair lies along the grid of
 * src/world/iso.ts; this one keeps a rider about as long as they are in the side view.
 */
export const GROUND = { x: 0.8, y: 0.4 } as const;

/**
 * A point on a figure: `f` ahead of its middle, `n` out to the viewer's side, `up` off the ground.
 * The viewer's side is always the lower left, whichever way the figure is heading.
 */
export function project(heading: Heading, f: number, n: number, up: number): Vec {
  const along = heading === 'toward' ? f : -f;
  return [(along - n) * GROUND.x, (along + n) * GROUND.y - up];
}

/** Move and turn a side-on point: what Brush.at() does, but on numbers, so it can be projected after. */
export const placed = (at: Vec, degrees: number, [x, y]: Vec): Vec => {
  const a = (degrees * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [at[0] + x * c - y * s, at[1] + x * s + y * c];
};
