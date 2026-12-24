// src/knights/game/matters/captain.ts — somebody whose hero has left the house, and who would like to go too.
import { letGo, atHome } from '../../house';
import { LOYALTY } from '../../loyalty';
import type { Fact } from '../../memory';
import type { Game } from '../systems';
import { doneTo, ignored, isFresh, no, oneOf, PRICES, the, wages, yes, type Caller, type Matter } from './matter';

const lost = (game: Game, id: string): Fact | undefined => doneTo(game, 'follow', id, 'heroLeft').filter((f) => isFresh(game, f)).pop();

/** Loyal knights stay and miss them. Anybody less sure of you asks. */
export const follow: Matter = {
  id: 'follow', again: 1,
  callers: (game) => atHome(game.house).flatMap((k): Caller[] => (k.loyalty.now < LOYALTY.from.loyal && lost(game, k.id) && letGo(game.house, k.id).ok ? [{ who: k.id, pull: 4 }] : [])),
  scene(game, { who }) {
    const k = the(game, who), after = lost({ ...game, court: { ...game.court, came: {} } }, who)?.by.people ?? [], hero = game.memory.names[after[0] ?? ''] ?? 'My old teacher';
    return {
      says: oneOf(game, `${hero} has gone, and I keep saving them a seat. Yesterday I passed the salt to nobody. I\u2019d like to go after them.`,
        `I came here to be like ${hero}. Now I\u2019d have to do it from memory. Could I go too?`),
      answers: [
        { say: 'Stay, and I\u2019ll make it worth your while.', crowns: -wages(k, PRICES.stay), marks: [yes(who)], then: `${k.name} stays, and has moved into the empty seat. It is a better seat.` },
        { say: 'Go on, then. Mind the bridge.', leaves: { who, after }, then: `${k.name} is over the hill before you have finished waving. They left you the salt.` },
        { say: `I need you here.`, marks: [no(who)], then: `${k.name} unpacks one sock at a time, so that you can hear it.` },
      ],
      never: { warning: `${k.name} will take it as a no.`, then: `${k.name} is still here, but has started facing the road at meals.`, marks: [ignored(who)] },
    };
  },
};
