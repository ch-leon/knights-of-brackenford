// src/knights/game/keepsakes.ts — the prizes that have moved into the village, and the week each was last won.
// This season's are read from the results, so a goose is home the moment it is won. Mornings write them down,
// because the results are cleared at the end of a season.
import { turnOf } from '../house';
import { homecomingOf, KEEPSAKES, PRIZE_OF, type Homecoming, type KeepsakeId } from '../homecoming';
import { offerIn, type Finished } from './competitions';
import { isRecord, type System } from './system';
import type { Game } from './systems';

/** The turn (weeks since the start) each was last won. */
export type Won = Readonly<Partial<Record<KeepsakeId, number>>>;
export interface KeepsakesState { won: Won }

export function keepsakesIn(game: Game): Won {
  const won: Partial<Record<KeepsakeId, number>> = { ...game.keepsakes.won };
  for (const f of game.competitions.finished) {
    const offer = offerIn(game, f.id), prize = offer && PRIZE_OF[offer.competition];
    if (prize && f.finishes[0]?.place === 1) won[prize] = Math.max(won[prize] ?? 0, turnOf({ season: game.competitions.season, week: f.week }));
  }
  return won;
}

/** Two weeks to a bite, and after four bites there is nothing left but smug hens. */
export const CHEESE_BITES = 4;
/** 0 for a whole cheese, up to CHEESE_BITES when it is gone. */
export const cheeseBites = (won: number, turn: number): number => Math.min(CHEESE_BITES, Math.max(0, Math.floor((turn - won) / 2)));

/** How your knights come home from this one, or null if they slip in quietly. */
export function comingHome(game: Game, f: Finished): Homecoming | null {
  const offer = offerIn(game, f.id);
  return offer ? homecomingOf(offer.competition, f) : null;
}

export const keepsakes: System<Game, 'keepsakes'> = {
  id: 'keepsakes',
  fresh: () => ({ won: {} }),
  // A prize this version doesn't know is left alone: it may be from a newer one.
  check: (v) => (isRecord(v) && isRecord(v.won) ? (Object.values(v.won).every((t) => Number.isInteger(t) && (t as number) >= 1) ? null : 'a prize was won in no known week') : 'no list of prizes'),
  morning: (game) => { const won = keepsakesIn(game); return KEEPSAKES.every((k) => won[k] === game.keepsakes.won[k]) ? game : { ...game, keepsakes: { won } }; },
};
