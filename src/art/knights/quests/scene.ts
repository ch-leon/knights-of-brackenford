// src/art/knights/quests/scene.ts — what a scene is given, and what it has to provide.
import type { HouseId, Livery } from '../palette';
import type { Figure } from '../roster';
import { place, type Placed, type Spot } from './cast';
import type { Stage } from './stage';

/** Still out there, or how it went. */
export const ENDINGS = ['away', 'won', 'lost'] as const;
export type Ending = (typeof ENDINGS)[number];

export interface Cast { who: readonly Figure[]; house: HouseId; c: Livery; ending: Ending }

export interface Scene {
  paint(s: Stage, cast: Cast): void;
  /** What the picture shows, for anyone who can't see it. `{party}` is everyone who went. */
  says: Readonly<Record<Ending, string>>;
}

/** The most knights any quest takes, so every scene has room for them. */
export const MOST = 4;

/** Stand everyone on their spots, furthest away first. The first of them leads. */
export function enter(s: Stage, cast: Cast, spots: readonly Spot[]): Placed[] {
  const out: Placed[] = [];
  cast.who.slice(0, spots.length).map((k, i) => ({ k, i, at: spots[i]! })).sort((a, b) => a.at.y - b.at.y || b.i - a.i)
    .forEach(({ k, i, at }) => { out[i] = place(s, k, cast.house, at); });
  return out;
}
