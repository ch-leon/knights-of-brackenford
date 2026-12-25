// The house game with no screens: starting, entering, the week turning, and a save that comes back the same.
import { describe, expect, it } from 'vitest';
import {
  callIn, canEnter, chances, CHECKS, checkCompetitions, checkHouse, enterCompetition, finish, finishedIn, gameFrom, hear, isOver, latest, leaveThemToIt, LINES, newGame, nextWeek,
  onThisWeek, playable, rideCall, riderIn, saveOf, sportFor, SCREENS, SYSTEMS, toMine, whyNot, whyNotEnter, type Game,
} from '../../src/knights/game';
import { SEASON, turnOf, whereabouts } from '../../src/knights/house';
import { COMPETITION_NUMBERS, seasonCalendar, SPORTS } from '../../src/knights/tourney';

const start = (seed = 7): Game => newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
/** Out to text and back, as a save does it, through every check. */
function saved(game: Game): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}
const must = (done: ReturnType<typeof enterCompetition>): Game => { if (!done.ok) throw new Error(done.message); return done.game; };

/** Enter everything that will have anybody, make every call, and be paid. */
function playWeek(game: Game, each: (g: Game) => Game = (g) => g): Game {
  let g = game;
  for (const offer of onThisWeek(g)) {
    const { enter: [fewest] } = COMPETITION_NUMBERS[offer.competition];
    const free = g.house.knights.filter((k) => whyNot(g, offer, k.id) === null).slice(0, fewest).map((k) => k.id);
    if (!canEnter(g, offer) || whyNotEnter(g, offer, free) !== null) continue;
    g = must(enterCompetition(g, offer.id, free));
    for (let i = 0; !isOver(g.competitions.running!); i++) {
      g = toMine(g);
      if (isOver(g.competitions.running!)) break;
      g = each(callIn(g, SPORTS[sportFor(offer.competition)].calls[i % 3]!).game);
    }
    g = finish(g).game;
    expect(finishedIn(g, offer.id)).toBeDefined();
  }
  return g;
}

describe('the opening of a new house', () => {
  it('is a goose on its own, then a pig fair and one more joust that anybody can enter', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const year = seasonCalendar(seed, 1), on = (week: number): string[] => year.filter((o) => o.week === week).map((o) => o.competition);
      expect(on(1)[0]).toBe('goose'); expect(on(2)[0]).toBe('pigfair');
      expect(on(1)).toHaveLength(1); expect(on(2)).toHaveLength(2);
      expect(['bridge', 'cheese', 'grudge']).toContain(on(2)[1]);
    }
    expect(new Set(Array.from({ length: 40 }, (_, seed) => seasonCalendar(seed, 2)[0]!.competition)).size).toBeGreaterThan(2);
  });

  it('only offers what there is a screen for', () => {
    for (let seed = 1; seed <= 60; seed++) for (const season of [1, 2, 3]) {
      const { calendar } = newGame({ seed, name: 'B', colours: 'dragon' }).competitions;
      expect(calendar.every((o) => playable(o.competition))).toBe(true);
      const later = seasonCalendar(seed, season, calendar.map((o) => o.competition));
      expect(later.length).toBe(9 * 2 + 3 * 2 - (season === 1 ? 1 : 0));
    }
  });

  it('gives odds without changing anything', () => {
    const g = start(), offer = onThisWeek(g)[0]!, odds = chances(g, offer, ['torra'])!;
    expect(odds.win).toBeGreaterThan(0.35); expect(odds.win).toBeLessThan(0.9);
    expect(g).toEqual(start());
  });
});

