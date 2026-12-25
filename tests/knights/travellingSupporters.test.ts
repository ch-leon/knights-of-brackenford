import { test } from 'vitest';
import assert from 'node:assert/strict';
import { enterCompetition, finish, isOver, leaveThemToIt, newGame, settle, type Game } from '../../src/knights/game';
import { movePlot, turnOf } from '../../src/knights/house';
import { numbersOf, suitability, type Offer } from '../../src/knights/tourney';
import { supporters } from './supporterWatch';
import { options, recordTrip, type Trip } from './travellingSupporters';

// Use real residents, entry modifiers and the event's actual draw. Dunnock makes arrows.
function fixture(competition: Offer['competition'] = 'pigfair', week = 3) {
  const start = newGame({ seed: 1, name: 'Bot', colours: 'lastlight-teal' });
  const house = movePlot(start.house, { from: 'wild', to: 'you', why: 'quest', plot: 'rows' }).house;
  const village = settle(settle(settle({ ...start, house }, 'dunnock', 'crooked'), 'pike', 'damp'), 'tull', 'rows');
  const season = 5;
  const offer: Offer = { id: 's5-w' + week + '-' + competition, week, season, competition, seed: 123 };
  const knights = house.knights.map((k) => {
    const value = k.id === 'torra' ? 47 : 49;
    return { ...k, stats: { strength: value, speed: value, defense: value, melee: value, piety: competition === 'popinjay' ? 4 : value, archery: 96 } };
  });
  const before: Game = {
    ...village, house: { ...house, season, week, knights }, legs: { tiredness: { torra: 60, cael: 60, pip: 90 } },
    liege: { ...start.liege, decree: { ...start.liege.decree, season, id: 'lefthanded', answer: 'obey' } },
    competitions: { ...start.competitions, season, calendar: [offer] },
  };
  const enter = (...ids: string[]) => {
    const entry = enterCompetition(before, offer.id, ids);
    if (!entry.ok) throw Error(entry.message);
    return entry.game;
  };
  return { before, enter, offer };
}

const entrant = (game: Game, id: string) => game.competitions.running!.entrants.find((e) => e.id === id)!;

test('hard uses the actual entry after the decree and supports only the selected rider', () => {
  const { before, enter, offer } = fixture();
  const entered = enter('cael', 'torra');
  assert.equal(suitability(numbersOf(offer), entrant(entered, 'torra')), 40);
  assert.equal(suitability(numbersOf(offer), entrant(entered, 'cael')), 42);
  const { watch, trips } = supporters('hard', 2);
  const helped = watch.entered!(before, entered);
  assert.equal(trips[0]!.rider, 'torra');
  assert.deepEqual(trips[0]!.families, ['hobb', 'dunnock', 'pike', 'tull']);
  assert.equal(entrant(entered, 'torra').stats.melee, 34);
  assert.equal(entrant(helped, 'torra').stats.melee, 36);
  assert.equal(entrant(helped, 'torra').legs, 'tired');
  for (const e of entered.competitions.running!.entrants) if (e.id !== 'torra') assert.equal(entrant(helped, e.id), e);
  assert.equal(helped.house, entered.house);
  assert.equal(helped.legs, before.legs);
  let game = helped;
  while (!isOver(game.competitions.running!)) game = leaveThemToIt(game);
  assert.equal(finish(game).game.legs.tiredness['torra'], 90);
});

test('hard uses the advertised trial level and preserves selection order', () => {
  const { before, enter } = fixture();
  const entered = enter('cael', 'torra');
  const { watch, trips } = supporters('hard', 4, (_, base) => base + 1);
  watch.entered!(before, entered);
  assert.equal(trips[0]!.rider, 'cael');
});

test('support keeps the archery cap, the stat floor and the Spent penalty', () => {
  const { before, enter } = fixture('popinjay');
  const game = enter('torra');
  const { watch, trips } = supporters('now', 4);
  assert.equal(entrant(game, 'torra').stats.archery, 94);
  const adjusted = entrant(watch.entered!(before, game), 'torra');
  assert.equal(adjusted.stats.archery, 98);
  assert.equal(entrant(game, 'torra').stats.piety, 1);
  assert.equal(adjusted.stats.piety, 3);
  const spent = enter('pip');
  assert.equal(supporters('now', 4).watch.entered!(before, spent), spent);
  assert.equal(entrant(spent, 'pip').stats.archery, 84);
  assert.equal(trips.length, 1);
});

test('a family moving in today cannot complete the four or spend the trip', () => {
  const { before, enter } = fixture();
  const moving = { ...before, families: { ...before.families, here: before.families.here.map((s) =>
    s.id === 'tull' ? { ...s, settled: turnOf(before.house) } : s) } };
  const first = enterCompetition(moving, before.competitions.calendar[0]!.id, ['torra']);
  if (!first.ok) throw Error(first.message);
  const { watch, eligible, trips } = supporters('now', 2);
  assert.equal(watch.entered!(moving, first.game), first.game);
  assert.equal(eligible.length, 0);
  watch.entered!(before, enter('torra'));
  assert.equal(trips.length, 1);
});

test('count eligible events after spending and while declining, but spend only once per quarter', () => {
  const now = supporters('now', 2), decline = supporters('decline', 2);
  for (const week of [2, 3, 4]) {
    const { before, enter } = fixture('pigfair', week);
    const entered = enter('torra');
    now.watch.entered!(before, entered);
    assert.equal(decline.watch.entered!(before, entered), entered);
  }
  assert.equal(now.eligible.length, 3);
  assert.equal(now.eligibleQuarters.size, 2);
  assert.equal(now.opportunities.length, 2);
  assert.deepEqual(now.trips.map((t) => t.week), [2, 4]);
  assert.equal(decline.opportunities.length, 3);
  assert.deepEqual(decline.eligible, now.eligible);
  assert.equal(decline.trips.length, 0);
});

test('a local hero can start without qualifying and an earned place counts even when unused', () => {
  const { before, enter } = fixture('grand', 12);
  const { watch, qualifications, eligible } = supporters('now', 4);
  watch.week(before);
  const grand = enter('torra');
  assert.equal(watch.entered!(before, grand), grand);
  assert.equal(eligible.length, 0);
  assert.equal(qualifications.length, 0);
  watch.week({ ...before, circuit: { ...before.circuit, points: { torra: 15, cael: 8 } } });
  assert.deepEqual(qualifications, [5, 5]);
});

test('the recorded trip survives JSON and cannot be reused within its quarter', () => {
  const { before, enter, offer } = fixture();
  const { watch, trips } = supporters('now', 4);
  watch.entered!(before, enter('torra'));
  const last: Trip = JSON.parse(JSON.stringify(trips[0]));
  const day = { season: offer.season, week: offer.week, offer, level: 41,
    families: last.families.map((id) => ({ id, available: true, mood: 'settled' })),
    mine: [{ id: 'cael', legs: 'tired' as const, rating: 42 }] };
  assert.equal(recordTrip(day, last, 4, 'cael', true), last);
  assert.equal(options({ ...day, season: day.season + 1 }, last, 4).length, 1);
  for (const competition of ['quarterday', 'grand']) assert.deepEqual(options({ ...day, offer: { ...offer, competition } }, null, 4), []);
});
