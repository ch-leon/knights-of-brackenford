// src/knights/promises — what you can promise a knight: the six promises, their numbers and their words. No drawing and no saving. Making,
// keeping and breaking one in the house game is src/knights/game/promises.ts. Oaths, which strangers ask for, are in src/knights/people/.
import { PROMISE_IDS, type GivenWord } from './types';

export { KINDS, PROMISES, type Kind } from './tuning';
export * from './types';
export { fillPromise, PROMISE_TEXT, PROMISE_WORDS, type PromiseWords } from './words';

export function isGivenWord(v: unknown): v is GivenWord {
  if (v === null || typeof v !== 'object') return false;
  const { id, since, until } = v as Record<string, unknown>;
  return PROMISE_IDS.some((p) => p === id) && Number.isInteger(since) && Number.isInteger(until);
}
