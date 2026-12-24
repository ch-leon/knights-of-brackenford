// The long memory: what goes in it, how it fades, what it answers, and that the house game writes in it and saves it.
import { describe, expect, it } from 'vitest';
import {
  answerPost, CHECKS, enterCompetition, finish, gameFrom, isOver, leaveThemToIt, newGame, nextWeek, onThisWeek, saveOf, sendAway, SYSTEMS, whyNot, type Game,
} from '../../src/knights/game';
import { letGo, SEASON, turnOf, wageBill } from '../../src/knights/house';
import {
  involving, knownTo, MAIN_EVENTS, MEMORY, newMemory, reasons, record, strength, tell, why, type Fact, type Memory, type Party,
} from '../../src/knights/memory';
import { TOURNEY_TUNING } from '../../src/knights/tourney';

const YOURS = 'lastlight-teal', YOU = { house: YOURS } as const;
const start = (seed = 7): Game => newGame({ seed, name: 'Brackenford', colours: YOURS });
const us = (...people: string[]): Party => ({ house: YOURS, people });
const PEOPLE = ['cael', 'bram', 'pip'].map((id) => ({ id, name: id[0]!.toUpperCase() + id.slice(1) }));
const unpaid = (weight = -2): Omit<Fact, 'turn'> => ({ what: 'unpaid', by: us(), to: us('cael'), weight });
const sold: Omit<Fact, 'turn'> = { what: 'sold', by: us(), to: us('cael'), other: { house: 'dragon', people: [] }, weight: -3 };

/** Out to text and back, through every check. */
function saved(game: Game): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}
const skipTo = (game: Game, week: number): Game => { let g = game; while (g.house.week !== week) g = nextWeek(g); return g; };
function ride(game: Game, competition: string, ids: string[]): Game {
  const done = enterCompetition(game, onThisWeek(game).find((o) => o.competition === competition)!.id, ids);
  if (!done.ok) throw new Error(done.message);
  let g = done.game;
  while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
  return finish(g).game;
}
const kinds = (m: Memory, id: string): string[] => involving(m, { person: id }).map((f) => f.what);

describe('the record', () => {
  it('counts an ordinary memory for half as much each season, and a scar the same for ever', () => {
    const [f, s] = record(newMemory(), 1, [unpaid(), sold], PEOPLE).facts as [Fact, Fact], year = SEASON.weeks;
    expect([strength(f, 1), strength(f, 1 + year), strength(f, 1 + 3 * year)]).toEqual([2, 1, 0.25]);
    expect(strength(s, 1 + 20 * year)).toBe(3);
  });

  it('keeps 400 ordinary ones, drops the faintest and oldest first, and never drops a scar', () => {
    let m = record(newMemory(), 1, [sold], PEOPLE);
    m = record(m, 1, [unpaid(-1), unpaid(-3)], PEOPLE);
    for (let turn = 2; turn <= MEMORY.most; turn++) m = record(m, turn, [unpaid(-3)], PEOPLE);
    const ordinary = m.facts.filter((f) => f.what === 'unpaid');
    expect(ordinary).toHaveLength(MEMORY.most);
    expect(ordinary.some((f) => f.weight === -1)).toBe(false);
    m = record(m, MEMORY.most + 1, [unpaid(-3)], PEOPLE);
    expect(m.facts).toHaveLength(MEMORY.most + 1);
    expect(m.facts[0]!.what).toBe('sold'); expect(m.facts[1]!.turn).toBe(2);
  });

  it('remembers the names of people who have left, and forgets those nothing is about', () => {
    let m = record(newMemory(), 1, [{ ...unpaid(-1), to: us('pip') }], PEOPLE);
    expect(m.names).toEqual({ pip: 'Pip' });
    for (let turn = 2; turn <= MEMORY.most + 1; turn++) m = record(m, turn, [unpaid(-3)], PEOPLE);
    expect(m.names).toEqual({ cael: 'Cael' });
  });

  it('gives the three that count most between two people, strongest first and then newest', () => {
    let m = newMemory();
    for (const [turn, weight] of [[1, -3], [2, -1], [3, -2], [4, -2]] as const) m = record(m, turn, [unpaid(weight)], PEOPLE);
    m = record(m, 4, [{ ...unpaid(-3), to: us('bram') }], PEOPLE);
    expect(reasons(m, { person: 'cael' }, YOU, 4).map((f) => f.turn)).toEqual([1, 4, 3]);
    expect(reasons(m, { person: 'cael' }, { person: 'bram' }, 4)).toEqual([]);
  });

  it('keeps a secret from whoever it was done to, until they are told', () => {
    const secret: Omit<Fact, 'turn'> = { ...sold, by: { house: 'dragon', people: ['bram'] }, knows: [us('pip')] };
    const [f] = record(newMemory(), 1, [secret], PEOPLE).facts as [Fact];
    expect(['bram', 'pip', 'cael'].map((person) => knownTo(f, { person }))).toEqual([true, true, false]);
    expect(knownTo(f, YOU)).toBe(false);
    const m = record(newMemory(), 1, [secret], PEOPLE);
    expect(reasons(m, { person: 'cael' }, { person: 'bram' }, 1)).toEqual([]);
    expect(reasons(m, { person: 'bram' }, { person: 'cael' }, 1)).toHaveLength(1);
  });

  it('files somebody who moved under the house they belonged to at the time', () => {
    let m = record(newMemory(), 1, [sold], PEOPLE);
    m = record(m, 5, [{ what: 'won', by: { house: 'dragon', people: ['cael'] }, to: { house: 'dragon', people: [] }, about: 'grand', weight: 3 }], PEOPLE);
    expect(kinds(m, 'cael')).toEqual(['sold', 'won']);
    expect(involving(m, { person: 'cael' }, YOU).map((f) => f.what)).toEqual(['sold']);
  });

  it('tells it in plain words', () => {
    let m = record(newMemory(), 12, [{ what: 'leftOut', by: us(), to: us('pip', 'cael'), other: us('bram'), about: 'grand', weight: -2 }], PEOPLE);
    expect(why(m, 'cael', YOU, 12, YOURS)).toEqual(['You left Cael out of the Grand Tourney and sent Bram. Season 1, week 12.']);
    expect(tell(m, m.facts[0]!, YOURS)).toContain('left Pip and Cael out');
    m = record(m, 13, [sold], PEOPLE);
    expect(why(m, 'cael', YOU, 13, YOURS)[0]).toBe('You sold Cael to the house of Dragon Knight. Season 2, week 1.');
  });
});

