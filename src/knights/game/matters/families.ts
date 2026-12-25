// src/knights/game/matters/families.ts — families who come to court: for work, for shelter in the snow, and for land once they
// have worked a season. What each says for itself is in src/knights/families/content.ts.
import { FAMILIES, FAMILIES_TUNING, DOES, FAMILY_WORDS as W, isFamilyId, type Family, type FamilyId, type GoneWhy } from '../../families';
import { knightIn } from '../../house';
import { groundOf, type PlotId } from '../../land';
import { askToWait, comesForShelter, comesForWork, homeOf, minds, plotsFor, settle, settlerIn, takeOnFamily, turnAway, wantsLand, wouldTake } from '../families';
import type { Game } from '../systems';
import { no, yes, type Answer, type Mark, type Matter, type Scene } from './matter';

/** Nobody but a family ever comes about these. */
const idOf = (who: string): FamilyId => { if (!isFamilyId(who)) throw new Error(`No family called ${who}`); return who; };
/** Somebody in the house who is theirs, and will remember it. */
const kin = (game: Game, f: Family, how: (...who: string[]) => Mark): { marks?: Mark[] } => (f.kin && knightIn(game.house, f.kin) ? { marks: [how(f.kin)] } : {});

/** Whoever lives here and would feel it if these went, one sentence each. */
const mind = (game: Game, id: FamilyId): string[] => { const { badly, gladly } = minds(game, id); return W.minds(badly.map((o) => FAMILIES[o]), gladly.map((o) => FAMILIES[o])); };
const goes = (game: Game, id: FamilyId, why: GoneWhy): Pick<Answer, 'more' | 'marks' | 'also' | 'then'> =>
  ({ more: [W.goesTo(wouldTake(game, id)?.lord ?? null), ...mind(game, id)].join('. '), ...kin(game, FAMILIES[id], no), also: (g) => turnAway(g, id, why), then: FAMILIES[id].goes });
const never = (game: Game, id: FamilyId): Scene['never'] => {
  const f = FAMILIES[id], { marks, also } = goes(game, id, 'unheard');
  return { warning: [W.never(f, wouldTake(game, id)?.lord ?? null), ...mind(game, id).map((m) => `${m}.`)].join(' '), then: `${W.up(f.name)} waited all week for an answer.`, ...(marks ? { marks } : {}), also: also! };
};
const give = (game: Game, id: FamilyId, plot: PlotId): Answer => ({ say: W.plot(plot), more: `${W.plotMore(plot, groundOf(plot))}. ${DOES[id]}`, ...kin(game, FAMILIES[id], yes), also: (g) => settle(g, id, plot), then: W.moved(FAMILIES[id], plot) });

export const askWork: Matter = {
  id: 'askWork', silly: true, again: 1,
  callers(game) { const who = comesForWork(game); return who ? [{ who, pull: 1 }] : []; },
  stands: (game, { who }) => isFamilyId(who) && !settlerIn(game, who),
  scene(game, { who }) {
    const id = idOf(who), f = FAMILIES[id];
    return {
      says: f.asks,
      answers: [
        { say: W.work.say, more: `${W.work.more}. With a home: ${DOES[id][0]!.toLowerCase()}${DOES[id].slice(1)}`, ...kin(game, f, yes), also: (g) => takeOnFamily(g, id), then: f.stays },
        { say: W.away, ...goes(game, id, 'refused') },
      ],
      never: never(game, id),
    };
  },
};

export const askShelter: Matter = {
  id: 'askShelter', silly: true, again: 1,
  callers(game) { const who = comesForShelter(game); return who ? [{ who, pull: 2 }] : []; },
  stands: (game, { who }) => isFamilyId(who) && !settlerIn(game, who),
  scene(game, { who }) {
    const id = idOf(who), f = FAMILIES[id], [plot] = plotsFor(game, id), { mercy, shame } = FAMILIES_TUNING, cost = Math.max(shame, -game.house.renown);
    return {
      says: f.asks,
      answers: [
        ...(plot ? [{ ...give(game, id, plot), renown: mercy }] : []),
        { say: W.shelter.say, more: W.shelter.more, renown: mercy, also: (g) => takeOnFamily(g, id), then: f.stays },
        { say: W.away, ...goes(game, id, 'refused'), ...(cost ? { renown: cost } : {}) },
      ],
      never: { ...never(game, id), ...(cost ? { renown: cost } : {}) },
    };
  },
};

export const askPlot: Matter = {
  id: 'askPlot',
  // One a morning. They have packed, so they don't wait for a quiet week.
  callers: (game) => wantsLand(game).slice(0, 1).map(({ id }) => ({ who: id, ends: true })),
  stands: (game, { who }) => isFamilyId(who) && !!settlerIn(game, who) && !homeOf(game, who),
  scene(game, { who }) {
    const id = idOf(who), f = FAMILIES[id], plots = plotsFor(game, id).slice(0, 2);
    return {
      says: f.settles,
      answers: [
        ...plots.map((p) => give(game, id, p)),
        ...(plots.length < 2 ? [{ say: W.wait(f.ground, !plots.length), more: W.waitMore, also: (g: Game) => askToWait(g, id), then: W.waited(f) }] : []),
        { say: W.noPlot, ...goes(game, id, 'noPlot') },
      ],
      never: never(game, id),
    };
  },
};
