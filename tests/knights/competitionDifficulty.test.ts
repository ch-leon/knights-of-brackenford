import { describe, expect, it } from 'vitest';
import { starsOf, type Bout, type Entrant, type Offer } from '../../src/knights/tourney';
import { trialLevels } from './competitionDifficulty';
import { debtAndLosses, opposition, totalOpponents, verifyFieldOverlay } from './difficultyReport';
import { entryLevel, fieldLevel, runTrial } from './difficultyRun';

const offer: Offer = { season: 10, week: 4, id: 'test', competition: 'quarterday', seed: 1 };
const trial = { curve: 'capped', arm: 'both' } as const;
const rival = (id: string, n: number): Entrant => ({
  id, name: id, house: 'dragon', order: 'Crusader',
  stats: { strength: n, speed: n, defense: n, melee: n, archery: n, piety: n },
});
const bout = (left: string, right: string): Bout => ({
  left, right, winner: right, by: '', label: '', score: { left: 0, right: 1 }, fallen: null,
});

describe('competition trial', () => {
  it('keeps control, selection and draw independent and restores defaults after failure', () => {
    for (const [arm, field, selection] of [
      ['control', 50, 50], ['field', 54.5, 50], ['selection', 50, 54.5], ['both', 54.5, 54.5],
    ] as const) {
      const result = runTrial({ ...trial, arm }, () => [fieldLevel(offer, 50), entryLevel(offer, 50, true)]);
      expect(result.career).toEqual([field, selection]);
      expect(result.visits).toMatchObject([{ id: offer.id, field, selection, eligible: true, hosted: false }]);
    }
    expect(() => runTrial(trial, () => runTrial(trial, () => 1))).toThrow(/nest/);
    expect(fieldLevel(offer, 50)).toBe(50);
    expect(entryLevel(offer, 50, true)).toBe(50);
  });

  it('keeps half points exact, protects the intended events and preserves qualification stars', () => {
    for (const [season, half, capped] of [[1, 50, 50], [2, 50.5, 50.5], [10, 54.5, 54.5], [15, 57, 54.5]] as const) {
      expect(trialLevels({ ...offer, season }, 50, trial).field).toBe(capped);
      expect(trialLevels({ ...offer, season }, 50, { ...trial, curve: 'half' }).field).toBe(half);
    }
    for (const curve of ['half', 'capped', 'protectLocal'] as const) {
      expect(trialLevels({ ...offer, competition: 'novices' }, 36, { ...trial, curve })).toEqual({ field: 36, selection: 36 });
      expect(trialLevels({ ...offer, hosted: {} }, 58, { ...trial, curve })).toEqual({ field: 58, selection: 58 });
    }
    const local = { ...trial, curve: 'protectLocal' } as const;
    expect(trialLevels(offer, 44, local).field).toBe(44);
    expect(trialLevels(offer, 45, local).field).toBe(49.5);
    expect(runTrial(trial, () => [starsOf('goose'), starsOf('grand')]).career).toEqual([1, 0]);
  });

  it('detects an absent draw overlay and checks preview against entry in the disposable tree', () => {
    if (process.env['DIFFICULTY_OVERLAY'] === '1') verifyFieldOverlay();
    else expect(verifyFieldOverlay).toThrow(/difficulty overlay for field/);
  });

  it('excludes each bridge challenger who never rode', () => {
    const entrants = [rival('mine', 50), rival('named', 42), rival('wanderer-1', 60)];
    const rows = opposition({ offer: { ...offer, competition: 'bridge' }, entrants, mine: ['mine'], bouts: [bout('mine', 'named')] });
    expect(rows.drawn).toEqual({ riders: 2, named: 1, wanderers: 1, masked: 0, ratingSum: 102 });
    expect(rows.faced).toEqual({ riders: 1, named: 1, wanderers: 0, masked: 0, ratingSum: 42 });
  });

  it('counts a shared opponent once, ignores rival-only bouts and includes the whole field at a contest', () => {
    const entrants = [rival('a', 50), rival('b', 40), rival('named', 45), rival('stranger', 70), rival('wanderer-2', 55)];
    const mine = ['a', 'b'];
    const bouts = [bout('a', 'b'), bout('a', 'named'), bout('named', 'b'), bout('stranger', 'wanderer-2')];
    const bracket = opposition({ offer, mine, entrants, bouts });
    expect(bracket.faced).toMatchObject({ riders: 1, ratingSum: 45 });
    const field = opposition({ offer: { ...offer, competition: 'melee' }, mine, entrants, bouts: [] });
    expect(field.faced).toEqual(field.drawn);
    expect(totalOpponents([bracket.faced, field.faced])).toEqual({ riders: 4, named: 2, masked: 1, wanderers: 1, ratingSum: 215 });
  });

  it('counts each settlement once and separates ten-season totals from fifteen-season totals', () => {
    const mondays = Array<number>(180).fill(0);
    mondays[0] = 172;
    mondays[120] = 25;
    mondays[121] = 10;
    const rows = debtAndLosses(mondays, 5, [
      { id: 'lost', season: 10, lost: true }, { id: 'retired', season: 10, retired: true, lost: false },
      { id: 'away', season: 11, lost: false }, { id: 'later', season: 12, lost: true },
    ]);
    expect(rows[9]).toMatchObject({ lost: 1, lostToDate: 1, owed: 25, owingWeeks: 1, owingToDate: 1 / 120 });
    expect(rows[10]).toMatchObject({ lost: 0, lostToDate: 1, owed: 0, owingWeeks: 1, owingWeeksToDate: 2 });
    expect(rows[14]).toMatchObject({ lost: 0, lostToDate: 2, owed: 5, owingWeeks: 1, owingToDate: 3 / 180 });
  });
});
