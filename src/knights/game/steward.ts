// src/knights/game/steward.ts — Odwin Grudge, who ran the keep before you came and expects to be running it
// after. One line the first time something new turns up, and each is said once to a house.
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

/** 90 characters at most. Every screen must still make sense with the line missed. */
export const LINES = {
  village: 'Four knights, one field, and a keep that only leaks when it rains.',
  building: "Put it by the pell yard. They work harder when somebody's watching.",
  notice: 'A joust over a goose. The glamour never stops.',
  rider: "Torra's the sensible choice. Pip has asked eleven times.",
  tell: 'Watch the other one. They mostly give it away. Mostly.',
  bluff: 'I said mostly.',
  gooseWon: "Hm. Good. Don't let it go to your head, it's a goose.",
  gooseLost: "Fifteen crowns and all your teeth. I've seen worse Tuesdays.",
  week: "That's a week. We get twelve, and the big one is the last.",
  wages: "Wages. They want them every week. I've asked.",
  calendar: 'Two things on, four knights. You do the sums.',
  knockout: "Win and you go again. That's the catch.",
  knights: 'They get better if you leave them at home. So would I.',
  odd: 'No horses, no lances, and somehow we still need the bandages.',
  bigDay: 'Eight riders, one cup. Wear something clean.',
  hurt: 'Bed rest. Try not to look jealous.',
  poor: 'Steady. Knights get funny when the purse is empty.',
  host: 'Strangers. On the lawn. Paying, you say? Which way should they park?',
  hostDay: "Our own do. If one of ours wins, look surprised.",
  pip: 'Your funeral. Not Pip\u2019s, Pip bounces.',
  rooms: 'Four empty rooms. I kept them empty on purpose. It took years.',
  season: 'A whole year, and the keep is still standing. I had money on it.',
} as const;
export type LineId = keyof typeof LINES;

export interface StewardState { said: readonly string[] }

/** The line, if it hasn't been said in this house, and the game with it said. */
export function hear(game: Game, id: LineId): { game: Game; text: string } | null {
  const { said } = game.steward;
  return said.includes(id) ? null : { text: LINES[id], game: { ...game, steward: { said: [...said, id] } } };
}

export const steward: System<Game, 'steward'> = {
  id: 'steward',
  fresh: () => ({ said: [] }),
  check: (v) => (isRecord(v) ? firstProblem([Array.isArray(v.said) && v.said.every((s) => typeof s === 'string'), 'said is not a list']) : 'not an object'),
};
