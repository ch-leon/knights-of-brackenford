// The seven rival houses' own weeks: they stay solvent, rise and fall, deal the way whoever runs them would, take in knights who used to
// be yours, and are written about.
import { describe, expect, it } from 'vitest';
import { answerPost, CHECKS, gameFrom, houseOfRider, joinRivals, latest, newGame, nextWeek, raceIn, rivalBook, rivalsOf, saveOf, sendAway, strangerCase, type Game } from '../../src/knights/game';
import { comingsAndGoings, HOUSES_TUNING as T, MANNERS, MOVE_KINDS, newPlans, planFor, squadOf, standings, takeIn, tellMove, weekOfHouses, whoWants, worthOf, type HousesState, type HousesWeek, type Move } from '../../src/knights/houses';
import { knightIn, turnOf } from '../../src/knights/house';
import { LETTER_IDS, letterOf } from '../../src/knights/neighbours';
import { makeRecruit } from '../../src/knights/people';
import { STYLE_IDS } from '../../src/knights/rivals';
import type { Rival } from '../../src/knights/tourney';
import { fortunesOf, riderNote, standingText } from '../../src/knights/ui/rivalFortunes';
import { live, reigns, weekTakes } from './valleyBots';

const json = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const start = (seed = 11): Game => newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
const weeks = (g: Game, n: number): Game => { for (let i = 0; i < n; i++) g = nextWeek(g); return g; };
const riders = (g: Game): Rival[] => rivalsOf(g).flatMap((h) => h.riders);
const reopened = (g: Game): Game => { const { sections } = json(saveOf(g)); for (const [name, v] of Object.entries(sections)) expect(CHECKS[name]!(v), name).toBeNull(); return gameFrom(sections)!; };
const at = (more: Partial<HousesWeek> = {}): HousesWeek => ({ seed: 11, turn: 20, season: 2, week: 8, lastOfSeason: false, leaving: [], retiring: new Set(), stays: null, known: [], ...more });
/** The same houses, all as rich as this. */
const rich = (s: HousesState, purse: number): HousesState => ({ ...s, books: Object.fromEntries(Object.entries(s.books).map(([h, b]) => [h, { ...b!, purse }])) });

describe('ten seasons in the valley', () => {
  const all = [1, 7920, 15839, 23758].map((seed) => live(seed, 10, (g) => {
    const everybody = riders(g);
    expect(new Set(everybody.map((r) => r.id)).size).toBe(everybody.length);
    if (g.house.week === 5) expect(CHECKS['houses']!(json(g.houses))).toBeNull();
  }));

  it('leaves every house with two to five riders and a purse that is never below nothing', () => {
    for (const v of all) { expect(v.fewest).toBeGreaterThanOrEqual(2); expect(v.most).toBeLessThanOrEqual(5); expect(v.poorest).toBeGreaterThanOrEqual(0); }
  });
  it('sees houses rise and fall: at least five are the best at some point, on average', () => {
    const r = all.map(reigns);
    expect(r.reduce((n, x) => n + x.different, 0) / r.length).toBeGreaterThanOrEqual(5); expect(r.reduce((n, x) => n + x.longest, 0) / r.length).toBeLessThanOrEqual(5);
  });
  it('keeps the riders about as good as they should be, and gives the paper something to print', () => {
    for (const v of all) { expect(Math.abs(v.overall[9]! - T.rail.should)).toBeLessThan(T.rail.drift * 2); expect(v.printed / v.weeks).toBeGreaterThan(0.35); expect(v.moves.sold).toBeGreaterThan(20); }
  });
  // The spec asks for 50 ms on a mid-range phone, and a phone is about five times slower than this.
  it('takes no time at all', () => expect(weekTakes(1, 60)).toBeLessThan(10));
});

