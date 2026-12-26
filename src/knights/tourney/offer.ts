// src/knights/tourney/offer.ts — what one competition on the calendar is called and how it is run. Nearly
// always that is its row in tuning.ts and content.ts. One held at your own place (src/knights/hosting/) is
// run like a row, with a name, a standard and prizes of its own. Ask here, not the tables, whenever there is an offer to hand.
import { COMPETITIONS, type CompetitionText } from './content';
import { COMPETITION_NUMBERS, TOURNEY_TUNING as T, type CompetitionNumbers } from './tuning';
import type { Offer } from './types';

type Which = Pick<Offer, 'competition' | 'hosted'>;

/** How much higher than its row a competition's level is by this season. */
function harderBy({ competition, season }: Pick<Offer, 'competition' | 'season'>): number {
  return competition === T.harder.never ? 0 : Math.min(T.harder.most, T.harder.each * Math.max(0, season - 1));
}

export function numbersOf(offer: Which & Pick<Offer, 'season'>): CompetitionNumbers {
  const { competition, hosted } = offer, row = COMPETITION_NUMBERS[competition];
  // One of yours at most, or people talk. They ride free: they live here.
  if (hosted) return { ...row, enter: [1, 1], level: hosted.level, prizes: hosted.prizes, fee: 0 };
  return { ...row, level: row.level + harderBy(offer) };
}
export const textOf = ({ competition, hosted }: Which): CompetitionText => hosted ?? COMPETITIONS[competition];
