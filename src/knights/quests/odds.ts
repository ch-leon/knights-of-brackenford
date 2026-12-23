// src/knights/quests/odds.ts — who suits a quest, why, and the chance shown before they leave.
import { STAT_NAMES, type StatId } from '../../art/knights/roster';
import { bondPoints } from '../bonds';
import { extraCoins, habitsOf, questPoints } from '../people/habits';
import { trait } from '../people/traits';
import { questDef } from './catalogue';
import type { QuestId } from './content';
import { QUEST_TUNING } from './tuning';
import type { QuestKnight } from './types';

export type Fit = 'ideal' | 'good' | 'fair' | 'poor';

/** How well a knight suits a quest: their stats, weighed by what it asks for, and their traits. On the same scale as a stat. */
export function suitability(questId: QuestId, knight: QuestKnight): number {
  const def = questDef(questId);
  let sum = habitsOf(knight.traits).reduce((n, { habit }) => n + questPoints(habit, def), 0);
  for (const [stat, share] of Object.entries(def.stats) as [StatId, number][]) sum += knight.stats[stat] * share;
  return sum;
}

export function fitOf(questId: QuestId, knight: QuestKnight): Fit {
  const over = suitability(questId, knight) - questDef(questId).target, { ideal, good, fair } = QUEST_TUNING.fit;
  return over >= ideal ? 'ideal' : over >= good ? 'good' : over >= fair ? 'fair' : 'poor';
}

/** Something about the knight, beyond their stats, that changes this quest. */
export interface TraitReason { trait: string; helps: boolean; text: string }

/** Every trait of theirs that makes a difference on this quest, and what the difference is. */
export function traitReasons(questId: QuestId, knight: QuestKnight): TraitReason[] {
  const def = questDef(questId);
  return habitsOf(knight.traits).flatMap(({ id, habit }): TraitReason[] => {
    const { name } = trait(id), points = questPoints(habit, def), coins = extraCoins([knight], def.kind, def.pay.coins);
    if (points) return [{ trait: id, helps: points > 0, text: `${name} ${points > 0 ? 'helps here' : 'counts against them here'}.` }];
    if (habit.finds && coins) return [{ trait: id, helps: true, text: `${name} finds ${coins} more crowns.` }];
    return habit.wanders ? [{ trait: id, helps: false, text: `${name} adds ${habit.wanders === 1 ? 'a week' : `${habit.wanders} weeks`}.` }] : [];
  });
}

export interface Reason { fit: Fit; stat: StatId; value: number; traits: readonly TraitReason[]; text: string }

/** The stat that most makes the case for sending this knight, or against it, with why it matters on this quest, then any trait that does. */
export function reasonFor(questId: QuestId, knight: QuestKnight): Reason {
  const def = questDef(questId), fit = fitOf(questId, knight), against = fit === 'fair' || fit === 'poor';
  const pull = ([stat, share]: [StatId, number]): number => (knight.stats[stat] - def.target) * share * (against ? -1 : 1);
  const [stat] = (Object.entries(def.stats) as [StatId, number][]).reduce((a, b) => (pull(b) > pull(a) ? b : a));
  const value = knight.stats[stat], traits = traitReasons(questId, knight);
  return { fit, stat, value, traits, text: [`${STAT_NAMES[stat]} ${value}. ${def.why[stat]}`, ...traits.map((t) => t.text)].join(' ') };
}

/** Best suited first. A tie keeps the order they were given in. */
export const bestFirst = <K extends QuestKnight>(questId: QuestId, knights: readonly K[]): K[] =>
  [...knights].sort((a, b) => suitability(questId, b) - suitability(questId, a));

/**
 * The chance of success, to a whole percent, because that is what is shown and what is shown is what is
 * rolled. The fewest needed are averaged, best first; anyone beyond that adds a little.
 * Friends on it together are worth more than that, and two who are Not Speaking less.
 */
export function chanceFor(questId: QuestId, party: readonly QuestKnight[]): number {
  const { target, kind, party: [fewest] } = questDef(questId), { slope, helper, min, max } = QUEST_TUNING.odds;
  if (party.length === 0) return 0;
  const scores = bestFirst(questId, party).map((k) => suitability(questId, k));
  const sum = (list: number[]): number => list.reduce((a, b) => a + b, 0);
  // Dividing by the fewest, not by who is there, so a party that is still short reads as short.
  const strength = sum(scores.slice(0, fewest)) / fewest + sum(scores.slice(fewest)) * helper + bondPoints(kind, party);
  return Math.round(Math.min(max, Math.max(min, 0.5 + (strength - target) * slope)) * 100) / 100;
}
