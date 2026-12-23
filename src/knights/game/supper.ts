// src/knights/game/supper.ts — what was overheard at supper as the week ended, and what has been said lately.
import { overheard, SUPPER, type Overheard } from '../house';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

export interface SupperState { /** The week just gone, or null in the first. */ heard: Overheard | null; /** The last lines used, oldest first. */ said: readonly string[] }

/** The line to print under the week's news, or null before there has been a week. */
export const atSupper = (game: Game): Overheard | null => game.supper.heard;

const text = (v: unknown): boolean => typeof v === 'string';

export const supper: System<Game, 'supper'> = {
  id: 'supper',
  fresh: () => ({ heard: null, said: [] }),
  check: (v) => (isRecord(v) ? firstProblem(
    [Array.isArray(v.said) && v.said.every(text), 'said is not a list'],
    [v.heard === null || (isRecord(v.heard) && text(v.heard.id) && text(v.heard.text) && (v.heard.knightId === null || text(v.heard.knightId))), 'the line is broken'],
  ) : 'not an object'),
  // Kept, not worked out again: by the time it is read, somebody may have left the table.
  morning: (game) => {
    const { said } = game.supper, heard = overheard(game.house, said);
    return { ...game, supper: { heard, said: heard ? [...said, heard.id].slice(-SUPPER.memory) : said } };
  },
};
