// src/knights/game/liege.ts — the liege in the game: this season's decree, his favour, and a screen for the
// answer. What a decree does to a competition is in competitions.ts, which asks him at every step.
import { answerDecree, checkLiege, DECREES, isOut, liegeSteps, startLiege, type Answer, type Standing } from '../liege';
import type { System } from './system';
import type { Game } from './systems';

/** This season's decree, or null while he has yet to make himself known. */
export const decreeNow = (game: Game): Standing | null => (isOut(game) ? game.liege.decree : null);
/** Whether he is waiting for a yes or a no, which is worth a red dot. If the week ends first, it is a no. */
export const mustAnswer = (game: Game): boolean => decreeNow(game)?.answer === null;
export const answerLiege = (game: Game, answer: Answer): ReturnType<typeof answerDecree<Game>> => answerDecree(game, answer);

export const liege: System<Game, 'liege'> = {
  id: 'liege',
  fresh: (house) => startLiege(house),
  check: checkLiege,
  steps: liegeSteps<Game>(),
  screens: [{
    id: 'liege', label: 'Liege', place: 'inside', hello: 'liege', load: () => import('../ui/screens/liege'),
    post: (game) => { const decree = decreeNow(game); return decree && { from: 'Your liege', note: DECREES[decree.id].title, waiting: mustAnswer(game) }; },
  }],
};
