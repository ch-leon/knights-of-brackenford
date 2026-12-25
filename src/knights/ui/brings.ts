// src/knights/ui/brings.ts — what somebody on your land does for you, as it is said on their card: today, lately, and what it
// costs you to have them. The rules are src/knights/game/brings.ts, and the words src/knights/families/brings.ts.
import { el } from '../../ui/dom';
import { BRINGS_WORDS as W, DOES, FAMILIES, FAMILY_WORDS, TROUBLE, type FamilyId } from '../families';
import { chooseDrill, drillsNow, homeOf, latelyFrom, lessonsNow, nextTo, rodeFor, roomForFoal, whyNoHelp, type Game, type OldHand } from '../game';
import { atHome, SEASON, turnOf } from '../house';
import { learns } from '../people';
import { picker, toned } from './parts';
import { list, plural } from './words';

/** The last few things they did, newest first. */
function lately(game: Game, who: string): HTMLElement[] {
  const now = turnOf(game.house), all = latelyFrom(game, who).slice(0, 3);
  return all.length ? [el('h3', { text: W.lately }), el('ul', {}, ...all.map((d) => el('li', {}, d.text, ' ', el('small', { text: now - d.turn <= 1 ? 'Last week' : `${plural(now - d.turn, 'week')} ago` }))))] : [];
}

/** What a family does, whether it does it today, and what it has done. `set` is there where the player can change something. */
export function whatTheyDo(game: Game, id: FamilyId, set?: (game: Game) => void): HTMLElement[] {
  const why = whyNoHelp(game, id), trouble = TROUBLE[id], near = homeOf(game, id) ? nextTo(game, id).map((o) => FAMILIES[o].name) : [], { foal } = game.brings;
  return [
    el('h3', { text: W.does }), el('p', {}, why ? el('span', { text: `${DOES[id]}.` }) : toned('good', `${DOES[id]}.`)),
    ...(why ? [el('p', {}, toned('bad', why))] : []),
    ...(id === 'harrow' && foal ? [el('p', { text: W.waiting(foal.horse.name, Math.ceil(foal.born / SEASON.weeks) < game.house.season || !roomForFoal(game)) })] : []),
    ...(id === 'vane' && !why && set ? [drill(game, set)] : []),
    ...(trouble ? [el('p', {}, el('b', { text: `${W.trouble}: ` }), trouble)] : []),
    ...(near.length ? [el('p', {}, el('b', { text: `${W.next}: ` }), `${FAMILY_WORDS.up(list(near))}.`)] : []),
    ...lately(game, id),
  ];
}

/** Whom the Vanes drill. */
function drill(game: Game, set: (game: Game) => void): HTMLElement {
  const young = atHome(game.house).filter((k) => learns(k.age)), { drill: chosen } = game.brings, now = drillsNow(game);
  if (!young.length) return el('p', { class: 'kn-soft', text: W.vaneOld });
  const picks = picker<string>(W.vaneAsk, [{ id: '', label: W.vaneAny }, ...young.map((k) => ({ id: k.id, label: k.name }))], (id) => set(chooseDrill(game, id || null)));
  picks.show(chosen ?? '');
  return el('div', { class: 'kh-drill' }, el('p', {}, W.vaneAsk, ...(now ? [' ', el('small', { text: W.vaneNow(now.name) })] : [])), picks.node);
}

/** An old knight in a cottage. */
export function whatTheyTeach(game: Game, o: OldHand): HTMLElement[] {
  const pupil = lessonsNow(game).find((l) => l.hand.id === o.id)?.pupil;
  return [el('p', { class: 'kn-soft', text: `${rodeFor(o)}. ${W.hand.dues}` }), el('h3', { text: W.does }), el('p', {}, toned('good', W.hand.does)), el('p', { text: pupil ? W.hand.teaching(pupil.name) : W.hand.nobody }), ...lately(game, o.id)];
}
