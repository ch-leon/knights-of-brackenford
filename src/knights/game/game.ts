// src/knights/game/game.ts — a whole game from its systems: starting one, turning its week, and in and out of a save.
import { isHouseId, STAT_IDS } from '../../art/knights';
import { FEELINGS } from '../bonds';
import { isCaptaincy, isHero } from '../captain';
import { isContract } from '../contracts';
import { aged, contracted, endWeek, newHouse, NO_SPOILS, SEASON, turnOf, type HouseState, type NewHouse } from '../house';
import { isLoyalty, newLoyalty } from '../loyalty';
import { withBooks } from '../houses';
import { isLand, newLand } from '../land';
import { isOathId } from '../people';
import { isGivenWord } from '../promises';
import type { HouseChange, SectionChecks } from '../save';
import { armsText, type Banner } from './banner';
import { firstProblem, isRecord } from './system';
import { SYSTEMS, type Game } from './systems';
import { onThisLand } from './village';

/** Every section but the house, from a save where it has one and fresh where it hasn't. */
function furnish(house: HouseState, saved: Readonly<Record<string, unknown>>): Game {
  return Object.fromEntries([['house', house], ...SYSTEMS.map((s) => [s.id, saved[s.id] ?? s.fresh(house)])]) as unknown as Game;
}

export const newGame = (start: NewHouse, raised: Banner | null = null): Game => furnish(newHouse(start), { banner: { raised } });

/** Finish this week, then wake everybody up in the next one. */
export function nextWeek(game: Game): Game {
  const turned = endWeek(game, SYSTEMS.flatMap((s) => s.steps ?? []));
  // Mornings run last to first, so whatever reads a system's week sees it before that system clears it away.
  return [...SYSTEMS].reverse().reduce((g, s) => s.morning?.(g) ?? g, turned);
}

// ── Saving ─────────────────────────────────────────────────────────────────

export function saveOf(game: Game): HouseChange {
  const { house, banner: { raised } } = game, { name, colours, season, week, crowns } = house;
  return { summary: { houseName: name, colours, season, week, crowns, ...(raised && { arms: armsText(raised), motto: raised.motto }) }, sections: { house, ...Object.fromEntries(SYSTEMS.map((s) => [s.id, game[s.id]])) } };
}

const isCount = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 0;
export function checkHouse(v: unknown): string | null {
  if (!isRecord(v)) return 'not an object';
  const knight = (k: unknown): boolean => isRecord(k) && typeof k.id === 'string' && typeof k.name === 'string' && isRecord(k.look) && isRecord(k.mount) && isRecord(k.record) && (k.namesAnswered === undefined || Array.isArray(k.namesAnswered))
    && (k.bond === undefined || (isRecord(k.bond) && typeof k.bond.with === 'string' && FEELINGS.some((f) => f === (k.bond as Record<string, unknown>).feeling)))
    && (k.oath === undefined || (isRecord(k.oath) && isOathId(k.oath.id) && Number.isInteger(k.oath.since) && isCount(k.oath.saved)))
    && (k.promise === undefined || isGivenWord(k.promise)) && (k.contract === undefined || isContract(k.contract))
    && (k.loyalty === undefined || isLoyalty(k.loyalty))
    && (k.hero === undefined || isHero(k.hero)) && (k.captain === undefined || isCaptaincy(k.captain))
    && isRecord(k.stats) && isRecord(k.ceilings) && STAT_IDS.every((s) => Number.isFinite((k.stats as Record<string, unknown>)[s]) && Number.isFinite((k.ceilings as Record<string, unknown>)[s]));
  return firstProblem(
    [Number.isInteger(v.seed) && typeof v.name === 'string', 'no name or seed'], [typeof v.colours === 'string' && isHouseId(v.colours), 'colours nobody has'],
    [['crowns', 'renown', 'owed'].every((k) => isCount(v[k])), 'the purse is not a number'], [isCount(v.season) && (v.season as number) > 0, 'no season'],
    [isCount(v.week) && (v.week as number) >= 1 && (v.week as number) <= SEASON.weeks, 'no such week'],
    [Array.isArray(v.knights) && v.knights.length > 0 && v.knights.every(knight), 'a knight is missing something'],
    [Array.isArray(v.knights) && v.knights.filter((k) => isRecord(k) && k.captain !== undefined).length <= 1, 'two captains'],
    [isRecord(v.hurt) && isRecord(v.busy) && Array.isArray(v.applied) && isRecord(v.diary) && isRecord(v.tally) && Array.isArray(v.seasons), 'the books are missing'],
    // Missing altogether is fine: that house was saved before there were any.
    [(v.land === undefined || isLand(v.land)) && (v.waiting === undefined || Array.isArray(v.waiting)) && (v.patrons === undefined || (isRecord(v.patrons) && Object.values(v.patrons).every(isCount))), 'what quests won makes no sense'],
  );
}

/** For `new HouseSaves({ checks: CHECKS })`. */
export const CHECKS: SectionChecks = { house: checkHouse, ...Object.fromEntries(SYSTEMS.map((s) => [s.id, s.check])) };

/** Everybody in a house saved before there was any loyalty is a little fond of you, and wants something. */
const settled = (h: HouseState): HouseState => ({ ...h, knights: h.knights.map((k) => (k.loyalty as unknown ? k : { ...k, loyalty: newLoyalty(k, 'olderSave', h.seed, turnOf(h)) })) });

/** The game a save holds, or null if it has no house in it. */
export function gameFrom(sections: Readonly<Record<string, unknown>>): Game | null {
  if (sections.house === undefined) return null;
  const found = sections.house as HouseState;
  const house = aged({ ...NO_SPOILS, ...found, land: (found.land as unknown) ? found.land : newLand(found.colours) });
  const game = furnish(settled(contracted(house, turnOf(house))), sections);
  // The first saves with rival houses in them had no books for them.
  return { ...game, village: onThisLand(game.village), houses: withBooks(game.houses, game.house.seed, turnOf(game.house)) };
}
