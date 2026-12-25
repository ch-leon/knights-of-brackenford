// src/knights/ui/rivalFortunes.ts — how each rival house is doing, on the Rivals page: who runs it, whether its riders are better or
// worse than the others', what it is after, and who has come and gone this season.
import { HOUSES } from '../../art/knights';
import { el } from '../../ui/dom';
import { ordinal } from '../../utils/ordinal';
import type { Game, HousePage } from '../game';
import { rivalsOf } from '../game';
import { turnOf } from '../house';
import { billOf, gotText, PLAN_WORDS, purseWord, standings, tellMove } from '../houses';
import { NEIGHBOURS } from '../neighbours';
import type { Rival } from '../tourney';
import type { RivalPart } from './rivalParts';

/** Moves shown for a house: the latest this many, this season's only. */
const SHOWN = 3;

/** "The third best riders of the seven, up from fifth." */
export function standingText(place: number, began: number): string {
  const now = place === 1 ? 'The best riders of the seven' : place === 7 ? 'The worst riders of the seven' : `The ${ordinal(place)} best riders of the seven`;
  return `${now}${place === began ? '' : `, ${place < began ? 'up' : 'down'} from ${ordinal(began)} when the season began`}.`;
}

/** Everything there is to say about how a house is doing. */
export function fortunesOf(game: Game, { house }: Pick<HousePage, 'house'>): { lord: string; standing: string; wants: string; news: string[]; got: string | null } {
  const all = rivalsOf(game), h = all.find((o) => o.house === house)!, books = game.houses.books[house]!, now = turnOf(game.house), began = now - game.house.week + 1;
  // The Crier has news of the last week of a season on the first morning of the next, so that counts as this one's.
  const news = game.houses.moves.filter((m) => m.turn >= began - 1 && m.what !== 'plan' && m.what !== 'strongest' && (m.house === house || (m.from === house && (m.what === 'sold' || m.what === 'free'))));
  return {
    got: gotText(books.gear.got.filter((g) => g.turn >= began - 1).slice(-SHOWN), 'New in their armoury'),
    lord: `${NEIGHBOURS[h.style].name} runs it.`, standing: standingText(standings(all)[house]!, books.began),
    wants: `${PLAN_WORDS[books.plan]}. ${purseWord(books.purse / Math.max(1, billOf(h)))}.`,
    news: news.slice(-SHOWN).reverse().map((m) => tellMove(m, all.find((o) => o.house === m.house)!.style, game.house.seed)),
  };
}
/** What there is to say about one rider: that they used to be yours, or that they may be on the move soon. */
export function riderNote(game: Game, { id, yours, house }: Pick<Rival, 'id' | 'yours' | 'house'>): string | null {
  if (yours) return `Used to ride for you: ${yours.record.won} wins from ${yours.record.ridden} jousts.`;
  return game.houses.until[id] === game.house.season ? `Their contract with ${HOUSES[house].name} is up this season.` : null;
}

export const fortunes: RivalPart = {
  house: (game, page) => {
    const { lord, standing, wants, news, got } = fortunesOf(game, page);
    return el('div', { class: 'kh-fortunes' }, el('p', { text: `${lord} ${standing}` }), el('p', { text: wants }), ...(got ? [el('p', { text: got })] : []), ...(news.length ? [el('h3', { text: 'Comings and goings' }), el('ul', {}, ...news.map((text) => el('li', { text })))] : []));
  },
  rider: (game, rider) => { const note = riderNote(game, rider); return note === null ? null : el('p', { class: 'kn-soft', text: note }); },
};
