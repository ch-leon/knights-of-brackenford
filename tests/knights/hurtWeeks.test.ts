// The paper and the prize card must name the weeks a knight really misses: traits and decrees change what the fall was worth.
import { describe, expect, it } from 'vitest';
import { printCrier } from '../../src/knights/crier';
import { newGame, nextWeek } from '../../src/knights/game';
import { applyResult, endWeek, hurt, newHouse, weeksHurt, whereabouts, type CompetitionResult, type HouseState } from '../../src/knights/house';
import { afterBaths } from '../../src/knights/keep';
import type { News } from '../../src/knights/quests';
import { enter, rideOut, rivalHouses, settle, type Competition } from '../../src/knights/tourney';

/** Torra as they come, as someone who shakes off a fall, and as someone who doesn't. */
const KINDS: [string, readonly string[], number][] = [['nobody special', [], 2], ['Thick Skull', ['thick-skull'], 1], ['Glass Jaw', ['glass-jaw'], 3]];
const houseWith = (traits: readonly string[]): HouseState => {
  const h = newHouse({ seed: 7, name: 'Brackenford', colours: 'lastlight-teal' });
  return { ...h, knights: h.knights.map((k) => ({ ...k, traits: k.id === 'torra' ? traits : [] })) } as HouseState;
};
const said = (weeks: number): RegExp => new RegExp(`for ${weeks === 1 ? 'a week' : `${weeks} weeks`}\\.$`);

/** Torra's first losing ride. */
function ride(h: HouseState): Competition {
  for (let seed = 1; ; seed++) {
    const torra = h.knights.find((k) => k.id === 'torra')!;
    const entry = enter({ id: 'c', competition: 'grudge', season: 1, week: 1, seed }, { house: h.colours, crowns: 400, renown: 100 }, [{ ...torra, house: h.colours }], rivalHouses(seed, 1, h.colours));
    if (!entry.ok) throw new Error(entry.message);
    const c = rideOut(entry.competition);
    if (settle(c).finishes[0]!.place > 1) return c;
  }
}

describe('weeks hurt', () => {
  it.each(KINDS)('after a competition: %s', (_, traits, weeks) => {
    const before = houseWith(traits), c = ride(before), result: CompetitionResult = { ...settle(c), hurts: [{ knightId: 'torra', weeks: 2 }] };
    const paid = applyResult(before, result), { house } = endWeek({ house: paid }, []);
    expect(whereabouts(house, 'torra')).toEqual({ at: 'hurt', weeks });
    expect(weeksHurt(paid.diary.lines, ['torra'])).toBe(weeks); // what the prize card shows
    expect(printCrier({ house, competitions: [c] })!.lead.under).toMatch(said(weeks));
  });
  it.each(KINDS)('with the baths: %s', (_, traits) => {
    const g = newGame({ seed: 7, name: 'Brackenford', colours: 'lastlight-teal' }), house = hurt(houseWith(traits), 'torra', 2, 'a fall');
    const bathed = { ...g, house, keep: { ...g.keep, rooms: ['baths' as const] } }, card = afterBaths(bathed.keep, weeksHurt(house.diary.lines, ['torra']));
    const after = nextWeek(bathed).house;
    expect(whereabouts(after, 'torra')).toEqual({ at: 'hurt', weeks: 1 });
    expect([card, weeksHurt(after.lastWeek!.lines, ['torra'])]).toEqual([1, 1]);
  });
  it('says nothing when a decree left them unhurt', () => {
    const before = houseWith([]), c = ride(before), { house } = endWeek({ house: applyResult(before, { ...settle(c), hurts: [] }) }, []);
    expect(printCrier({ house, competitions: [c] })!.lead.under).not.toContain('infirmary');
  });
  it.each(KINDS)('after a quest: %s', (_, traits, weeks) => {
    const before = houseWith(traits), home: News = { kind: 'returned', questId: 'geese', party: [{ id: 'torra', name: 'Torra' }], success: false, chance: 0.5, story: 'It went badly.', reward: [], hurtWeeks: 2 };
    const { house } = endWeek({ house: hurt(before, 'torra', 2, 'the geese') }, []);
    expect(whereabouts(house, 'torra')).toEqual({ at: 'hurt', weeks });
    expect(printCrier({ house, quests: [home] })!.lead.under).toMatch(said(weeks));
  });
});