describe('a week', () => {
  const s = weeks(start(), 18).houses;

  it('is always the same week, and changes nothing it was given', () => {
    const was = json(s); expect(weekOfHouses(s, at())).toEqual(weekOfHouses(s, at())); expect(s).toEqual(was);
  });
  it('leaves everybody in peace at first', () => {
    const g = weeks(start(), T.starts - 1); expect(riders(g).map((r) => r.id)).toEqual(riders(start()).map((r) => r.id)); expect(latest(g)!.elsewhere).toBeUndefined();
  });
  it('sees no more than one thing done by each house, and no sales outside a fair', () => {
    for (let turn = 25; turn < 73; turn++) {
      const week = ((turn - 1) % 12) + 1, { state } = weekOfHouses(rich(s, 900), at({ turn, week })), now = state.moves.filter((m) => m.turn === turn);
      const own = now.filter((m) => ['sold', 'signed', 'renewed'].includes(m.what));
      // A sale is one house's doing and another's agreement, so seven houses never make more than seven deals.
      expect(own.length).toBeLessThanOrEqual(7);
      if (week > 3 && (week < 7 || week > 10)) expect(now.some((m) => m.what === 'sold')).toBe(false);
    }
  });
  it('moves nobody in their last season, and nobody under a mask', () => {
    const fixed = s.houses.flatMap((h) => h.riders).map((r) => r.id);
    for (let turn = 13; turn < 40; turn++) {
      const { state, gone } = weekOfHouses(rich(s, 2000), at({ turn, retiring: new Set(fixed.slice(1)), stays: fixed[0]! }));
      expect(gone).toEqual([]); for (const h of s.houses) expect(state.houses.find((o) => o.house === h.house)!.riders.map((r) => r.id)).toEqual(expect.arrayContaining(h.riders.map((r) => r.id)));
    }
  });
  it('sends a volunteer to a house that has run out of riders', () => {
    const empty = { ...s, houses: s.houses.map((h, i) => (i ? h : { ...h, riders: h.riders.slice(0, 1) })) }, { state } = weekOfHouses(empty, at());
    expect(state.houses[0]!.riders.length).toBeGreaterThanOrEqual(2); expect(state.moves.some((m) => m.what === 'volunteer' && m.house === s.houses[0]!.house)).toBe(true);
  });
  it('only takes strangers off your board who were leaving tonight', () => {
    const leaving = Array.from({ length: 5 }, (_, i) => makeRecruit(900 + i, { tier: 'star' })); let seen = 0;
    for (let turn = 13; turn < 40; turn++) {
      const { state, taken } = weekOfHouses(rich(s, 3000), at({ turn, week: 5, leaving })), here = state.houses.flatMap((h) => h.riders.map((r) => r.id));
      for (const id of taken) { expect(leaving.some((r) => r.id === id)).toBe(true); expect(here.filter((o) => o === id)).toHaveLength(1); }
      seen += taken.length;
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('has a house with no money sell somebody at a fair, and never spend what it hasn\'t got', () => {
    const [h] = [...s.houses].sort((a, b) => squadOf(b) - squadOf(a)), poor = { ...rich(s, 900), books: { ...rich(s, 900).books, [h!.house]: { ...s.books[h!.house]!, purse: 0, plan: 'sell' as const } } };
    const sold = Array.from({ length: 12 }, (_, i) => weekOfHouses(poor, at({ turn: 200 + i })).state.moves.some((m) => m.turn === 200 + i && m.what === 'sold' && m.from === h!.house)).filter(Boolean).length;
    expect(sold).toBeGreaterThan(6);
  });
});

describe('whoever runs them', () => {
  const r = { ...makeRecruit(5, { tier: 'solid' }), age: 30 };
  it('puts half the price on somebody with one season left, and less on somebody old', () => {
    expect(worthOf(r, 1)).toBeCloseTo(worthOf(r, 2) / 2); expect(worthOf(r, 3)).toBeGreaterThan(worthOf(r, 2)); expect(worthOf({ ...r, age: 48 }, 2)).toBeLessThan(worthOf(r, 2));
  });
  it('has a manner for each of the seven', () => expect(Object.keys(MANNERS)).toEqual([...STYLE_IDS]));
  it('plans by age, purse and place', () => {
    const h = start().houses.houses[0]!, aged = (age: number) => ({ ...h, riders: h.riders.map((o) => ({ ...o, age })) });
    expect(planFor(aged(25), 5, 1)).toBe('sell'); expect(planFor(aged(25), 5000, 1)).toBe('glory'); expect(planFor(aged(45), 5000, 6)).toBe('again'); expect(planFor(aged(25), 5000, 6)).toBe('build');
  });
  it('starts each season with last season’s winnings put away', () => {
    const s = start().houses, first = s.houses[0]!.house, won = { ...s, books: { ...s.books, [first]: { ...s.books[first]!, won: 90 } } }, next = newPlans(won, 12);
    expect(next.books[first]).toMatchObject({ won: 0, lastWon: 90 });
  });
});

describe('somebody who used to be yours', () => {
  const g = weeks(start(), 13), torra = knightIn(g.house, 'torra')!, gone = sendAway(g, 'torra');
  if (!gone.ok) throw new Error(gone.message);
  const joined = joinRivals(gone.game, torra)!;

  it('rides for the house that wants them, as themselves', () => {
    const them = riders(joined.game).find((r) => r.id === 'torra')!;
    expect(them).toMatchObject({ name: torra.name, title: torra.title, look: torra.look, stats: torra.stats, traits: torra.traits, house: joined.house, yours: { record: torra.record } });
    expect(houseOfRider(joined.game, 'torra')).toBe(joined.house); expect(reopened(joined.game)).toEqual(joined.game);
    expect(raceIn(joined.game).filter((r) => r.id === 'torra')).toHaveLength(1); expect(rivalBook(joined.game).flatMap((h) => h.riders).some((r) => r.rider.id === 'torra')).toBe(true);
    expect(riderNote(joined.game, them)).toMatch(/^Used to ride for you/);
    // One person under one name in the line-up, too.
    const later = nextWeek(joined.game); expect(strangerCase(later).suspects.filter((x) => x.id === 'torra').length).toBeLessThanOrEqual(1);
  });
  it('is in the next paper, and lives on through the seasons', () => {
    const next = nextWeek(joined.game); expect(latest(next)!.elsewhere!.some((l) => l.includes(torra.title))).toBe(true);
    expect(CHECKS['houses']!(json(weeks(next, 30).houses))).toBeNull();
  });
  it('can’t join twice, or join you', () => { expect(joinRivals(joined.game, torra)).toBeNull(); expect(joinRivals(gone.game, torra, g.house.colours)).toBeNull(); });
  it('gets a bed even when every house is full, if they are any good', () => {
    const s = g.houses, full = { ...s, houses: s.houses.map((h, n) => ({ ...h, riders: Array.from({ length: 5 }, (_, i) => ({ ...h.riders[0]!, id: `x${n}-${i}`, overall: 30, stats: makeRecruit(3, { tier: 'prospect' }).stats, ceilings: makeRecruit(3, { tier: 'prospect' }).stats })) })) };
    const until = Object.fromEntries(full.houses.flatMap((h) => h.riders.map((r) => [r.id, 5]))), star = { ...riders(joined.game).find((r) => r.id === 'torra')!, overall: 80 }, to = whoWants({ ...full, until }, star)!;
    expect(to).not.toBeNull();
    const { state, gone: out } = takeIn({ ...full, until }, { ...star, house: to }, to, 14, 2, new Set());
    expect(state.houses.find((h) => h.house === to)!.riders).toHaveLength(5); expect(out).toHaveLength(1);
  });
  it('really goes to the neighbour who bought them by letter', () => {
    const letter = LETTER_IDS.find((id) => letterOf(id).offer)!, choice = letterOf(letter).answers.findIndex((a) => a.sell), { house } = g.neighbours.neighbours.find((n) => n.who === letterOf(letter).from)!;
    const posted: Game = { ...g, neighbours: { ...g.neighbours, post: [{ letter, house, turn: turnOf(g.house), details: {}, offer: { knightId: 'torra', crowns: 100 } }] } }, sold = answerPost(posted, letter, choice);
    if (!sold.ok) throw new Error(sold.message);
    expect(houseOfRider(sold.game, 'torra')).toBe(house); expect(knightIn(sold.game.house, 'torra')).toBeUndefined();
  });
});

describe('what you know about a house', () => {
  it('stays with it when a rider you have met moves on, and they take their record along', () => {
    let g = start(), moved: Rival | undefined, from = '';
    const met = { met: 5, won: 2, metNow: 5, wonNow: 2, heat: 0, owed: false, settled: 0, last: { season: 1, week: 1 } };
    g = { ...g, rivals: { ...g.rivals, rivals: Object.fromEntries(riders(g).map((r) => [r.id, met])) } };
    const was = rivalBook(g).map((h) => h.met);
    for (let i = 0; i < 40 && !moved; i++) { const before = g; g = nextWeek(g); moved = riders(g).find((r) => houseOfRider(before, r.id) && houseOfRider(before, r.id) !== r.house); from = moved ? houseOfRider(before, moved.id)! : ''; }
    expect(rivalBook(g).map((h) => h.met)).toEqual(was); expect(g.rivals.rivals[moved!.id]).toMatchObject({ met: 5, before: { [from]: { met: 5, won: 2 } } });
    expect(CHECKS['rivals']!(json(g.rivals))).toBeNull();
  });
});

describe('an older save', () => {
  it('gets books and contracts for the houses it has, and the same riders', () => {
    const g = weeks(start(), 5), { sections } = json(saveOf(g)), { books: _, until: __, moves: ___, ...old } = sections['houses'] as HousesState;
    expect(CHECKS['houses']!(old)).toBeNull();
    const opened = gameFrom({ ...sections, houses: old })!;
    expect(rivalsOf(opened)).toEqual(rivalsOf(g)); expect(CHECKS['houses']!(json(opened.houses))).toBeNull();
    expect(new Set(Object.values(opened.houses.until)).size).toBeGreaterThan(1); expect(() => weeks(opened, 14)).not.toThrow();
  });
  it('is refused with half its books missing', () => {
    const good = json(start().houses), house = good.houses[0]!.house;
    for (const bad of [{ ...good, books: {} }, { ...good, until: {} }, { ...good, moves: 'many' }, { ...good, moves: [{ turn: 3, what: 'eaten', house }] }, { ...good, books: { ...good.books, [house]: { ...good.books[house]!, purse: -1 } } }]) expect(CHECKS['houses']!(bad)).not.toBeNull();
  });
});

describe('how it is told', () => {
  const g = start(), [one, two] = rivalsOf(g), who = { id: one!.riders[0]!.id, title: one!.riders[0]!.title }, other = { id: two!.riders[0]!.id, title: two!.riders[0]!.title };
  const move = (what: Move['what'], more: Partial<Move> = {}): Move => ({ turn: 9, what, house: one!.house, from: two!.house, who, crowns: 200, plan: 'build', ...more });
  const print = (moves: Move[], met = ''): string[] => comingsAndGoings(moves, rivalsOf(g), 9, 1, (id) => id === met);

  it('has words for everything, with nothing left to fill in', () => {
    for (const what of MOVE_KINDS) for (const style of STYLE_IDS) for (let seed = 0; seed < 8; seed++) for (const plan of ['build', 'glory', 'sell', 'again'] as const) {
      const line = tellMove(move(what, { plan }), style, seed); expect(line).not.toMatch(/[{}]|undefined/); expect(line).toMatch(/[.]$/);
    }
  });
  it('prints two at most, never two about one person, and those you know first', () => {
    const sold = move('sold'), broke = move('broke'), signed = move('signed', { who: other });
    expect(print([])).toEqual([]); expect(print([sold, broke])).toHaveLength(1); expect(print([sold, signed, move('left', { who: other })])).toHaveLength(2);
    expect(print([move('renewed')])).toEqual([]); expect(print([{ ...sold, turn: 8 }])).toEqual([]);
    expect(print([move('free'), move('signed', { who: other })], other.id)[0]).toContain(other.title);
  });
  it('says on the Rivals page how a house stands, who runs it and what it is after', () => {
    expect(standingText(1, 1)).toBe('The best riders of the seven.'); expect(standingText(3, 5)).toBe('The 3rd best riders of the seven, up from 5th when the season began.'); expect(standingText(7, 2)).toBe('The worst riders of the seven, down from 2nd when the season began.');
    const f = fortunesOf(weeks(g, 20), { house: one!.house }); expect(f.lord).toMatch(/runs it\.$/); expect(f.wants).not.toMatch(/undefined/); expect(f.news.length).toBeLessThanOrEqual(3);
    expect(Object.values(standings(rivalsOf(g))).sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});
