// src/knights/tourney/legs.ts — tired legs. Riding every week wears a rider out, and only weeks at home put
// it right. How tired somebody is is a number from 0; what anybody sees, and what it does, is one of four words.
// Yours and the rivals' are the same: whoever keeps the numbers keeps one map of rider to number.
import type { StatId } from '../../art/knights/roster';
import { isPassing } from './field';
import { sportOf, type SportId } from './sports';
import { numbersOf } from './offer';
import { TOURNEY_TUNING } from './tuning';
import type { Competition, Entrant } from './types';

const T = TOURNEY_TUNING.legs;

export const LEGS = ['fresh', 'fine', 'tired', 'spent'] as const;
export type Legs = (typeof LEGS)[number];
/** How tired each rider is. Anybody missing is as fresh as can be. */
export type Weariness = Readonly<Record<string, number>>;

export const legsFor = (tiredness = 0): Legs => (tiredness >= T.from.spent ? 'spent' : tiredness >= T.from.tired ? 'tired' : tiredness >= T.from.fine ? 'fine' : 'fresh');
/** Points off every stat in a competition. */
export const legsCost = (legs: Legs = 'fresh'): number => T.off[legs];
/** What to multiply the chance of being hurt by. */
export const legsHurt = (legs?: Legs): number => (legs === 'spent' ? T.spentHurt : 1);

/** A rider as they will ride today. Do this once, after the entry desk has judged them on what they can do rested. */
export function onTheirLegs<E extends Entrant>(e: E): E {
  const off = legsCost(e.legs);
  return off ? { ...e, stats: Object.fromEntries(Object.entries(e.stats).map(([s, n]) => [s, Math.max(1, n - off)])) as Record<StatId, number> } : e;
}

/** What a day at this sport takes out of a rider. */
export const tiringOf = (sport: SportId = 'joust'): number => (T.hard.includes(sport) ? T.ride : T.odd);
export const tireBy = (tiredness = 0, by: number): number => Math.min(T.most, tiredness + by);
/** After one week at home. */
export const restedBy = (tiredness = 0, age = 0): number => Math.max(0, tiredness - (age > T.older.than ? T.older.rest : T.rest));

/** Everybody who really rode in a finished competition is more tired for it. Whoever was still in the queue for the bridge is not. */
export function tireFrom(all: Weariness, c: Competition): Weariness {
  const numbers = numbersOf(c.offer), by = tiringOf(numbers.sport), everyone = sportOf(numbers).kind === 'field';
  const rode = c.entrants.filter(({ id }) => (c.mine.includes(id) || !isPassing({ id })) && (everyone || c.bouts.some((b) => b.left === id || b.right === id)));
  return { ...all, ...Object.fromEntries(rode.map(({ id }) => [id, tireBy(all[id], by)])) };
}

/** Weeks at home until they are no worse than this. */
export function weeksUntil(legs: 'fresh' | 'fine', tiredness = 0, age?: number): number {
  let weeks = 0;
  for (let n = tiredness; LEGS.indexOf(legsFor(n)) > LEGS.indexOf(legs); n = restedBy(n, age)) weeks++;
  return weeks;
}
