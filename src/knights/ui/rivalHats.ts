// src/knights/ui/rivalHats.ts — hats on the Rivals page: each rival in whatever is on their head today, and whose it is.
import { el } from '../../ui/dom';
import { asSeen, type Game } from '../game';
import { knightIn } from '../house';
import { HAT_NAMES } from '../rivals';
import type { Rival } from '../tourney';
import type { RivalPart } from './rivalParts';

/** Every hat between this rival and your knights, one line each. */
export const hatLines = ({ hats, house }: Game, { id }: Pick<Rival, 'id'>): string[] => hats.taken.flatMap(({ hat, owner, by }) => {
  const mine = knightIn(house, owner === id ? by : by === id ? owner : ''), name = HAT_NAMES[hat.headgear];
  return !mine ? [] : owner === id ? [`${mine.name} has their ${name}, and wears it everywhere.`] : [`Wearing ${mine.name}’s ${name}. Beat them to get it back.`];
});

export const hats: RivalPart = {
  look: asSeen,
  rider: (game, rider) => { const lines = hatLines(game, rider); return lines.length ? el('p', { text: lines.join(' ') }) : null; },
};
