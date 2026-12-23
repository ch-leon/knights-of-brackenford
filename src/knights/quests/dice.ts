// src/knights/quests/dice.ts — a fresh set of dice for each thing decided, so one choice never
// reshuffles another. The same seed, week and quest always throw the same numbers.
import { makeRng, type Rng } from '../../utils/rng';

export function diceFor(seed: number, week: number, what: string): Rng {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(week + 1, 0xc2b2ae35);
  for (let i = 0; i < what.length; i++) h = Math.imul(h ^ what.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return makeRng(h ^ (h >>> 13));
}
