// src/knights/game/crier.ts — the week's paper, printed each new week and kept until the next few push it out.
import { CRIER, printCrier, type Edition } from '../crier';
import { elsewhere } from './houses';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

export interface CrierState { /** The last few editions, oldest first. */ back: readonly Edition[] }

/** This week's paper, or null before there has been one. */
export const latest = (game: Game): Edition | null => game.crier.back[game.crier.back.length - 1] ?? null;

/** Hand it the week's competitions before they are cleared away. */
export function printed(game: Game): Game {
  const { back } = game.crier, edition = printCrier({ house: game.house, competitions: game.competitions.ridden, back, elsewhere: elsewhere(game) });
  return edition ? { ...game, crier: { back: [...back, edition].slice(-CRIER.memory) } } : game;
}

export const crier: System<Game, 'crier'> = {
  id: 'crier',
  fresh: () => ({ back: [] }),
  check: (v) => (isRecord(v) ? firstProblem([Array.isArray(v.back) && v.back.every((e) => isRecord(e) && isRecord(e.lead) && Array.isArray(e.others) && Array.isArray(e.ads)), 'a page is missing']) : 'not an object'),
  morning: printed,
  // It comes to you every week. To read it again, there is a button on the calendar.
  screens: [{ id: 'crier', label: 'Crier', place: 'inside', load: () => import('../ui/screens/crier') }],
};
