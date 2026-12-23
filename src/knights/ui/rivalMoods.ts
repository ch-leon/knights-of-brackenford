// src/knights/ui/rivalMoods.ts — how each rival feels about you, on the Rivals page: worn on their face,
// under whatever hat they have on this week, and said in words. The entry screen says it in the same words.
import { inTemper } from '../../art/knights';
import type { Temper } from '../../art/knights/people/face';
import { el } from '../../ui/dom';
import { asSeen, type Game } from '../game';
import { temperOf } from '../rivals';
import type { Rival } from '../tourney';
import type { RivalPart } from './rivalParts';

export const MOOD_WORDS: Readonly<Record<Temper, string>> = {
  bruised: 'Still bandaged from last time',
  smug: 'Smug about it',
  nervous: 'Goes quiet when you walk past',
  furious: 'Furious, and has told everybody',
};

/** How they would look if you met them this week. Any competition will do for asking, except the Stranger's. */
const today = ({ rivals, house: { season, week } }: Game, rider: Rival): Temper | null => temperOf(rivals, { competition: 'goose', season, week }, rider);

export const moods: RivalPart = {
  look: (game, rider) => inTemper(asSeen(game, rider), today(game, rider)),
  rider: (game, rider) => { const mood = today(game, rider); return mood && el('p', { class: 'kn-soft', text: `${MOOD_WORDS[mood]}.` }); },
};
