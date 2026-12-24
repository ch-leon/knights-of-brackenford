// src/knights/house/habits.ts — traits that need the whole house to work out: who is taught, and who is still in bed.
import { loyaltyTraining } from '../loyalty';
import { FUSSED_OVER, mendsOthers, missesChance, teachingHabit, trainingHabit } from '../people/habits';
import { sulking } from '../people/oaths';
import { diceFor } from '../quests/dice';
import { atHome, knightIn, turnOf } from './house';
import type { HouseKnight, HouseState } from './types';

/** The youngest in the house, for a Mother Hen to fuss over. A knight whose age nobody knows is never one of them. */
export function fussedOver(h: HouseState): HouseKnight[] {
  return h.knights.filter((k) => k.age !== undefined && teachingHabit(k.traits) === 1).sort((a, b) => a.age! - b.age!).slice(0, FUSSED_OVER);
}

/** Did they sleep through this week's training? The same answer all week. */
export function overslept(h: HouseState, id: string): boolean {
  const chance = missesChance(knightIn(h, id)?.traits);
  return chance > 0 && diceFor(h.seed, turnOf(h), `lie-in:${id}`).next() < chance;
}

/** What to multiply this knight's training by this week: 1 for most, more for a quick learner, less for somebody restless, 0 for one still in bed, or sulking over a broken oath. */
export function trainingRate(h: HouseState, id: string): number {
  const k = knightIn(h, id);
  if (!k || overslept(h, id) || sulking(k, turnOf(h))) return 0;
  const taught = fussedOver(h).includes(k) ? Math.max(1, ...atHome(h).map((o) => teachingHabit(o.traits))) : 1;
  return trainingHabit(k.traits) * taught * loyaltyTraining(k.loyalty);
}

/** Whoever is fit, at home and has Healing Hands. Two of them are no quicker than one. */
export const healer = (h: HouseState): HouseKnight | undefined => atHome(h).find((k) => mendsOthers(k.traits));
