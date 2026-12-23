// Twists of the day (src/knights/tourney/twists.ts): when they turn up, what each one does to a joust, and
// whether they change the odds you are shown and who you would send.
import { describe, expect, it } from 'vitest';
import { KNIGHTS, type KnightId } from '../../src/art/knights/roster';
import { allowedCalls, CALLS, counterTo, ridePass, simulateJoust, startJoust, tellOf, type JoustMatch } from '../../src/match/joust';
import {
  COMPETITION_NUMBERS, currentJoust, enter, isOver, makeCall, outlook, rideOut, rivalHouses, seasonCalendar, settle, skipToMine, TOURNEY_TUNING, TWIST_IDS, twistOf, TWISTS,
  type Competition, type Entrant, type TwistId,
} from '../../src/knights/tourney';
import { asJouster } from '../../src/knights/tourney/sports';
import { twistEffects } from '../../src/knights/tourney/twists';
import type { Order } from '../../src/knights/people';
import { chances, newGame, onThisWeek } from '../../src/knights/game';
import { flat, RICH } from './tourneyBots';

const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const named = (id: KnightId): Entrant => ({ id, name: KNIGHTS[id].name, house: RICH.house, order: KNIGHTS[id].order as Order, stats: KNIGHTS[id].stats });
function open(seed: number, who: Entrant, twist?: TwistId): Competition {
  const entry = enter({ id: 'x', competition: 'cheese', season: 1, week: 5, seed: seed * 7919, ...(twist ? { twist } : {}) }, RICH, [who], rivalHouses(seed, 1, RICH.house));
  if (!entry.ok) throw new Error(entry.message);
  return entry.competition;
}
const strong: Entrant = { ...flat('Ann', 50), stats: { ...flat('Ann', 50).stats, strength: 60, speed: 40 } };
const quick: Entrant = { ...flat('Bo', 50), stats: { ...flat('Bo', 50).stats, strength: 40, speed: 60 } };
const start = (seed: number, twist: TwistId, left = strong, right = quick): JoustMatch => startJoust({ seed, left: asJouster(left, { twist }), right: asJouster(right, { twist }) });
const passes = (twist: TwistId, left = strong, right = quick) => seeds(300).flatMap((seed) => simulateJoust({ seed, left: asJouster(left, { twist }), right: asJouster(right, { twist }) }).passes);

describe('the calendar', () => {
  const years = seeds(60).flatMap((seed) => [1, 2, 3].map((season) => ({ seed, season, year: seasonCalendar(seed, season) })));

  it('gives about one joust in three a twist, all of them turning up in time and none twice too soon', () => {
    const all = years.flatMap((y) => y.year), share = all.filter((o) => o.twist).length / all.filter((o) => COMPETITION_NUMBERS[o.competition].shape !== 'contest').length;
    expect(share).toBeGreaterThan(0.27); expect(share).toBeLessThan(0.37);
    expect(new Set(all.map((o) => o.twist)).size).toBe(TWIST_IDS.length + 1);
    for (const { year } of years) { const seen = year.flatMap((o) => o.twist ?? []); expect(new Set(seen).size).toBe(Math.min(seen.length, TWIST_IDS.length)); }
  });

  it('keeps the first weeks of the first season plain', () => {
    for (const { season, year } of years) if (season === 1) expect(year.filter((o) => o.week <= TOURNEY_TUNING.twists.quiet && o.twist)).toEqual([]);
    expect(years.some(({ season, year }) => season > 1 && year.some((o) => o.week === 1 && o.twist))).toBe(true);
  });

  it('says the same thing every time it is read, and leaves no empty twist for a save to trip on', () => {
    expect(seasonCalendar(5, 2)).toEqual(seasonCalendar(5, 2));
    for (const o of years.flatMap((y) => y.year)) { expect(JSON.parse(JSON.stringify(o))).toEqual(o); if ('twist' in o) expect(twistOf(o)).toBe(TWISTS[o.twist!]); }
  });

  it('treats a twist this version has never heard of as none', () => {
    const odd = { twist: 'locusts' as TwistId };
    expect(twistOf(odd)).toBeNull(); expect(twistEffects(odd, strong)).toEqual([]); expect(twistOf({})).toBeNull();
  });
});

