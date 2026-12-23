// A double tap must not press the button that the first tap brought up.
import { describe, expect, it } from 'vitest';
import { DOUBLE, doubles } from '../../src/knights/ui/oneTap';

const spot = { x: 700, y: 350 };

describe('a double tap', () => {
  it('does not press what the first tap brought up, and nor does a third', () => {
    const stray = doubles();
    expect(stray({ ...spot, at: 1000, on: 'Delete' })).toBe(false);
    expect(stray({ ...spot, at: 1150, on: 'Sure?' })).toBe(true);
    expect(stray({ ...spot, at: 1300, on: 'Sure?' })).toBe(true);
  });
  it('is over once there has been time to read the new button', () => {
    const stray = doubles();
    stray({ ...spot, at: 1000, on: 'Delete' });
    expect(stray({ ...spot, at: 1000 + DOUBLE.ms, on: 'Sure?' })).toBe(false);
  });
  it('leaves quick taps on one button alone', () => {
    const stray = doubles();
    expect([0, 120, 240].map((ms) => stray({ ...spot, at: 1000 + ms, on: 'Another' }))).toEqual([false, false, false]);
  });
  it('lets somebody tapping away at one spot through once the wait is over', () => {
    const stray = doubles();
    expect(stray({ ...spot, at: 1000, on: 'Skip' })).toBe(false);
    // Four taps a second on the button that took its place: only the ones inside the wait are ignored.
    expect([250, 500, 750, 1000].map((ms) => stray({ ...spot, at: 1000 + ms, on: 'Carry on' }))).toEqual([true, false, false, false]);
  });
  it('leaves two thumbs on two buttons alone', () => {
    const stray = doubles();
    stray({ ...spot, at: 1000, on: 'Torra' });
    expect(stray({ x: spot.x - 200, y: spot.y, at: 1100, on: 'Ride' })).toBe(false);
  });
});
