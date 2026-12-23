// src/knights/postcard/words.ts — every word on a postcard that isn't the Crier's.
import type { Landing } from '../../art/knights/moments';
import { postcardAlt } from '../../art/knights/quests';

export const PAPER_NAME = 'The Brackenford Crier', GAME_NAME = 'Knights of Brackenford', POST_TOWN = 'Brackenford';
export const PRICE = 'One egg';

const ONTO: Readonly<Record<Landing, string>> = { grass: 'the grass', mud: 'the mud, which two pigs were using', roses: 'the roses', river: 'the river' };
/** What each picture shows, for anyone who can't see it. */
export const ALT = {
  fall: (rider: string, faller: string, into: Landing): string => `${rider} gallops past as ${faller} leaves the horse backwards, on the way to ${ONTO[into]}.`,
  first: (names: string): string => `${names} cheering beside an enormous gold cup, in front of a full crowd.`,
  second: (name: string, winner: string): string => `${name} on the second step, watching ${winner} jump up and down on the first.`,
  quest: postcardAlt,
} as const;

export const weekLine = (season: number, week: number): string => `Season ${season}, week ${week}`;
/** What the file is called once it is saved. Nothing in it about the player. */
export const fileName = (season: number, week: number): string => `brackenford-postcard-s${season}-w${week}.png`;

export const SENT = {
  shared: 'Off it goes.', saved: 'Saved with your downloads.',
  /** Without a way to save it, and with one. */
  failed: 'That wouldn’t send. A screenshot of this page works just as well.', failedHere: 'That wouldn’t send. Save it, and send it yourself.',
  unpainted: 'The painter has gone home. Try again in a moment.',
} as const;
