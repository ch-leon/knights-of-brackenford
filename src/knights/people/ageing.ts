// src/knights/people/ageing.ts — what a year does to somebody: yours, a rival, or a stranger at the gate. They learn
// while they are young, hold for a while, then lose a little every season until they hang up their lance.
import type { Look } from '../../art/knights/roster';
import { STAT_IDS, type StatId } from '../../art/knights/roster';
import type { Rng } from '../../utils/rng';
import type { Stats } from './recruit';
import { between } from './roll';
import { AGEING, LOOK_AGES, LOOK_ODDS, STAT_LIMITS } from './tuning';

/** Somebody whose age nobody wrote down is young enough. */
export type Years = 'learning' | 'holding' | 'fading';
export const yearsOf = (age = 0): Years => (age < AGEING.holds ? 'learning' : age < AGEING.fades ? 'holding' : 'fading');
export const learns = (age?: number): boolean => yearsOf(age) === 'learning';

/** How high each stat can really still go: nobody past learning gets any nearer their ceilings. */
export const reachOf = ({ stats, ceilings, age }: { stats: Stats; ceilings: Stats; age?: number }): Stats => (learns(age) ? ceilings : stats);

/** What this birthday takes off each stat, before the limits. Nothing at all until they are fading. */
function fade(age: number, dice: Rng): Partial<Record<StatId, number>> {
  const off: Partial<Record<StatId, number>> = {};
  for (const { from, stats, points } of AGEING.fade) if (age >= from) for (const s of stats) off[s] = between(dice, points);
  return off;
}

/** Grey hair and a few lines, on the birthday they arrive. */
function older(look: Look, age: number, dice: Rng): Look {
  const { face } = look, grey = dice.next() < LOOK_ODDS.grey;
  if (!face || (age !== LOOK_AGES.grey && age !== LOOK_AGES.lined)) return look;
  return { ...look, face: { ...face, ...(age === LOOK_AGES.grey && grey ? { hairColour: 'grey' as const } : {}), ...(age === LOOK_AGES.lined ? { lined: true as const } : {}) } };
}

/** A year on. `lost` is what it took, for telling the player. */
export function birthday<P extends { stats: Stats; look: Look; age?: number }>(who: P, dice: Rng): { who: P; lost: Partial<Record<StatId, number>> } {
  const age = (who.age ?? AGEING.unknown) + 1, look = older(who.look, age, dice), off = fade(age, dice), lost: Partial<Record<StatId, number>> = {}, stats = { ...who.stats };
  for (const s of STAT_IDS) {
    const gone = Math.min(off[s] ?? 0, Math.max(0, stats[s] - STAT_LIMITS[0]));
    if (gone) { stats[s] -= gone; lost[s] = gone; }
  }
  return { who: { ...who, age, look, stats }, lost };
}

/** Whether somebody says this season will be their last. `best` is the highest they have ever been rated. */
export function hasHadEnough({ age = 0, overall, best }: { age?: number; overall: number; best: number }, dice: Rng): boolean {
  const { from, odds, fallen } = AGEING.retires, roll = dice.next();
  return best - overall >= fallen || (age >= from && roll < odds[Math.min(odds.length - 1, age - from)]!);
}