describe('the house game', () => {
  it('knows which events are the main ones', () => {
    expect(new Set(Object.keys(MAIN_EVENTS))).toEqual(new Set(Object.values(TOURNEY_TUNING.season.backbone)));
  });

  it('remembers a main event for whoever rode and the best of whoever could have, and no other event', () => {
    const early = ride(start(), 'goose', ['torra']);
    expect(early.memory).toEqual(newMemory());
    let g = ride(skipTo(start(), 4), 'quarterday', ['torra']);
    const place = g.competitions.finished.find((f) => f.id.includes('quarterday'))!.finishes[0]!.place;
    expect(g.memory.facts).toMatchObject([{ turn: 4, what: place === 1 ? 'won' : 'lost', by: us('torra'), to: us(), about: 'quarterday' }]);
    g = nextWeek(g);
    const [left] = g.memory.facts.filter((f) => f.what === 'leftOut');
    expect(left).toMatchObject({ turn: 4, by: us(), other: us('torra') });
    // Pip is a beginner, and not among the three best for it.
    expect([...left!.to.people].sort()).toEqual(['aldous', 'cael']);
  });

  it('remembers it when you walk out halfway and they finish without you', () => {
    const g = skipTo(start(), 4), done = enterCompetition(g, onThisWeek(g).find((o) => o.competition === 'quarterday')!.id, ['pip']);
    if (!done.ok) throw new Error(done.message);
    const next = nextWeek(done.game);
    expect(kinds(next.memory, 'pip').filter((k) => k !== 'leftOut' && k !== 'felt')).toHaveLength(1);
    expect(next.memory.facts.find((f) => f.what === 'leftOut')!.to.people).not.toContain('pip');
  });

  it('counts nobody sent as the best three left out, but not in a house too poor to go or a knight who was hurt', () => {
    const g = skipTo(start(), 4), hurt = { ...g, house: { ...g.house, hurt: { cael: turnOf(g.house) + 3 } } };
    const [left] = nextWeek(hurt).memory.facts;
    expect([...left!.to.people].sort()).toEqual(['aldous', 'pip', 'torra']); expect(left!.other).toBeUndefined();
    expect(why(nextWeek(hurt).memory, 'pip', YOU, 5, YOURS)).toEqual(['You left Pip out of the Quarter-Day Tourney and sent nobody. Season 1, week 4.']);
    expect(nextWeek({ ...g, house: { ...g.house, crowns: 0 } }).memory.facts.some((f) => f.what === 'leftOut')).toBe(false);
  });

  it("doesn't call a rest being left out", () => {
    const g = skipTo(start(), 4), [left] = nextWeek({ ...g, legs: { tiredness: { cael: TOURNEY_TUNING.legs.from.tired, pip: TOURNEY_TUNING.legs.from.spent } } }).memory.facts;
    expect([...left!.to.people].sort()).toEqual(['aldous', 'torra']);
  });

  it("doesn't call a knight left out of a Grand Tourney they had no place in", () => {
    let g = skipTo(start(), 12);
    // Torra has earned a place and takes it, so there is none for a local hero.
    g = { ...g, circuit: { ...g.circuit, points: { ...g.circuit.points, torra: 9999 } } };
    expect(whyNot(g, onThisWeek(g).find((o) => o.competition === 'grand')!, 'pip')).not.toBeNull();
    g = nextWeek(ride({ ...g, house: { ...g.house, crowns: 900 } }, 'grand', ['torra']));
    expect(g.memory.facts.filter((f) => f.what === 'leftOut' && f.about === 'grand')).toEqual([]);
  });

  it('remembers unpaid wages, once a week for everybody', () => {
    const g = start(), broke = nextWeek({ ...g, house: { ...g.house, crowns: 0 } });
    expect(broke.house.owed).toBeGreaterThan(0);
    expect(broke.memory.facts).toEqual([{ turn: 1, what: 'unpaid', by: us(), to: us(...g.house.knights.map((k) => k.id)), weight: -2 }]);
    expect(nextWeek({ ...broke, house: { ...broke.house, crowns: 5 * wageBill(broke.house) } }).memory.facts).toHaveLength(1);
  });

  it('remembers a knight you sent away, and changes nothing else about how they go', () => {
    const g = start(), gone = sendAway(g, 'cael'), plain = letGo(g.house, 'cael');
    if (!gone.ok || !plain.ok) throw new Error('He should be free to go');
    expect(gone.game.house).toEqual(plain.house);
    expect(why(gone.game.memory, 'cael', YOU, 1, YOURS)).toEqual(['You sent Cael away. Season 1, week 1.']);
    expect(sendAway(g, 'nobody').ok).toBe(false);
  });

  it('remembers a knight you sold, and who to, for good', () => {
    const g = start(), house = g.neighbours.neighbours[0]!.house;
    const offered: Game = { ...g, neighbours: { ...g.neighbours, post: [{ letter: 'bills-buy', house, turn: 1, details: { knight: 'Cael', price: '100' }, offer: { knightId: 'cael', crowns: 100 } }] } };
    const done = answerPost(offered, 'bills-buy', 0), kept = answerPost(offered, 'bills-buy', 1);
    if (!done.ok || !kept.ok) throw new Error('The letter should be answerable');
    expect(done.game.memory.facts).toEqual([{ turn: 1, what: 'sold', by: us(), to: us('cael'), other: { house, people: [] }, weight: -3 }]);
    expect(strength(done.game.memory.facts[0]!, 999)).toBe(3);
    expect(kept.game.memory).toEqual(newMemory());
  });
});

