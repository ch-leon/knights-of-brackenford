// src/knights/game/opening.ts — the order a new house meets things in: one new thing a week
// (docs/knights/first-ten-minutes.md). Anything that joins the game later picks a week of its own here.
import { turnOf } from '../house';
import type { Game } from './systems';

/**
 * The first turn each part of the game is there. Week 1 is the goose, week 4 the Quarter-Day, week 12 the Grand Tourney.
 * The armoury opens in week 4, from its own tuning file, and is the only thing that shares a week with a big day.
 * His lordship and the lodgers choose their own first week, in their own tuning files: 9 and 10. A quest can bring a lodger sooner.
 * A tourney of your own waits for the second season, when there is money for one, and oaths come the week after. The keep's rooms follow, so
 * that the first season has room for the people at the morning court.
 */
export const OPENS = { calendar: 2, knights: 3, quests: 5, hiring: 6, post: 7, court: 8, feast: 11, hosting: 13, oaths: 14, rooms: 15 } as const;
export type Opening = keyof typeof OPENS;

export const isOpen = (game: Pick<Game, 'house'>, what: Opening): boolean => turnOf(game.house) >= OPENS[what];
