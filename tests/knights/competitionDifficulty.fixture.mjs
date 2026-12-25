// Run directly with Node 24. This is a rule check, outside the full career survey.
import assert from 'node:assert/strict';
import test from 'node:test';
import { trialLevels } from './competitionDifficulty.ts';

const offer = Object.freeze({ season: 10, competition: 'quarterday' });
const capped = Object.freeze({ curve: 'capped', arm: 'both' });
const unchanged = { field: 50, selection: 50 };

test('control and default keep the base level even after an experimental call', () => {
  assert.deepEqual(trialLevels(offer, 50, capped), { field: 54.5, selection: 54.5 });
  assert.deepEqual(trialLevels(offer, 50), unchanged);
  assert.deepEqual(trialLevels(offer, 50, { ...capped, arm: 'control' }), unchanged);
});

test('an eligible rider rated 46 who will risk eight points can be filtered out by selection alone', () => {
  for (const [arm, field, enters] of [
    ['control', 50, true], ['field', 54.5, true], ['selection', 50, false], ['both', 54.5, false],
  ]) {
    const result = trialLevels(offer, 50, { ...capped, arm });
    assert.equal(result.field, field);
    assert.equal(46 >= result.selection - 8, enters);
  }
});

test('halves are exact and the cap only matters after season ten', () => {
  for (const [season, half, limited] of [[1, 50, 50], [2, 50.5, 50.5], [10, 54.5, 54.5], [11, 55, 54.5], [15, 57, 54.5]]) {
    const current = { ...offer, season };
    assert.deepEqual(trialLevels(current, 50, { ...capped, curve: 'half' }), { field: half, selection: half });
    assert.deepEqual(trialLevels(current, 50, capped), { field: limited, selection: limited });
  }
});

test('all curves preserve the Novices and the level funded by the host', () => {
  for (const curve of ['half', 'capped', 'protectLocal']) {
    const trial = { ...capped, curve };
    assert.deepEqual(trialLevels({ ...offer, competition: 'novices' }, 36, trial), { field: 36, selection: 36 });
    assert.deepEqual(trialLevels({ ...offer, hosted: { level: 58 } }, 58, trial), { field: 58, selection: 58 });
  }
});

test('local protection uses the original level and excludes exactly 45', () => {
  const protectedTrial = { ...capped, curve: 'protectLocal' };
  assert.equal(trialLevels(offer, 44, protectedTrial).field, 44);
  assert.equal(trialLevels(offer, 45, protectedTrial).field, 49.5);
  assert.equal(trialLevels(offer, 44, capped).field, 48.5);
});

test('missing levels and invalid season numbers fail early', () => {
  for (const season of [0, -1, 1.5, undefined]) assert.throws(() => trialLevels({ ...offer, season }, 50, capped), RangeError);
  assert.throws(() => trialLevels(offer, NaN, capped), RangeError);
});
