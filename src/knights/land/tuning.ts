// src/knights/land/tuning.ts — the numbers for land. All drafts.
import type { PlotId } from './types';

export const LAND = {
  /** Yours from the first day. */
  start: ['hobb', 'damp', 'crooked'],
  /** The rest, in the order they are won. */
  order: ['rows', 'duck', 'squirrel', 'tilt', 'nettle', 'bridge', 'low', 'keepback', 'stumps'],
  /** What each rival house has round its own village. */
  rivals: 5,
  /** Crowns paid for land won when there is none left here to have: a season of fair dues. */
  full: 72,
} as const satisfies { start: readonly PlotId[]; order: readonly PlotId[]; rivals: number; full: number };
