// src/knights/game/post.ts — the post bag: one button beside the village for everybody who writes to you.
// The neighbours' letters are the page itself, and any other screen joins it with a `post` (system.ts).
import { SCREENS, type Game } from './systems';

export interface PostRow { screen: string; from: string; note: string; waiting: boolean }

/** Whoever else has something in the bag, in the order their systems are listed. */
export const postRows = (game: Game): PostRow[] => SCREENS.flatMap((s) => { const p = s.post?.(game); return p ? [{ screen: s.id, ...p }] : []; });
/** Whether anything in the bag wants an answer. */
export const postWaiting = (game: Game): boolean => game.neighbours.post.length > 0 || postRows(game).some((r) => r.waiting);
