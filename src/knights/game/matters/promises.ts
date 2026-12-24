// src/knights/game/matters/promises.ts — a knight who wants your word on something. The six promises are in src/knights/promises/.
import { atHome, overallOf, turnOf, type HouseKnight } from '../../house';
import { isRestless } from '../../loyalty';
import { learns } from '../../people';
import { KINDS, PROMISES, type PromiseId } from '../../promises';
import { promisesFor, promiseTerms } from '../promises';
import type { Game } from '../systems';
import { ignored, lastCame, no, PRICES, the, wages, yes, type Caller, type Matter } from './matter';

/** What they would ask you to promise: something about what they want most, or whatever they have reason to worry about. */
function wantsWord(game: Game, k: HouseKnight): PromiseId | null {
  const can = promisesFor(game, k.id), rivals = [...game.house.knights.filter((o) => o.id !== k.id).map((o) => ({ order: o.order, overall: overallOf(o) })), ...game.hiring.candidates.map((c) => c.recruit)];
  const own = can.find((id) => KINDS[id].for === k.loyalty.wants);
  if (own) return own;
  if (can.includes('stay') && isRestless(k.loyalty)) return 'stay';
  if (can.includes('place') && rivals.some((o) => o.order === k.order && o.overall > overallOf(k))) return 'place';
  return can.includes('raise') && !learns(k.age) ? 'raise' : null;
}

export const askWord: Matter = {
  id: 'askWord',
  callers: (game) => atHome(game.house).flatMap((k): Caller[] => (turnOf(game.house) - (lastCame(game, 'askWord', k.id) || -PROMISES.again) >= PROMISES.again && wantsWord(game, k) ? [{ who: k.id, pull: isRestless(k.loyalty) ? 1.8 : 0.9 }] : [])),
  scene(game, { who }) {
    // Your last promise may have gone to somebody else since they came. The answer is still there, with the reason it can't be given.
    const k = the(game, who), id = wantsWord(game, k) ?? 'stay', { says, rule, asks } = promiseTerms(game, k, id);
    return {
      says: asks,
      answers: [
        { say: `${says}. You have my word.`, more: rule.replace(/\.$/, ''), promise: id, then: `${k.name} spits in one hand and shakes yours with it. That makes it official, and damp.` },
        { say: 'I won\u2019t promise it. But have this.', crowns: -wages(k, PRICES.sweetener), marks: [yes(who)], then: `${k.name} would rather have had the promise, but takes the money while thinking about it.` },
        { say: 'I don\u2019t make promises I might not keep.', marks: [no(who)], then: `${k.name} says that is very honest of you. ${k.name} doesn\u2019t say it nicely.` },
      ],
      never: { warning: `${k.name} will take it as a no.`, then: `${k.name} has stopped waiting for your word, and has asked the horse for its.`, marks: [ignored(who)] },
    };
  },
};
