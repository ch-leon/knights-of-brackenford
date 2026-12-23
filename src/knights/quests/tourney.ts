// src/knights/quests/tourney.ts — a stand-in for the tourney, so that a knight being away costs
// something you can see before you send them. No dice and no opponents: every fit knight at home rides
// and earns what their stats are worth. The main game will put its own tourneys here instead.
import { atHome, nextWeek } from './quests';
import { QUEST_TUNING } from './tuning';
import type { News, QuestKnight, QuestState } from './types';

const T = QUEST_TUNING.tourney;
export const isTourneyWeek = (week: number): boolean => week % T.every === 0;
export const nextTourney = (week: number): number => Math.ceil(week / T.every) * T.every;
/** The tourneys in a run of weeks. */
export const tourneysIn = (weeks: readonly number[]): number[] => weeks.filter(isTourneyWeek);

/** What one knight brings home from one tourney. */
export function tourneyTakings(knight: QuestKnight): { coins: number; renown: number } {
  const over = Math.max(0, T.stats.reduce((n, s) => n + knight.stats[s], 0) / T.stats.length - T.from);
  return { coins: Math.round(over * T.coins), renown: Math.round(over * T.renown) };
}

/** What the house would go without if these knights missed the tourneys in `weeks`. */
export function costOfAbsence(party: readonly QuestKnight[], weeks: readonly number[]): { tourneys: number[]; coins: number; renown: number } {
  const tourneys = tourneysIn(weeks), each = party.map(tourneyTakings);
  return { tourneys, coins: tourneys.length * each.reduce((n, t) => n + t.coins, 0), renown: tourneys.length * each.reduce((n, t) => n + t.renown, 0) };
}

/** Ride this week's tourney if there is one, then turn the week. */
export function endWeek(state: QuestState, house: readonly QuestKnight[]): QuestState {
  if (!isTourneyWeek(state.week)) return nextWeek(state);
  const riders = atHome(state, house), takings = riders.map(tourneyTakings);
  const coins = takings.reduce((n, t) => n + t.coins, 0), renown = takings.reduce((n, t) => n + t.renown, 0);
  const news: News = { kind: 'tourney', week: state.week, rode: riders.map((k) => k.name), missed: house.filter((k) => !riders.includes(k)).map((k) => k.name), coins, renown };
  const next = nextWeek({ ...state, purse: { ...state.purse, coins: state.purse.coins + coins, renown: state.purse.renown + renown } });
  return { ...next, news: [news, ...next.news] };
}
