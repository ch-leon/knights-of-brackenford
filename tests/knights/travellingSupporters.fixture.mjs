import { test } from 'node:test';
import assert from 'node:assert/strict';
import { options, recordTrip, penalty, botChoice } from './travellingSupporters.ts';

const families = ['hobb', 'tull', 'vane', 'cole'].map((id, i) => ({ id, mood: i ? 'settled' : 'devoted', available: true }));
const day = { season: 2, week: 3, offer: { id: 's2-w3-pigfair', competition: 'pigfair' }, families, level: 41,
  mine: [{ id: 'pip', legs: 'tired', rating: 45 }, { id: 'cael', legs: 'tired', rating: 40 }, { id: 'torra', legs: 'spent', rating: 30 }] };

test('four distinct happy families available to travel', () => {
  for (const fourth of [families[0], { ...families[3], mood: 'content' }, { ...families[3], available: false }]) {
    assert.deepEqual(options({ ...day, families: [...families.slice(0, 3), fourth] }, null, 2), []);
  }
  assert.deepEqual(options(day, null, 2).map((t) => t.rider), ['pip', 'cael']);
});

test('exclude championship and home events, fresh, fine and spent riders', () => {
  for (const offer of [{ ...day.offer, hosted: {} }, { ...day.offer, competition: 'grand' }, { ...day.offer, competition: 'quarterday' }]) {
    assert.deepEqual(options({ ...day, offer }, null, 4), []);
  }
  for (const legs of ['fresh', 'fine', 'spent']) assert.deepEqual(options({ ...day, mine: [{ ...day.mine[0], legs }] }, null, 4), []);
});

test('the bots can pass, take the first rider or save support for a hard draw', () => {
  const choices = options(day, null, 2);
  assert.equal(botChoice(day, choices, 'decline'), null);
  assert.equal(botChoice(day, choices, 'now'), 'pip');
  assert.equal(botChoice(day, choices, 'hard'), 'cael');
  assert.equal(botChoice({ ...day, level: 35 }, choices, 'hard'), null);
});

test('decline, refused entry and an ineligible pick each leave the trip available', () => {
  assert.equal(recordTrip(day, null, 2, null, true), null);
  assert.equal(recordTrip(day, null, 2, 'pip', false), null);
  assert.equal(recordTrip(day, null, 2, 'torra', true), null);
});

test('spend one trip per quarter and remember it after reloading', () => {
  let trip = null;
  for (let week = 1; week <= 12; week++) {
    const d = { ...day, week };
    const previous = trip;
    trip = recordTrip(d, previous, 4, 'pip', true);
    assert.equal(trip.week, 1 + Math.floor((week - 1) / 3) * 3);
    trip = JSON.parse(JSON.stringify(trip));
    assert.equal(recordTrip(d, trip, 4, 'cael', true), trip);
    assert.deepEqual(options({ ...d, offer: { ...d.offer, id: 'another' } }, trip, 4), []);
  }
  assert.equal(options({ ...day, season: 3, week: 1 }, trip, 2).length, 2);
});

test('relief is specific to the selected event and rider and leaves the legs state intact', () => {
  const original = structuredClone(day);
  for (const relief of [2, 4]) {
    const trip = recordTrip(day, null, relief, 'cael', true);
    assert.equal(penalty(day, trip, 'cael', 'tired', 5), 5 - relief);
    assert.equal(penalty(day, trip, 'cael', 'spent', 15), 15);
    assert.equal(penalty(day, trip, 'pip', 'tired', 5), 5);
    for (const other of [{ ...day, week: 4 }, { ...day, season: 3 }, { ...day, offer: { ...day.offer, id: 'other' } }]) {
      assert.equal(penalty(other, trip, 'cael', 'tired', 5), 5);
    }
  }
  assert.deepEqual(day, original);
});
