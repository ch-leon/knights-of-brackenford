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
  melee: 'Everybody in, on foot. Guard the flag, mind your toes.',
  castle: 'It took a month to build. Try to leave some of it.',
  knights: 'They get better if you leave them at home. So would I.',
  tired: 'Riding every week wears them to a nub. There are others, you know.',
  ready: 'You choose what they wear now. I only choose what they complain about.',
  odd: 'No horses, no lances, and somehow we still need the bandages.',
  bigDay: 'Eight riders, one cup. Wear something clean.',
  hurt: 'Bed rest. Try not to look jealous.',
  quests: 'People with problems. They have heard we are cheap.',
  hiring: 'Five strangers at the gate, all free to start today. Ask yourself why.',
  oaths: 'Some of them want it in writing now. Read the small print. It is about geese.',
  poor: 'Steady. Knights get funny when the purse is empty.',
  host: 'Strangers. On the lawn. Paying, you say? Which way should they park?',
  hostDay: "Our own do. If one of ours wins, look surprised.",
  pip: 'Your funeral. Not Pip\u2019s, Pip bounces.',
  post: 'Letters. The neighbours have learnt our address. I blame the goose.',
  court: 'There are people to see you. I have told them to form a queue. The goose is first.',
  land: 'Your land. The families are the ones waving. Some of them mean it.',
  liege: 'His lordship has had an idea. Sit down before you read it.',
  rooms: 'Four empty rooms. I kept them empty on purpose. It took years.',
  banner: "Paint's cheap. It's the laughing you pay for.",
  lodger: 'There\u2019s something at the gate. It says it was invited. It wasn\u2019t.',
  feast: 'Eight chairs. Sit the wrong two together and I\u2019ll need the big mop.',
  contract: 'Contracts. They end. People do too, but with less paperwork.',
  retiring: 'They all go home in the end. Some of them even take their boots.',
  armoury: 'All of it is ours. Nobody is to lick the lances. They know who they are.',
  dealer: 'Check the teeth, check your purse, then check he isn’t selling us our own horse.',
  season: 'A whole year, and the keep is still standing. I had money on it.',
} as const;
export type LineId = keyof typeof LINES;

export interface StewardState { said: readonly string[] }

export const hasSaid = (game: Pick<Game, 'steward'>, id: LineId): boolean => game.steward.said.includes(id);
/** The line, if it hasn't been said in this house, and the game with it said. */
export function hear(game: Game, id: LineId): { game: Game; text: string } | null {
  const { said } = game.steward;
  return hasSaid(game, id) ? null : { text: LINES[id], game: { ...game, steward: { said: [...said, id] } } };
}

export const steward: System<Game, 'steward'> = {
  id: 'steward',
  fresh: () => ({ said: [] }),
  check: (v) => (isRecord(v) ? firstProblem([Array.isArray(v.said) && v.said.every((s) => typeof s === 'string'), 'said is not a list']) : 'not an object'),
};
