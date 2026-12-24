// Tired legs: riding every week wears a rider out, yours and the rivals' alike, and the player is told before they choose.
import { describe, expect, it } from 'vitest';
import { CHECKS, chances, enterCompetition, finish, gameFrom, isOver, leaveThemToIt, legsAfter, legsIn, newGame, nextWeek, onThisWeek, othersAt, ratedFor, ridersNow, saveOf, sendParty, whyNot, type Game } from '../../src/knights/game';
import { atHome, turnOf } from '../../src/knights/house';
import {
  enter, fieldFor, legsFor, onTheirLegs, restedBy, rideOut, rivalHouses, settle, suitability, tireBy, tireFrom, tiringOf, TOURNEY_TUNING, weeksUntil, COMPETITION_NUMBERS,
  type CompetitionId, type Entrant, type Legs, type Offer,
} from '../../src/knights/tourney';
import { firstPick } from '../../src/knights/ui/screens/entry';

const { off, most } = TOURNEY_TUNING.legs;
const start = (seed = 7): Game => newGame({ seed, name: 'House Test', colours: 'lastlight-teal' });
const tired = (game: Game, tiredness: Record<string, number>): Game => ({ ...game, legs: { tiredness: { ...game.legs.tiredness, ...tiredness } } });
const offer = (competition: CompetitionId, seed = 5): Offer => ({ id: `test-${competition}-${seed}`, competition, season: 1, week: 3, seed });
const rider = (id: string, n: number, legs?: Legs): Entrant => ({ id, name: id, house: 'lastlight-teal', order: 'Crusader', stats: { strength: n, speed: n, defense: n, melee: n, archery: n, piety: n }, ...(legs ? { legs } : {}) });
const houses = rivalHouses(7, 1, 'lastlight-teal');
const who = { house: 'lastlight-teal' as const, crowns: 999, renown: 999 };
/** Weeks of riding (R) and resting (-), and the word at the end of them. */
const after = (weeks: string, age?: number): Legs => legsFor([...weeks].reduce((n, w) => (w === 'R' ? tireBy(n, tiringOf()) : restedBy(n, age)), 0));

describe('the four words', () => {
  it('mean what the spec says they mean', () => {
    expect(after('')).toBe('fresh'); expect(after('R')).toBe('fine'); expect(after('R--')).toBe('fresh');
    expect(after('RR')).toBe('tired'); expect(after('RRR')).toBe('spent'); expect(after('RRRRRRRR')).toBe('spent');
  });
  it('let a knight ride every other week all season', () => {
    for (let weeks = 1; weeks <= 6; weeks++) expect(after('R-'.repeat(weeks)), `${weeks}`).not.toMatch(/tired|spent/);
  });
  it('make two weeks at home enough for anybody', () => {
    expect(weeksUntil('fine', most)).toBe(2); expect(weeksUntil('fine', 30)).toBe(0); expect(weeksUntil('fresh', most)).toBe(4);
  });
  it('take longer to put right after 35', () => {
    expect(restedBy(60, 35)).toBeLessThan(restedBy(60, 36)); expect(restedBy(5, 50)).toBe(0);
  });
  it('count an odd contest for less than a joust, and a melee for as much', () => {
    expect(tiringOf('pies')).toBeLessThan(tiringOf('joust')); expect(tiringOf('melee')).toBe(tiringOf('joust')); expect(tiringOf('popinjay')).toBe(tiringOf('pies'));
  });
});

describe('riding on tired legs', () => {
  it('takes the same off every stat, once, and nothing off anybody rested', () => {
    expect(onTheirLegs(rider('a', 50))).toEqual(rider('a', 50));
    const entry = enter(offer('pigfair'), who, [rider('a', 50, 'spent')], houses);
    if (!entry.ok) throw new Error(entry.message);
    expect(entry.competition.entrants.find((e) => e.id === 'a')!.stats).toEqual(rider('a', 50 - off.spent).stats);
  });
  it('is judged at the entry desk on what they can do rested, so nobody rides themselves down to the novices', () => {
    const best = COMPETITION_NUMBERS.novices.noBetterThan!;
    expect(enter(offer('novices'), who, [rider('a', best + 2, 'spent')], houses)).toMatchObject({ ok: false });
  });
  it('hurts a Spent rider about twice as often', () => {
    // The same falls either way: the legs are put on once the riding is done.
    const hurts = (legs?: Legs): number => Array.from({ length: 300 }, (_, i) => {
      const entry = enter(offer('pigfair', i), who, [rider('a', 30)], houses);
      if (!entry.ok) throw new Error(entry.message);
      const c = rideOut(entry.competition);
      return settle({ ...c, entrants: c.entrants.map((e) => (legs && e.id === 'a' ? { ...e, legs } : e)) }).hurts.length;
    }).reduce((a, b) => a + b, 0);
    expect(hurts('tired')).toBe(hurts());
    expect(hurts('spent') / hurts()).toBeGreaterThan(1.6); expect(hurts('spent') / hurts()).toBeLessThan(2.4);
  });
  it('tires only whoever rode, and nobody who is only passing through', () => {
    const entry = enter(offer('bridge'), who, [rider('a', 5)], houses);
    if (!entry.ok) throw new Error(entry.message);
    const c = rideOut(entry.competition), all = tireFrom({}, c);
    expect(c.bouts.length).toBeLessThan(5);
    expect(Object.keys(all)).toContain('a'); expect(Object.keys(all).length).toBeLessThanOrEqual(c.bouts.length + 1);
    expect(Object.keys(all).some((id) => id.startsWith('wanderer') || id === 'stranger')).toBe(false);
  });
});

