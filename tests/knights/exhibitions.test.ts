import { test } from 'vitest';
import assert from 'node:assert/strict';
import { atTheTable } from '../../src/knights/bonds';
import { enterCompetition, finish, isOver, leaveThemToIt, newGame, nextWeek, onThisWeek, type Game } from '../../src/knights/game';
import { bonded, change, knightIn, send, turnOf, wageBill, whereabouts } from '../../src/knights/house';
import { addRoom } from '../../src/knights/keep';
import { makeRng } from '../../src/utils/rng';
import { exhibitions, checkSurvey, line, type Choice } from './exhibitions';

const installed = process.env['EXHIBITION_OVERLAY'] === '1';

function fixture(choice: Choice, startFull = true) {
  const pilot = exhibitions({ week: (g) => g, after: () => {} }, choice, 4);
  let g = newGame({ seed: 1, name: 'Exhibition fixture', colours: 'lastlight-teal' });
  g = { ...g, house: change(g.house, { crowns: 10000 }, 'Test fixture') };
  const empty = g;
  for (const room of ['maps', 'library', 'hall', 'guests'] as const) {
    const added = addRoom(g, room);
    if (!added.ok) throw Error(added.message);
    g = added.game;
  }
  pilot.watch.week(startFull ? g : empty);
  // Give Cael a genuine start, so Pip is below the mean on the decision day.
  const entered = enterCompetition(g, onThisWeek(g)[0]!.id, ['cael']);
  if (!entered.ok) throw Error(entered.message);
  g = entered.game;
  while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
  pilot.watch.after(g.competitions.running!);
  g = finish(g).game;
  while (g.house.week < 6) g = nextWeek(g);
  const friends = atTheTable(g.house.knights, { friends: ['pip', 'cael'], mended: [], quarrel: null }, turnOf(g.house), makeRng(2));
  const base = { ...g, house: bonded(g.house, friends) };
  return { ...pilot, base, alone: g };
}

for (const fee of [150, 300] as const) test('charge ' + fee + ' once, reserve both riders and use the existing company rule', () => {
  const { base, watch, report } = fixture(fee);
  const paid = watch.week(base);
  assert.equal(paid.house.crowns, base.house.crowns - fee);
  assert.equal(paid.house.diary.lines.filter((l) => l.text === line)[0]?.crowns, -fee);
  assert.equal(paid.house.tally.spent, base.house.tally.spent + fee);
  assert.equal(paid.house.tally.earned, base.house.tally.earned);
  assert.equal(paid.house.tally.ridden, base.house.tally.ridden);
  assert.equal(paid.competitions, base.competitions);
  assert.equal(paid.quests, base.quests);
  assert.equal(paid.circuit, base.circuit);
  assert.equal(paid.memory, base.memory);
  assert.equal(watch.week(paid), paid);
  const after = nextWeek(paid), declined = nextWeek(base);
  for (const id of ['pip', 'cael']) {
    assert.equal(whereabouts(paid.house, id).at, 'busy');
    assert.equal(whereabouts(after.house, id).at, 'home');
    assert.equal(after.legs.tiredness[id], (base.legs.tiredness[id] ?? 0) + 30);
    assert.equal(after.circuit.points[id], declined.circuit.points[id]);
    assert.equal(knightIn(after.house, id)!.xp, knightIn(base.house, id)!.xp);
  }
  assert.equal(enterCompetition(paid, onThisWeek(paid)[0]!.id, ['pip']).ok, false);
  assert.deepEqual(after.circuit.counted, declined.circuit.counted);
  assert.deepEqual(after.competitions.finished, declined.competitions.finished);
  assert.deepEqual(knightIn(after.house, 'pip')!.loyalty.had, installed ? [{ id: 'company', turn: turnOf(base.house) }] : []);
  assert.equal(knightIn(declined.house, 'pip')!.loyalty.wants, 'company');
  watch.week(after);
  assert.equal(report.outings.length, 1);
  assert.equal(report.outings[0]!.rider, 'pip');
  assert.deepEqual(report.outings[0]!.granted, installed ? ['pip'] : []);
});

test('declining is the exact input and the next week is unchanged', () => {
  const { base, watch, report } = fixture('save');
  const snapshot = structuredClone(base);
  const declined = watch.week(base);
  assert.equal(declined, base);
  assert.deepEqual(nextWeek(declined), nextWeek(snapshot));
  assert.deepEqual(report.affordable300, [1]);
  assert.deepEqual(report.outings, []);
});

test('no automatic purchase without a wish, friend, time, health, or reserves', () => {
  const { watch, base, alone, report } = fixture(300);
  const noWish: Game = { ...base, house: { ...base.house, knights: base.house.knights.map((k) => ({ ...k, loyalty: { ...k.loyalty, wants: 'name' } })) } };
  const debt = { ...base, house: { ...base.house, owed: 1 } };
  const short = { ...base, house: { ...base.house, crowns: 4 * wageBill(base.house) + 299 } };
  const tired = { ...base, legs: { tiredness: { pip: 60 } } };
  const hurt = { ...base, house: { ...base.house, hurt: { pip: turnOf(base.house) + 1 } } };
  const sent = send(base.house, ['cael'], { kind: 'court', id: 'case', title: 'Test' });
  if (!sent.ok) throw Error(sent.message);
  for (const g of [alone, noWish, debt, short, tired, hurt, { ...base, house: sent.house }]) assert.equal(watch.week(g), g);
  assert.deepEqual(report.outings, []);
  assert.deepEqual(report.affordable150, [1]);
  assert.deepEqual(report.affordable300, []);
  const exact = { ...short, house: { ...short.house, crowns: short.house.crowns + 1 } };
  assert.equal(watch.week(exact).house.crowns, 4 * wageBill(base.house));
});

test('no offer in the completion season or Grand week, and no survey without confirmation', () => {
  const { base, watch } = fixture(150, false);
  assert.equal(watch.week(base), base);
  const full = fixture(150);
  const grand = { ...full.base, house: { ...full.base.house, week: 12 } };
  assert.equal(full.watch.week(grand), grand);
  assert.throws(() => checkSurvey('capped', 'control', 'decline', 150));
  assert.throws(() => checkSurvey('half', 'both', 'decline', 150));
  assert.throws(() => checkSurvey('capped', 'both', 'now', 150));
  if (!process.env['CAPPED_SURPLUS_CONFIRMED']) assert.throws(() => checkSurvey('capped', 'both', 'decline', 150));
});
