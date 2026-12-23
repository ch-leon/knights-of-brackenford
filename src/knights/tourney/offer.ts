// src/knights/tourney/offer.ts — what one competition on the calendar is called and how it is run. Nearly
// always that is its row in tuning.ts and content.ts. One held at your own place (src/knights/hosting/) is
// run like a row, with a name, a standard and prizes of its own. Ask here, not the tables, whenever there is an offer to hand.
import { COMPETITIONS, type CompetitionText } from './content';
import { COMPETITION_NUMBERS, type CompetitionNumbers } from './tuning';
import type { Offer } from './types';

type Which = Pick<Offer, 'competition' | 'hosted'>;

export function numbersOf({ competition, hosted }: Which): CompetitionNumbers {
  const row = COMPETITION_NUMBERS[competition];
  // One of yours at most, or people talk. They ride free: they live here.
  return hosted ? { ...row, enter: [1, 1], level: hosted.level, prizes: hosted.prizes, fee: 0 } : row;
}
export const textOf = ({ competition, hosted }: Which): CompetitionText => hosted ?? COMPETITIONS[competition];
