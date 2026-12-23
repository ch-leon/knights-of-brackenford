// src/knights/game/keep.ts — the keep's rooms in the game. competitions.ts asks it who is home early and who is in disguise.
import { addRoom, checkKeep, hosted, keepSteps, newKeep, pullDown, type Rode, type RoomId } from '../keep';
import { isOpen } from './opening';
import { hasSaid } from './steward';
import type { System } from './system';
import type { Game } from './systems';

/** What the house finished this week, with its best place in each. Your own tourney doesn't count: you bought the cup. */
function rodeThisWeek({ house, competitions: { calendar, finished } }: Game): Rode[] {
  return finished.filter((f) => f.week === house.week && f.finishes.length).flatMap((f) => {
    const offer = calendar.find((o) => o.id === f.id);
    return offer && !offer.hosted ? [{ competition: offer.competition, place: Math.min(...f.finishes.map((k) => k.place)) }] : [];
  });
}

/** Put your own Quarter-Day on the calendar, or take it off, to match the rooms. */
function invited(game: Game): Game {
  const calendar = hosted(game.keep, game.house, game.competitions.calendar);
  return calendar === game.competitions.calendar ? game : { ...game, competitions: { ...game.competitions, calendar } };
}

type Done = { ok: true; game: Game } | { ok: false; message: string };
const settled = (done: Done): Done => (done.ok ? { ok: true, game: invited(done.game) } : done);
export const buildRoom = (game: Game, id: RoomId): Done => settled(addRoom(game, id));
export const pullDownRoom = (game: Game, id: RoomId): Done => settled(pullDown(game, id));

export const keep: System<Game, 'keep'> = {
  id: 'keep',
  fresh: newKeep,
  check: checkKeep,
  steps: keepSteps<Game>(rodeThisWeek),
  morning: invited,
  screens: [{ id: 'keep', label: 'Rooms', place: 'inside', at: 'keep', when: (game) => isOpen(game, 'rooms'), hello: 'rooms',
    notice: (game) => (isOpen(game, 'rooms') && !hasSaid(game, 'rooms') ? 'Four empty rooms' : null), load: () => import('../ui/screens/keep') }],
};
