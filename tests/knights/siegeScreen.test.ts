// The wooden castle as a game screen (src/knights/siege/screen): who it takes, saving every call before it is
// shown, picking up part way, and holding still when a save fails. The film is in siegeLab.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KNIGHTS, type Figure } from '../../src/art/knights';
import { jobsCall, stormCall, stormCalls, WAIT, type Storm } from '../../src/knights/siege';
import { openSiege, type SiegeScreen, type SiegeScreenOptions } from '../../src/knights/siege/screen';
import { makeRecruit } from '../../src/knights/people';
import { currentStorm, isOver, playCall, settle, type Competition } from '../../src/knights/tourney';
import { figuresFor, raidFromHash, stormFor } from '../../src/labs/knights/siege/state';
import { StubNode, stubDocument } from '../ui/stubDom';
import { open as enterAt } from './tourneyBots';

const ctx = new Proxy({}, { get: (_t, k) => (k === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => undefined), set: () => true });
let frames: ((now: number) => void)[] = [], now = 0, open: SiegeScreen[] = [];
const keys: Record<string, ((e: unknown) => void)[]> = {};
beforeEach(() => {
  stubDocument(); frames = []; now = 0; open = [];
  for (const k of Object.keys(keys)) delete keys[k];
  vi.spyOn(StubNode.prototype, 'getContext').mockReturnValue(ctx as never);
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('Image', class {});
  vi.stubGlobal('window', {
    devicePixelRatio: 1, addEventListener: (k: string, f: (e: unknown) => void) => { (keys[k] ??= []).push(f); },
    removeEventListener: (k: string, f: (e: unknown) => void) => { keys[k] = (keys[k] ?? []).filter((x) => x !== f); },
  });
  vi.stubGlobal('requestAnimationFrame', (f: (n: number) => void) => frames.push(f));
  vi.stubGlobal('cancelAnimationFrame', () => { frames = []; });
});
afterEach(() => { for (const s of open) s.close(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const fresh = (seed = 12): Storm => stormFor(raidFromHash('', seed));
const show = (o: Partial<SiegeScreenOptions> = {}): SiegeScreen => {
  const s = openSiege(document.body, { storm: fresh(), figures: figuresFor(raidFromHash('', 12)), onCall: (call, m) => stormCall(m, call), endings: [{ label: 'Continue', act: () => {} }], ...o });
  open.push(s);
  return s;
};
const node = (s: SiegeScreen): StubNode => s.root as unknown as StubNode;
const button = (s: SiegeScreen, label: string): StubNode => node(s).all().find((n) => n.tagName === 'BUTTON' && n.textContent === label && !n.hidden)!;
const press = (s: SiegeScreen, label: string): void => button(s, label).click();
const shout = (s: SiegeScreen, what: string): void => node(s).querySelector(`[data-shout="${what}"]`)!.click();
const said = (s: SiegeScreen): string => node(s).querySelector('.ml-caller')!.textContent;
/** Let the clock run for `ms`, a tenth of a second at a time. */
const run = (ms: number): void => { for (const end = now + ms; now < end;) { now += 100; frames.splice(0).forEach((f) => f(now)); } };
const toEnd = (s: SiegeScreen): void => { for (let i = 0; s.phase() !== 'after' && i < 100; i++) run(1000); };

describe('who can fight', () => {
  /** A house of hired knights against whoever the calendar sent, strangers and all, as the game will open it. */
  const looks = (c: Competition): Record<string, Figure> => Object.fromEntries(c.entrants.map((e, i) => [e.id, makeRecruit(i + 1)]));

  it('fights a competition through to its prize, saving each call before it is seen', () => {
    let c = enterAt('castle', 4), acted: Storm | null = null;
    const s = show({
      storm: currentStorm(c)!, figures: looks(c), occasion: 'The Wooden Castle',
      onCall(call, m) { expect(m).toEqual(currentStorm(c)); c = playCall(c, call).competition; return currentStorm(c); },
      endings: [{ label: 'Leave', act: () => {} }, { label: 'Continue', act: (m) => { acted = m; } }],
    });
    expect(node(s).words()).toContain('The Wooden Castle');
    // Painted from their looks, so there is no borrowed portrait of one of the eight.
    expect(node(s).all().some((n) => n.tagName === 'IMG')).toBe(false);
    press(s, 'Sound the horn'); toEnd(s);
    expect(isOver(c)).toBe(true); expect(s.storm()).toEqual(currentStorm(c)); expect(settle(c).finishes).toHaveLength(5);
    press(s, 'Continue'); expect(acted).toEqual(currentStorm(c));
  });

  it('refuses a siege that is over, someone without a look and colours that do not exist, and leaves nothing behind', () => {
    let over = fresh(); while (!over.siege?.verdict) over = stormCall(over);
    expect(() => show({ storm: over })).toThrow(/over/);
    expect(() => show({ figures: { torra: KNIGHTS.torra } })).toThrow(/looks like/);
    const m = fresh(); expect(() => show({ storm: { ...m, yours: m.yours.map((k) => ({ ...k, house: 'beige' })) } })).toThrow(/beige/);
    expect((document.body as unknown as StubNode).childNodes).toHaveLength(0);
  });
});

describe('making the calls', () => {
  it('starts with who does what, and keeps the rivals to a rumour', () => {
    const calls: string[] = [], moved = vi.fn(), s = show({ jobs: ['ram', 'ram', 'bow', 'aid', 'flag'], onJobs: moved, onCall: (call, m) => { calls.push(call); return stormCall(m, call); } });
    expect(said(s)).toMatch(/^Overheard at supper/);
    node(s).all().filter((n) => n.getAttribute('data-job') === 'flag')[0]!.click();
    expect(moved).toHaveBeenCalledWith(['flag', 'ram', 'bow', 'aid', 'flag']); expect(calls).toEqual([]);
    press(s, 'Sound the horn');
    expect(calls).toEqual([jobsCall(['flag', 'ram', 'bow', 'aid', 'flag']), WAIT]); expect(s.phase()).toBe('fight');
  });

  it('carries a shout to the next beat, and lets you change your mind until then', () => {
    const s = show(); press(s, 'Sound the horn');
    shout(s, 'heave'); shout(s, 'heave'); shout(s, 'cover'); shout(s, 'heave');
    expect(stormCalls(s.storm()).slice(1)).toEqual([WAIT]);
    while (stormCalls(s.storm()).length < 4) run(200);
    expect(stormCalls(s.storm()).slice(1)).toEqual([WAIT, 'heave', WAIT]);
  });

  it('holds everybody still when a save fails, and asks again', () => {
    let works = false;
    const s = show({ onCall: (call, m) => (works ? stormCall(m, call) : null) });
    press(s, 'Sound the horn');
    expect(s.phase()).toBe('jobs'); expect(said(s)).toMatch(/could not be saved/);
    works = true; press(s, 'Sound the horn'); shout(s, 'heave'); works = false; run(6000);
    expect(stormCalls(s.storm())).toHaveLength(2); expect(said(s)).toMatch(/could not be saved/);
    works = true; press(s, 'Play'); run(100);
    // The shout that was waiting is still waiting.
    expect(stormCalls(s.storm())[2]).toBe('heave');
  });

  it('will not take back a siege it did not call for', () => {
    const s = show({ onCall: (_call, m) => stormCall(m, 'flag flag flag flag flag') });
    expect(() => press(s, 'Sound the horn')).toThrow(/exactly the call/);
  });

  it('can be closed from inside a call', () => {
    const s = show({ onCall: (call, m) => { if (m.siege) s.close(); return stormCall(m, call); } });
    press(s, 'Sound the horn'); run(500);
    expect((document.body as unknown as StubNode).childNodes).toHaveLength(0); expect(frames).toHaveLength(0);
  });
});

describe('coming back', () => {
  it('opens part way through on the same fight, waiting for you, and ends the same way', () => {
    const one = show(); press(one, 'Sound the horn'); run(5000);
    const saved = JSON.parse(JSON.stringify(one.storm())) as Storm; toEnd(one);
    const two = show({ storm: saved });
    expect(two.phase()).toBe('fight'); run(5000); expect(two.storm()).toEqual(saved);
    press(two, 'Play'); toEnd(two);
    expect(two.storm()).toEqual(one.storm());
  });

  it('replays the fight without calling anything again', () => {
    const onCall = vi.fn((call: string, m: Storm) => stormCall(m, call)), s = show({ onCall });
    press(s, 'Sound the horn'); toEnd(s);
    const n = onCall.mock.calls.length, end = s.storm();
    press(s, 'Replay'); expect(s.phase()).toBe('fight'); shout(s, 'heave'); toEnd(s);
    expect(onCall).toHaveBeenCalledTimes(n); expect(s.storm()).toEqual(end);
  });

  it('stops for a pause, and while something is open over the field', () => {
    const s = show(); press(s, 'Sound the horn'); press(s, 'Pause'); run(8000);
    expect(stormCalls(s.storm())).toHaveLength(2);
    press(s, 'Play'); s.pause(true); run(8000); expect(stormCalls(s.storm())).toHaveLength(2);
    s.pause(false); run(8000); expect(stormCalls(s.storm()).length).toBeGreaterThan(2);
  });
});
