// src/knights/game/neighbours.ts — the neighbours' letters in the house game. They hear about the week's
// competitions as it ends, and write in time for the next one. The rules are in src/knights/neighbours/.
import { isHouseId } from '../../art/knights';
import { turnOf } from '../house';
import { FEELING_LIMITS, hearResult, LETTER_IDS, NEIGHBOUR_IDS, neighboursStep, startNeighbours } from '../neighbours';
import { postWaiting } from './post';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

const [LOW, HIGH] = FEELING_LIMITS, WRITE = neighboursStep<Game>();
const isNeighbour = (n: unknown): boolean => isRecord(n) && typeof n.house === 'string' && isHouseId(n.house) && (NEIGHBOUR_IDS as readonly unknown[]).includes(n.who)
  && Number.isInteger(n.feeling) && (n.feeling as number) >= LOW && (n.feeling as number) <= HIGH;
const isPost = (p: unknown): boolean => isRecord(p) && (LETTER_IDS as readonly unknown[]).includes(p.letter) && typeof p.house === 'string' && Number.isInteger(p.turn) && isRecord(p.details);

export const neighbours: System<Game, 'neighbours'> = {
  id: 'neighbours',
  fresh: startNeighbours,
  check: (v) => (isRecord(v) ? firstProblem(
    [Array.isArray(v.neighbours) && v.neighbours.length > 0 && v.neighbours.every(isNeighbour), 'a neighbour is missing something'],
    [Array.isArray(v.post) && v.post.every(isPost), 'a letter nobody can read'], [Array.isArray(v.met) && isRecord(v.past), 'the old letters are missing'],
  ) : 'not an object'),
  steps: [{ ...WRITE, run: (game, at) => WRITE.run({ ...game, neighbours: game.competitions.ridden.reduce(hearResult, game.neighbours) }, at) }],
  // Week 1 has enough going on. The first letter waits until week 3.
  screens: [{ id: 'letters', label: 'Post', place: 'home', when: (game) => turnOf(game.house) > 1, waiting: postWaiting, load: () => import('../ui/screens/letters') }],
};
