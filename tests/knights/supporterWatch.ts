import { betterArrows, helps, legsIn, moodOf, raceIn, type Game } from '../../src/knights/game';
import { rulesNow } from '../../src/knights/liege';
import { knightIn } from '../../src/knights/house';
import { legsCost, numbersOf, suitability, TOURNEY_TUNING, type Offer } from '../../src/knights/tourney';
import type { Watch } from './gameBots';
import { botChoice, options, penalty, recordTrip, type Trip } from './travellingSupporters';

type Policy = Parameters<typeof botChoice>[2];

// Use the trial's advertised level when running with a difficulty variant.
export function supporters(policy: Policy, relief: Trip['relief'], levelFor: (offer: Offer, base: number) => number = (_, base) => base) {
  let last: Trip | null = null;
  // Each count keeps its season for the end-of-career comparison.
  const eligible: number[] = [], opportunities: number[] = [], qualifications: number[] = [], trips: Trip[] = [];
  const eligibleQuarters = new Set<string>();
  const watch: Watch = {
    week(game) {
      // Take the final standings before anyone can enter or skip the Grand. A local hero may start without qualifying.
      if (game.house.week === TOURNEY_TUNING.season.weeks) {
        for (const row of raceIn(game)) if (row.yours && row.through) qualifications.push(game.house.season);
      }
      return game;
    },
    after: () => {},
    entered(before: Game, after: Game): Game {
      const running = after.competitions.running!;
      const { offer } = running, { week, season } = before.house;
      const numbers = numbersOf(offer);
      // Preserve the selection order. Entrants already include fatigue, better arrows and the current decree.
      const mine = running.mine.map((id) => {
        const entrant = running.entrants.find((e) => e.id === id)!;
        return { id, legs: legsIn(before, id), rating: suitability(numbers, entrant) };
      });
      if (!mine.some((k) => k.legs === 'tired')) return after;
      const families = before.families.here.map(({ id }) => ({ id, mood: moodOf(before, id).word, available: helps(before, id) }));
      const day = { season, week, offer, families, mine, level: levelFor(offer, numbers.level) };
      // Count every qualifying start, even after an earlier trip has consumed this quarter's allowance.
      if (!options(day, null, relief).length) return after;
      eligible.push(season);
      eligibleQuarters.add(season + '-' + Math.floor((week - 1) / 3));
      const choices = options(day, last, relief);
      if (!choices.length) return after;
      opportunities.push(season);
      const rider = botChoice(day, choices, policy);
      if (!rider) return after;
      const trip = recordTrip(day, last, relief, rider, true);
      if (!trip || trip === last) throw new Error('Invalid supporter choice');
      const normal = legsCost('tired'), reduced = penalty(day, trip, rider, 'tired', normal);
      const arrows = betterArrows(before, numbers.sport);
      const raw = knightIn(before.house, rider)!.stats, decree = rulesNow(before.liege).stats;
      // Rebuild only the supported rider's event stats. Preserve the stat floor and Dunnock's archery.
      const entrants = running.entrants.map((e) => {
        if (e.id !== rider) return e;
        if (e.legs !== 'tired') throw new Error('Unexpected rider fatigue');
        const stats = { ...e.stats };
        for (const key of Object.keys(raw) as (keyof typeof raw)[]) {
          const equipped = key === 'archery' && arrows ? Math.min(99, raw[key] + arrows) : raw[key];
          const fresh = Math.max(1, equipped + (decree[key] ?? 0));
          if (stats[key] !== Math.max(1, fresh - normal)) throw new Error('Recheck entry modifiers for ' + key);
          stats[key] = Math.max(1, fresh - reduced);
        }
        return { ...e, stats };
      });
      last = trip;
      trips.push(trip);
      return { ...after, competitions: { ...after.competitions, running: { ...running, entrants } } };
    },
  };
  return { watch, trips, opportunities, eligible, eligibleQuarters, qualifications };
}
