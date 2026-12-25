// src/knights/game/keepsakes.ts — the prizes that have moved into the village, and the week each was last won.
// This season's are read from the results, so a goose is home the moment it is won. Mornings write them down,
// because the results are cleared at the end of a season.
import { turnOf } from '../house';
import { homecomingOf, KEEPSAKES, offQuesting, offTo, PRIZE_OF, questHomecoming, type Homecoming, type KeepsakeId } from '../homecoming';
import { textOf, type Competition } from '../tourney';
import { offerIn, type Finished } from './competitions';
import { homeThisWeek } from './quests';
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

/** How your knights come home from this one, or null if they slip in quietly, as anybody would who has lost a horse. */
export function comingHome(game: Game, f: Finished): Homecoming | null {
  const offer = offerIn(game, f.id);
  return offer && !f.mourns ? homecomingOf(offer.competition, f) : null;
}

/** One outing or return, and a name for it that no other has. `next` is set when they are off to a competition, which opens once they are gone. */
export interface Ride { key: string; party: Homecoming; next?: 'contest'; competition?: Competition }
/** Everybody who has come home lately or is on the way out. The village shows each once. */
export function ridesIn(game: Game): Ride[] {
  const { competitions: { finished, running }, quests, house } = game, turn = turnOf(house);
  const back = finished.flatMap((f): Ride[] => {
    const party = comingHome(game, f);
    if (!party) return [];
    const competition = game.competitions.ridden.find((c) => c.offer.id === f.id);
    return [{ key: `home/${f.id}`, party, ...(competition ? { competition } : {}) }];
  });
  return [
    ...homeThisWeek(game).map((n): Ride => ({ key: `quest/${turn}/${n.questId}`, party: questHomecoming(n, turn) })), ...back,
    ...quests.out.map((trip): Ride => ({ key: `out/${trip.offer.id}`, party: offQuesting(trip) })),
    // Nobody rides out to a tourney in their own yard.
    ...(running && !running.offer.hosted ? [{ key: `out/${running.offer.id}`, party: offTo(textOf(running.offer).title, running.mine), next: 'contest' as const, competition: running }] : []),
  ];
}

export const keepsakes: System<Game, 'keepsakes'> = {
  id: 'keepsakes',
  fresh: () => ({ won: {} }),
  // A prize this version doesn't know is left alone: it may be from a newer one.
  check: (v) => (isRecord(v) && isRecord(v.won) ? (Object.values(v.won).every((t) => Number.isInteger(t) && (t as number) >= 1) ? null : 'a prize was won in no known week') : 'no list of prizes'),
  morning: (game) => { const won = keepsakesIn(game); return KEEPSAKES.every((k) => won[k] === game.keepsakes.won[k]) ? game : { ...game, keepsakes: { won } }; },
};
