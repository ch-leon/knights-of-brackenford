// src/knights/loyalty/words.ts — everything said about loyalty and what knights want. {name} is the knight, and they are always "they".
import type { AmbitionId, LoyaltyWord } from './types';

export const LOYALTY_NAMES: Readonly<Record<LoyaltyWord, string>> = { devoted: 'Devoted', loyal: 'Loyal', content: 'Content', restless: 'Restless', leaving: 'Leaving' };
/** What it means today. Say only what the game really does. */
export const MEANS: Readonly<Record<LoyaltyWord, string>> = {
  devoted: '{name} would follow you into a bog, and signs again for a tenth less.',
  loyal: '{name} is glad to be here, and signs again for a fair wage.',
  content: '{name} is happy enough. Has not unpacked the good boots.',
  restless: '{name} trains a quarter slower, and wants a quarter more to sign again.',
  leaving: '{name} trains a quarter slower, and won\u2019t sign again. Their bag is packed.',
};
/** For the week's news, the day it gets this bad. */
export const TURNED: Readonly<Partial<Record<LoyaltyWord, string>>> = {
  restless: '{name} is Restless now, and trains a quarter slower. Ask them why.',
  leaving: '{name} has had enough of this house, and has packed a bag. Ask them why.',
};

export interface AmbitionWords {
  /** After "Wants most:". */
  short: string;
  /** What gets it for them. */
  how: string;
  /** What counts double until then. */
  double: string;
  /** In the news, the week they get it. */
  got: string;
  /** In the long memory: "Cael won the Grand Tourney, just as they wanted." */
  told: string;
}
export const AMBITIONS: Readonly<Record<AmbitionId, AmbitionWords>> = {
  glory: { short: 'to win the Grand Tourney', how: 'Winning it with you would do it.', double: 'Riding in it, or being left out of it, counts double.',
    got: '{name} has won the Grand Tourney. They have wanted that since they were small enough to ride the dog.', told: 'won the Grand Tourney, just as they wanted' },
  money: { short: 'to be your best paid', how: 'A bigger wage than anybody else here would do it.', double: 'Weeks without wages, and seasons on too little, count double.',
    got: '{name} is your best paid knight. They have told nobody, very loudly.', told: 'became your best paid, just as they wanted' },
  name: { short: 'to make a name for themselves', how: 'Earning a name that sticks would do it.', double: 'Being left out of a main event counts double.',
    got: '{name} goes by a name they earned, and has practised signing it on the furniture.', told: 'earned a name, just as they wanted' },
  company: { short: 'to ride beside a friend', how: 'Sending them to a competition or a quest with a friend would do it.', double: 'Every season they stay counts double.',
    got: '{name} rode out beside a friend. They say it was the best week they have had in armour.', told: 'rode out beside a friend, just as they wanted' },
  captaincy: { short: 'to lead your house', how: 'Making them captain would do it.', double: 'Every season they stay counts double.',
    got: '{name} is your captain, and has already moved a chair.', told: 'became captain, just as they wanted' },
  pupil: { short: 'to teach somebody', how: 'A page of theirs who turns out well would do it.', double: 'Every season they stay counts double.',
    got: '{name} has taught somebody everything they know. It took an afternoon.', told: 'raised a good pupil, just as they wanted' },
};
/** After what they got, in the news. */
export const NEXT = (short: string): string => `Now they want ${short}.`;
