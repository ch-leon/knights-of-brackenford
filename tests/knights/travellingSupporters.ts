// Draft experiment for #188. No game import at runtime and no change to live defaults.
import type { Legs } from '../../src/knights/tourney';

export interface Trip {
  season: number;
  week: number;
  offer: string;
  rider: string;
  families: readonly string[];
  relief: 2 | 4;
}

interface Day {
  season: number;
  week: number;
  offer: { id: string; competition: string; hosted?: unknown };
  /** Current residents. Available means helps(game, id), which excludes the barn and moving week. */
  families: readonly { id: string; mood: string; available: boolean }[];
  /** The house's own legal lineup, evaluated before any relief. */
  mine: readonly { id: string; legs: Legs; rating: number }[];
  level: number;
}

const quarter = (week: number): number => Math.floor((week - 1) / 3);

/** Preview the choices. An unused trip expires each quarter. Never spend it in a preview. */
export function options(day: Day, last: Trip | null, relief: Trip['relief']): Trip[] {
  const { season, week, offer, mine } = day;
  if (!Number.isInteger(week) || week < 1 || week > 12 || !Number.isInteger(season) || season < 1) return [];
  if (offer.hosted || offer.competition === 'grand' || offer.competition === 'quarterday') return [];
  if (last && (last.season > season || (last.season === season && quarter(last.week) >= quarter(week)))) return [];
  const families = [...new Set(day.families.filter((f) => f.available && (f.mood === 'settled' || f.mood === 'devoted')).map((f) => f.id))];
  if (families.length < 4) return [];
  return mine.filter((r) => r.legs === 'tired').map(({ id }) => ({ season, week, offer: offer.id, rider: id, families, relief }));
}

/** For paired bot runs. The caller supplies the lineup in normal selection order. */
export function botChoice(day: Day, choices: readonly Trip[], policy: 'decline' | 'now' | 'hard'): string | null {
  if (policy === 'decline') return null;
  const chosen = choices.find((trip) => policy === 'now' || day.mine.some((r) => r.id === trip.rider && r.rating <= day.level));
  return chosen?.rider ?? null;
}

/** Re-evaluate after selection using the entry-time snapshot. Keep only the latest trip per house. */
export function recordTrip(day: Day, last: Trip | null, relief: Trip['relief'], rider: string | null, entered: boolean): Trip | null {
  if (!entered || rider === null) return last;
  return options(day, last, relief).find((trip) => trip.rider === rider) ?? last;
}

/** Replace only the amount subtracted from stats. Feed in the original legsCost on each call. */
export function penalty(day: Pick<Day, 'season' | 'week' | 'offer'>, trip: Trip | null, id: string, legs: Legs, normal: number): number {
  if (!trip || legs !== 'tired' || id !== trip.rider || day.offer.id !== trip.offer || day.season !== trip.season || day.week !== trip.week) return normal;
  return Math.max(0, normal - trip.relief);
}
