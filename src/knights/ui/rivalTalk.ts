// src/knights/ui/rivalTalk.ts — before a joust with somebody you know: how it has gone between you, and what
// they have to say about it, with the face they say it with.
import { inTemper } from '../../art/knights';
import { el } from '../../ui/dom';
import { nextJoust, riderIn, talkBefore, type Game } from '../game';
import { recordOf } from '../rivals';
import { isStranger } from '../tourney';
import { face } from './faces';
import { change } from './parts';

/** What to put above the Ride button, or null if you have never met whoever is next. */
export function talkCard(game: Game): HTMLElement | null {
  const c = game.competitions.running, talk = talkBefore(game);
  if (!c || !talk) return null;
  const them = riderIn(game, c, nextJoust(c)!.right);
  if (!isStranger(them) && !recordOf(game.rivals, them.id).met) return null;
  return el('section', { class: 'kn-card kn-paper kh-who kh-talk' }, face(talk.temper ? inTemper(them, talk.temper) : them, them.house, 72),
    el('div', {}, el('h2', { text: talk.taunt }), el('p', { text: talk.record }), ...(talk.riding ? [el('p', { class: 'kn-soft', text: talk.riding.text })] : []),
      ...(talk.renown ? [el('p', {}, el('span', { text: 'Win, and that is the end of it: ' }), change(talk.renown, 'renown'))] : [])));
}
