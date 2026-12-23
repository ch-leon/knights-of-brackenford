// src/knights/keep/tuning.ts — every number in the keep, and what moving it does.
//
// The prices are set by tests/knights/houseBots.ts, so that a house which has finished its town still has
// something to save for. Each room changes a rule. If you want to add one that gives "+2 to something", don't.
import type { RoomId } from './content';

export const KEEP = {
  /** Doors with nothing behind them. Fewer than half the rooms fit, so two houses end up different. */
  spaces: 4,
  /** The first room costs its price, the second this much of the price more, and so on for every room ever put in. Changing your mind is never cheaper. */
  dearer: 1.5,
  /** Great hall: experience for everyone when the house wins something. 10 is a point in a stat. */
  supperXp: 10,
  /** Bath house: the most weeks anybody misses. */
  bathWeeks: 1,
  /** Library: how far a stat that has reached its ceiling can go on, each season. */
  chapter: 3,
  /** Trophy room: how many times over the first win of each kind pays its renown. */
  cupRenown: 3,
  /** Guest wing: the week your own Quarter-Day is held. Between the other two. */
  hostWeek: 6,
} as const;

export const ROOM_COSTS: Readonly<Record<RoomId, number>> = {
  hall: 550, maps: 900, guests: 700, cheese: 400, baths: 350, trophies: 400, library: 700, costumes: 450, press: 450, pages: 400,
};