describe('competing', () => {
  it('takes the fee and the knight, one at a time, and pays once', () => {
    let g = start(); g = nextWeek(g);
    const [fair] = onThisWeek(g), purse = g.house.crowns;
    g = must(enterCompetition(g, fair!.id, ['torra']));
    expect(g.house.crowns).toBe(purse - 5);
    expect(whereabouts(g.house, 'torra').at).toBe('busy');
    expect(enterCompetition(g, onThisWeek(g)[1]!.id, ['aldous'])).toMatchObject({ ok: false });
    while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
    const { game, result } = finish(g);
    expect(game.house.crowns).toBe(purse - 5 + result.crowns);
    expect(enterCompetition(game, fair!.id, ['aldous'])).toMatchObject({ ok: false });
    expect(whyNot(game, onThisWeek(game)[1]!, 'torra')).toMatch(/^Busy/);
  });

  it('takes your knights in with their own traits, and keeps them in the save', () => {
    const traits = ['iron-seat', 'geese'], fresh = nextWeek(start()), { house } = fresh;
    let g: Game = { ...fresh, house: { ...house, knights: house.knights.map((k) => (k.id === 'torra' ? { ...k, traits } : k)) } };
    g = must(enterCompetition(g, onThisWeek(g)[0]!.id, ['torra']));
    for (const game of [g, saved(g)]) expect(game.competitions.running!.entrants.find((e) => e.id === 'torra')!.traits).toEqual(traits);
  });

  it('can be left at any pass and picked up at the same one', () => {
    let g = start(); g = must(enterCompetition(g, onThisWeek(g)[0]!.id, ['torra']));
    const a = rideCall(g, 'high'), b = rideCall(saved(a.game), 'spur'), c = rideCall(a.game, 'spur');
    expect(b.joust).toEqual(c.joust);
  });

  it('is finished for you if the week ends first', () => {
    let g = start(); const [goose] = onThisWeek(g);
    g = nextWeek(must(enterCompetition(g, goose!.id, ['torra'])));
    expect(g.competitions.running).toBeNull();
    expect(finishedIn(g, goose!.id)!.crowns).toBeGreaterThanOrEqual(15);
    expect(JSON.stringify(latest(g))).toMatch(/Torra/);
  });

  it('can draw everybody who turns up, the same way every time', () => {
    let g = start(); g = must(enterCompetition(nextWeek(g), onThisWeek(nextWeek(g))[0]!.id, ['pip']));
    const c = g.competitions.running!;
    for (const e of c.entrants) { const r = riderIn(g, c, e.id); expect(r.look).toBeTruthy(); expect(r.traits).toEqual(e.traits); expect(riderIn(saved(g), c, e.id)).toEqual(r); }
  });
});

describe('a season', () => {
  it('plays twelve weeks and starts another, saving before every pass', { timeout: 30_000 }, () => {
    for (const seed of [1, 2, 3]) {
      let g = start(seed);
      for (let week = 1; week <= SEASON.weeks; week++) {
        expect(g.house.week).toBe(week);
        g = saved(nextWeek(playWeek(g, saved)));
        expect(latest(g)).toMatchObject({ season: 1, week });
      }
      expect(turnOf(g.house)).toBe(13);
      expect(g.house).toMatchObject({ season: 2, week: 1 });
      expect(g.competitions).toMatchObject({ season: 2, running: null, finished: [] });
      expect(g.house.seasons[0]!.ridden).toBeGreaterThan(8);
      expect(g.crier.back.length).toBeLessThan(12);
    }
  });
});

describe('the list of systems', () => {
  it('has no two screens or sections with one name', () => {
    for (const ids of [SCREENS.map((s) => s.id), SYSTEMS.map((s) => s.id)]) expect(new Set(ids).size).toBe(ids.length);
  });
  it('opens a house saved before quests paid in full, and turns its season', () => {
    const { sections } = saveOf(start()), { land: _, patrons: __, waiting: ___, ...old } = sections.house as Game['house'];
    expect(checkHouse(old)).toBeNull();
    let g = gameFrom({ ...sections, house: old })!;
    expect(g).toEqual(start());
    for (let i = 0; i < SEASON.weeks; i++) g = nextWeek(g);
    expect(g.house.season).toBe(2);
    for (const bad of [{ land: -1 }, { land: 3 }, { land: { plots: {}, away: {} } }, { waiting: 2 }, { patrons: { 'the uncle': 'lots' } }]) expect(checkHouse({ ...start().house, ...bad })).not.toBeNull();
  });
  it('starts a system fresh when an older save has never heard of it, and refuses rubbish', () => {
    const { sections } = saveOf(start()), { crier: _, ...older } = sections;
    expect(gameFrom(older)).toEqual(start());
    expect(gameFrom({})).toBeNull();
    for (const s of SYSTEMS) for (const bad of [null, 3, {}, []]) expect(s.check(bad), s.id).not.toBeNull();
    expect(checkHouse({ ...start().house, week: 13 })).not.toBeNull();
    expect(checkCompetitions({ ...start().competitions, running: {} })).not.toBeNull();
  });
});

describe('the steward', () => {
  it('says each line once, and briefly', () => {
    const first = hear(start(), 'week')!;
    expect(hear(first.game, 'week')).toBeNull();
    for (const line of Object.values(LINES)) expect(line.length, line).toBeLessThanOrEqual(90);
  });
});