describe('each twist', () => {
  it('has a title, an announcement and a rule short enough for a card', () => {
    for (const id of TWIST_IDS) {
      const { title, pitch, rule, effect } = TWISTS[id];
      expect(title.length, id).toBeLessThanOrEqual(28); expect(pitch.length, id).toBeLessThanOrEqual(110); expect(rule.length, id).toBeLessThanOrEqual(110);
      expect(effect.line, id).toMatch(/\{name\}.*\.$/);
    }
  });

  it('rain tires every horse three times over', () => {
    expect(ridePass(start(1, 'rain'), { left: 'spur', right: 'spur' }).condition).toMatchObject({ left: { spurs: 3 }, right: { spurs: 3 } });
  });

  it('fog makes the tell worthless, whichever way you read it', () => {
    const N = 6000, hits = { same: 0, beats: 0, beaten: 0 };
    for (const seed of seeds(N)) {
      const m = start(seed * 31, 'fog'), told = tellOf(m, 'right')!, did = ridePass(m, { left: 'high' }).passes[0]!.calls.right;
      expect(told.line).toContain('Bo');
      hits[told.suggests === did ? 'same' : counterTo(did) === told.suggests ? 'beats' : 'beaten']++;
    }
    for (const n of Object.values(hits)) expect(Math.abs(n / N - 1 / 3)).toBeLessThan(0.03);
  });

  it("the Duke's nephew scores a miss like a broken lance", () => {
    const missed = passes('nephew').flatMap((p) => Object.values(p.strikes)).filter((s) => s.outcome === 'miss');
    expect(missed.length).toBeGreaterThan(50); expect(missed.every((s) => s.points === 2)).toBe(true);
  });

  it('the Bishop pays his friends and nobody else', () => {
    const friend: Entrant = { ...strong, order: 'Cleric' }, broke = passes('bishop', friend).flatMap((p) => Object.values(p.strikes)).filter((s) => s.outcome === 'shatter');
    expect(new Set(broke.map((s) => `${s.side} ${s.points}`))).toEqual(new Set(['left 3', 'right 2']));
  });

  it('low bunting and wet paint each take one call from everybody', () => {
    for (const side of ['left', 'right'] as const) {
      expect(allowedCalls(start(1, 'bunting'), side)).toEqual(CALLS.filter((c) => c !== 'high'));
      expect(allowedCalls(start(1, 'paint'), side)).toEqual(CALLS.filter((c) => c !== 'brace'));
    }
  });

  it('bog sinks the strong, a gale carries off the quick, and neither minds the even', () => {
    // A double fall also ends in a broken lance, but the joust is over by then.
    const broke = (twist: TwistId, left: Entrant, right: Entrant) => new Set(passes(twist, left, right).filter((p) => !p.fallen).flatMap((p) => Object.values(p.strikes)).filter((s) => s.outcome === 'shatter').map((s) => s.side));
    expect(broke('bog', strong, quick)).toEqual(new Set(['right'])); expect(broke('gale', strong, quick)).toEqual(new Set(['left']));
    for (const twist of ['bog', 'gale'] as const) expect(twistEffects({ twist }, flat('even', 50))).toEqual([]);
  });

  it('hay means nobody falls, so nobody is hurt', () => {
    expect(passes('hay').every((p) => p.fallen === null)).toBe(true);
    for (const seed of seeds(40)) expect(settle(rideOut(open(seed, strong, 'hay'))).hurts).toEqual([]);
  });

  it('plays the same after a reload', () => {
    for (const twist of TWIST_IDS) {
      let c = skipToMine(open(3, strong, twist)), saved = JSON.parse(JSON.stringify(c)) as Competition;
      for (let i = 0; !isOver(c); i++) {
        expect(currentJoust(saved)).toEqual(currentJoust(c));
        c = skipToMine(makeCall(c, CALLS[i % 3]!).competition); saved = JSON.parse(JSON.stringify(skipToMine(makeCall(saved, CALLS[i % 3]!).competition))) as Competition;
      }
      expect(saved).toEqual(c);
    }
  });
});

describe('the odds before you enter', () => {
  /** Average outlook over many Cheese Rounds, on the same dice whatever the twist. */
  const chance = (who: Entrant, twist?: TwistId): { win: number; hurt: number } => {
    const all = seeds(40).map((s) => outlook(open(s, who, twist), 25)), mean = (k: 'win' | 'hurt'): number => (100 * all.reduce((n, o) => n + o[k], 0)) / all.length;
    return { win: mean('win'), hurt: mean('hurt') };
  };

  it('count the twist: weaker knights gain from a second breakfast, better ones lose, and hay is safe', () => {
    expect(chance(named('pip'), 'breakfast').win).toBeGreaterThan(chance(named('pip')).win + 5);
    expect(chance(named('iri'), 'breakfast').win).toBeLessThan(chance(named('iri')).win - 4);
    expect(chance(named('torra')).hurt).toBeGreaterThan(5); expect(chance(named('torra'), 'hay').hurt).toBe(0);
  });

  it('change who you would send', () => {
    const better = (a: KnightId, b: KnightId, twist?: TwistId): number => chance(named(a), twist).win - chance(named(b), twist).win;
    // Torra is the better jouster until the ground gives way; Aldous only beats Iri when it blows.
    expect(better('torra', 'cael')).toBeGreaterThan(4); expect(better('torra', 'cael', 'bog')).toBeLessThan(-3);
    expect(better('iri', 'aldous', 'bishop')).toBeGreaterThan(8); expect(better('iri', 'aldous', 'gale')).toBeLessThan(-8);
  });
});

it('only touches jousts', () => {
  for (const o of seeds(30).flatMap((s) => seasonCalendar(s, 2))) if (o.twist) { expect(COMPETITION_NUMBERS[o.competition].shape).not.toBe('contest'); expect((COMPETITION_NUMBERS[o.competition] as { sport?: string }).sport ?? 'joust').toBe('joust'); }
});

it('reaches the house game: on its calendar, kept in its save, and in the chances it shows', () => {
  const game = newGame({ seed: 7, name: 'House Test', colours: 'lastlight-teal' }), { calendar } = game.competitions;
  expect(calendar.filter((o) => twistOf(o)).length).toBeGreaterThanOrEqual(5); expect(onThisWeek(game).some((o) => o.twist)).toBe(false);
  expect(JSON.parse(JSON.stringify(calendar))).toEqual(calendar);
  const goose = onThisWeek(game).find((o) => o.competition === 'goose')!;
  // Pip, because Torra's Iron Seat turns the first fall of the day into a wobble.
  expect(chances(game, goose, ['pip'], 200)!.hurt).toBeGreaterThan(0); expect(chances(game, { ...goose, twist: 'hay' }, ['pip'], 200)!.hurt).toBe(0);
});