describe('rivals', () => {
  const all = (legs: Legs) => houses.map((h) => ({ ...h, riders: h.riders.map((r) => ({ ...r, legs })) }));
  const named = (es: readonly Entrant[]): number => es.filter((e) => e.id.startsWith('rival-')).length;
  const over = (from: typeof houses): number => Array.from({ length: 40 }, (_, i) => named(fieldFor(offer('quarterday', i), from, 7, 'lastlight-teal'))).reduce((a, b) => a + b, 0);
  it('mostly stay at home when they are worn out', () => {
    expect(over(all('spent'))).toBeLessThan(over(all('tired'))); expect(over(all('tired'))).toBeLessThan(over(houses));
  });
  it('ride worse for it when they come', () => {
    const [plain] = fieldFor(offer('neighbours'), houses, 3, 'lastlight-teal'), worn = fieldFor(offer('neighbours'), all('spent'), 3, 'lastlight-teal').find((e) => e.id === plain!.id)!;
    expect(worn.legs).toBe('spent'); expect(worn.stats.speed).toBe(plain!.stats.speed - off.spent);
  });
  it('never let the mask slip', () => {
    expect(fieldFor(offer('stranger'), all('spent'), 1, 'lastlight-teal')).toEqual(fieldFor(offer('stranger'), houses, 1, 'lastlight-teal'));
  });
});

describe('in the house game', () => {
  const ride = (game: Game, ids?: string[]): Game => {
    const on = onThisWeek(game).find((o) => whyNot(game, o, 'torra') === null && COMPETITION_NUMBERS[o.competition].enter[0] === 1)!;
    const done = enterCompetition(game, on.id, ids ?? ['torra']);
    if (!done.ok) throw new Error(done.message);
    let g = done.game;
    while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
    return finish(g).game;
  };

  it('starts everybody fresh, tires a rider the moment it is over, and rests them at home', () => {
    let g = start(); expect(g.legs.tiredness).toEqual({});
    expect(legsAfter(g, 'torra')).toBe('fine');
    g = ride(g); expect(g.legs.tiredness.torra).toBe(30);
    g = nextWeek(g); expect(g.legs.tiredness.torra, 'a week with a ride in it is not a rest').toBe(30);
    g = nextWeek(g); expect(g.legs.tiredness.torra).toBe(5);
    expect(g.legs.tiredness.pip, 'nobody at nought is kept').toBeUndefined();
  });

  it('tires rivals too, whether you were there or not, and shows it', () => {
    let g = start(); for (let i = 0; i < 8; i++) g = nextWeek(g);
    const words = ridersNow(g).flatMap((h) => h.riders).map((r) => legsIn(g, r.id));
    expect(new Set(words).size).toBeGreaterThan(2);
    const worn = tired(g, Object.fromEntries(ridersNow(g).flatMap((h) => h.riders).map((r) => [r.id, 60])));
    const seen = onThisWeek(worn).filter((o) => o.competition !== 'stranger').flatMap((o) => othersAt(worn, o, []));
    for (const r of seen) expect(r.legs, r.name).toBe(r.id.startsWith('rival-') ? 'tired' : undefined);
  });

  it('counts a week on a quest', () => {
    let g = start(); while (!g.quests.offers.length || turnOf(g.house) < 6) g = nextWeek(g);
    const [quest] = g.quests.offers, party = [2, 1, 3].map((n) => atHome(g.house).slice(0, n).map((k) => k.id)), sent = party.map((ids) => sendParty(g, quest!.id, ids)).find((s) => s.ok);
    if (!sent?.ok) throw new Error('nobody could go');
    const away = sent.game.quests.out[0]!.party[0]!.id;
    expect(nextWeek(sent.game).legs.tiredness[away]).toBe((g.legs.tiredness[away] ?? 0) + TOURNEY_TUNING.legs.quest);
  });

  it('is in the odds you are shown, and in who is picked for you', () => {
    // Somebody else may be better today than a better knight who is worn out.
    let g = start(); g = nextWeek(nextWeek(g));
    const on = onThisWeek(g).find((o) => COMPETITION_NUMBERS[o.competition].enter[0] === 1 && firstPick(g, o).length === 1)!;
    const [first] = firstPick(g, on) as [string], k = g.house.knights.find((o) => o.id === first)!, worn = tired(g, { [first]: 90 });
    expect(ratedFor(worn, on, k)).toBeLessThan(ratedFor(g, on, k)); expect(ratedFor(g, on, k)).toBe(suitability(COMPETITION_NUMBERS[on.competition], k));
    expect(chances(worn, on, [first], 200)!.win).toBeLessThan(chances(g, on, [first], 200)!.win);
    expect(ratedFor(worn, on, worn.house.knights.find((o) => o.id === firstPick(worn, on)[0])!)).toBeGreaterThanOrEqual(ratedFor(worn, on, k));
  });

  it('comes back the same from a save, starts fresh in an older one, and refuses rubbish', () => {
    const g = nextWeek(ride(start())), { sections } = JSON.parse(JSON.stringify(saveOf(g))) as ReturnType<typeof saveOf>;
    expect(CHECKS.legs!(sections.legs)).toBeNull(); expect(gameFrom(sections)).toEqual(g);
    const { legs: _, ...older } = sections; expect(gameFrom(older)!.legs).toEqual({ tiredness: {} });
    for (const bad of [{}, { tiredness: { torra: -1 } }, { tiredness: { torra: 'very' } }]) expect(CHECKS.legs!(bad)).not.toBeNull();
  });
});
