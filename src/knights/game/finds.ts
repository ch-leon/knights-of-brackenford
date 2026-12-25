// src/knights/game/finds.ts — what quests bring home for the armoury. The things themselves are in src/knights/armoury/finds.ts.
import { bringIn, FINDS, priceOf, theFind, type FindId } from '../armoury';
import { ARMOURY_TUNING } from '../armoury/tuning';
import { change, note, turnOf } from '../house';
import type { GearFind } from '../quests';
import type { Game } from './systems';

/** What the house is paid for finding something it has already. There is only one of each, so what they found was a copy. */
export const copyWorth = (find: FindId): number => Math.floor(priceOf(FINDS[find].slot, FINDS[find].kind) * ARMOURY_TUNING.sellsFor);
/** What this quest would pay in place of its find, or null if the house hasn't got one. */
export const alreadyHas = ({ armoury }: Pick<Game, 'armoury'>, { find }: GearFind): number | null => (theFind(armoury, find) ? copyWorth(find) : null);

/** They came home with it. */
export function bringHome(game: Game, { find, name }: GearFind, finder: { id: string; name: string }): Game {
  const paid = alreadyHas(game, { find, name } as GearFind), knightId = finder.id;
  if (paid !== null) return { ...game, house: note(change(game.house, { crowns: paid }, `Sold: a copy of ${name}`), { what: 'news', knightId, text: `${finder.name} came home with ${name}. You have it already, so somebody has been making copies.` }) };
  return { ...game, armoury: bringIn(game.armoury, find, { by: finder.id, name: finder.name, turn: turnOf(game.house) }), house: note(game.house, { what: 'news', knightId, text: `${finder.name} brought home ${name}. It’s in the armoury.` }) };
}
