// src/knights/people/roll.ts — the few dice this folder needs on top of src/utils/rng.ts.
import { makeRng, type Rng } from '../../utils/rng';
import type { Range } from './tuning';

/** Relative odds. Leaving something out is the same as giving it none. */
export type Odds<T extends string> = Partial<Readonly<Record<T, number>>>;

export const chance = (rng: Rng, p: number): boolean => rng.next() < p;
export const between = (rng: Rng, [low, high]: Range): number => rng.int(low, high);

export function weighted<T extends string>(rng: Rng, odds: Odds<T>): T {
  const all = Object.entries(odds) as [T, number][];
  let at = rng.next() * all.reduce((sum, [, n]) => sum + n, 0);
  for (const [item, n] of all) if ((at -= n) < 0) return item;
  return all[all.length - 1]![0];
}

/** A separate run of dice for one part of a knight, so changing one part leaves the others alone. */
export function branch(seed: number, name: string): Rng {
  let h = (2166136261 ^ seed) >>> 0;
  for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  return makeRng((h ^ (h >>> 13)) >>> 0);
}
