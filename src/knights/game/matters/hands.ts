// src/knights/game/matters/hands.ts — old knights who would like a cottage: yours, once they have said they are stopping, and a
// rival whose house has done with them. What they do once they have one is in src/knights/game/brings.ts.
import { BRINGS_WORDS, FAMILY_WORDS } from '../../families';
import { knightIn } from '../../house';
import { groundOf, type PlotId } from '../../land';
import { LOYALTY } from '../../loyalty';
import { retiring, saidSo } from '../ageing';
import { keepFor, rodeFor, sendOnRival, takeInRival, wouldMind } from '../brings';
import { freePlots } from '../families';
import { isOpen } from '../opening';
import type { Game } from '../systems';
import { lastCame, no, PRICES, the, wages, yes, type Answer, type Matter } from './matter';

const { hand: W } = BRINGS_WORDS;
/** The plot nobody else would miss most: the last one won. */
const spare = (game: Game): PlotId | undefined => { const free = freePlots(game); return free[free.length - 1]; };
const give = (plot: PlotId): Pick<Answer, 'say'> => ({ say: FAMILY_WORDS.plot(plot) });

export const askCottage: Matter = {
  id: 'askCottage',
  callers(game) {
    if (!isOpen(game, 'court') || !spare(game)) return [];
    // Not on the morning they say they are stopping: that is a conversation of its own.
    const told = new Set(saidSo(game).map((k) => k.id));
    return game.house.knights.filter((k) => retiring(game, k.id) && !told.has(k.id) && k.loyalty.now >= LOYALTY.from.content && !lastCame(game, 'askCottage', k.id)).slice(0, 1).map((k) => ({ who: k.id, pull: 2 }));
  },
  stands: (game, { who }) => spare(game) !== undefined && !!knightIn(game.house, who) && !game.brings.old.some((o) => o.id === who),
  scene(game, { who }) {
    const k = the(game, who), plot = spare(game)!;
    return {
      says: 'When I stop, I\u2019ve nowhere to stop at. A cottage would do. I could shout at the new ones over the fence, which is most of teaching.',
      answers: [
        { ...give(plot), more: W.offer(FAMILY_WORDS.ground(groundOf(plot))), marks: [yes(who)], also: (g) => keepFor(g, the(g, who), plot), then: `${k.name} walks out to look at it, and is still standing there at supper.` },
        { say: 'Take this, and find somewhere by the sea.', crowns: -wages(k, PRICES.farewell), marks: [yes(who)], then: `${k.name} has never seen the sea, and suspects it.` },
        { say: 'The land is for people who farm it.', marks: [no(who)], then: `${k.name} says that\u2019s fair, in the voice people use for things that aren\u2019t.` },
      ],
      never: { warning: `${k.name} won\u2019t ask twice.`, then: `${k.name} has stopped looking at the empty plot.` },
    };
  },
};

export const askHand: Matter = {
  id: 'askHand', silly: true, again: 1,
  callers: (game) => (game.brings.loose && spare(game) && isOpen(game, 'court') ? [{ who: 'hobb', pull: 3 }] : []),
  stands: (game) => game.brings.loose !== null && spare(game) !== undefined,
  scene(game) {
    const o = game.brings.loose!, plot = spare(game)!, sore = wouldMind(game, o.id);
    return {
      says: `There\u2019s an old rider in my barley. ${o.name}. ${rodeFor(o)}, and nobody will sign them now. Says they\u2019d teach your lot, for a roof. Hasn\u2019t blinked yet.`,
      answers: [
        { ...give(plot), more: [W.offer(FAMILY_WORDS.ground(groundOf(plot))), ...(sore.length ? [W.sore(sore)] : [])].join('. '), also: (g) => takeInRival(g, plot), then: `${o.name} looks the place over, finds four things wrong with it, and starts on the first.` },
        { say: 'Not here. We\u2019ve been hit by them enough.', more: 'They ride on, and nobody asks again', also: sendOnRival, then: `${o.name} nods, and rides off very upright. Hobb says it was the best-kept horse he ever saw in barley.` },
      ],
      never: { warning: `${o.name} will ride on.`, then: `${o.name} waited by the barley all week, and then didn\u2019t.`, also: sendOnRival },
    };
  },
};
