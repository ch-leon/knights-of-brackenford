// src/knights/captain/words.ts — everything said about the captain and who looks up to whom. {a} looks up to {b}.
import type { WhyUp } from './types';

/** In the news, the week it starts. */
export const STARTS: Readonly<Record<WhyUp, string>> = {
  taught: '{a} looks up to {b}, who taught them everything they know. It shows.',
  friend: '{a} looks up to {b}, and has started standing the same way.',
  best: '{a} looks up to {b}, and has asked what {b} has for breakfast.',
};
/** In the news, when a quarrel ends it. */
export const OVER_IT = '{a} doesn’t look up to {b} any more. They are Not Speaking, and {a} has gone back to the old breakfast.';
/** On a knight's card, after "Looks up to Torra". */
export const BECAUSE_OF: Readonly<Record<WhyUp, string>> = { taught: 'who taught them', friend: 'their friend', best: 'the best of their class here' };
