// src/match/joust/dice.ts — the dice for one pass. They come from the seed and the pass number and
// nothing else, so a reload gives the same tell and the same pass.
import { makeRng } from '../../utils/rng';
import type { Side } from './types';

export interface PassDice {
  /** Each rider's own call, if nobody makes it for them. */
  own: Readonly<Record<Side, number>>;
  lance: Readonly<Record<Side, number>>;
  coin: number;
  /** Whether each rider's tell is true. */
  tell: Readonly<Record<Side, number>>;
  /** Which words the tell is put in. */
  words: Readonly<Record<Side, number>>;
  /** Whether each rider's lance gets there first, for a lance that can. */
  first: Readonly<Record<Side, number>>;
}

/** Always thrown in this order. New dice go on the end, so old seeds keep their lances. */
export function diceFor(seed: number, pass: number): PassDice {
  const { next } = makeRng(Math.imul(seed ^ Math.imul(pass, 0x9e3779b1), 0x85ebca6b)), pair = (): Record<Side, number> => ({ left: next(), right: next() });
  return { own: pair(), lance: pair(), coin: next(), tell: pair(), words: pair(), first: pair() };
}