describe('in the save', () => {
  it('comes back with a whole season in it and gives the same answers', () => {
    let g = start();
    for (let i = 0; i < SEASON.weeks; i++) {
      if (g.house.week === 2) { const gone = sendAway(g, 'cael'); if (gone.ok) g = gone.game; }
      if (g.house.week === 4) g = ride(g, 'quarterday', ['torra']);
      if (g.house.week === 9) g = { ...g, house: { ...g.house, crowns: 0 } };
      g = nextWeek(g);
    }
    expect(new Set(g.memory.facts.map((f) => f.what)).size).toBeGreaterThanOrEqual(4);
    const back = saved(g), now = turnOf(g.house);
    expect(back.memory).toEqual(g.memory);
    for (const id of ['torra', 'pip', 'cael', 'aldous']) {
      const said = why(g.memory, id, YOU, now, YOURS);
      expect(said.length, id).toBeGreaterThan(0);
      expect(why(back.memory, id, YOU, now, YOURS)).toEqual(said);
    }
  });

  it("opens a save from before it with nothing remembered and nothing else changed", () => {
    const g = nextWeek(start()), { sections } = JSON.parse(JSON.stringify(saveOf(g))) as ReturnType<typeof saveOf>, { memory: _, ...older } = sections;
    expect(gameFrom(older)).toEqual({ ...g, memory: newMemory() });
  });

  it('leaves alone a kind of fact from a newer version, and refuses rubbish', () => {
    const check = SYSTEMS.find((s) => s.id === 'memory')!.check, good = record(newMemory(), 3, [sold], PEOPLE);
    const newer = { ...good, facts: [{ ...good.facts[0]!, what: 'knighted' as Fact['what'] }] };
    expect(check(newer)).toBeNull();
    expect(involving(newer, { person: 'cael' })).toEqual([]);
    expect(record(newer, 4, [unpaid()], PEOPLE).facts).toHaveLength(2);
    for (const bad of [{ turn: 0 }, { weight: 0 }, { weight: 4 }, { by: { house: 'nowhere', people: [] } }, { knows: 'pip' }]) expect(check({ ...good, facts: [{ ...good.facts[0]!, ...bad }] }), JSON.stringify(bad)).not.toBeNull();
  });

  it('stays small', () => {
    let m = newMemory(); const twelve = Array.from({ length: 12 }, (_, i) => ({ id: `r${(1e9 + i).toString(36)}`, name: 'Bartholomew' }));
    for (let turn = 1; turn <= 500; turn++) m = record(m, turn, [{ ...unpaid(), to: us(...twelve.map((p) => p.id)) }], twelve);
    expect(JSON.stringify(m).length).toBeLessThan(120_000);
  });
});
