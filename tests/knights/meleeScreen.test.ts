// The melee as a game screen (src/knights/melee/screen): who it takes, saving every call before it is
// shown, picking up part way, and holding still when a save fails. The film is in meleeLab.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KNIGHTS, type Figure } from '../../src/art/knights';
import { musterCall, musterCalls, placingCall, WAIT, type Muster } from '../../src/knights/melee';
import { openMelee, type MeleeScreen, type MeleeScreenOptions } from '../../src/knights/melee/screen';
import { makeRecruit } from '../../src/knights/people';
import { currentMelee, isOver, playCall, settle, type Competition } from '../../src/knights/tourney';
import { boutFromHash, musterFor } from '../../src/labs/knights/melee/state';
import { StubNode, stubDocument } from '../ui/stubDom';
import { open as enterAt } from './tourneyBots';

const ctx = new Proxy({}, { get: (_t, k) => (k === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => undefined), set: () => true });
let frames: ((now: number) => void)[] = [], now = 0, open: MeleeScreen[] = [];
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

const fresh = (seed = 12): Muster => musterFor(boutFromHash('', seed));
const show = (o: Partial<MeleeScreenOptions> = {}): MeleeScreen => {
  const s = openMelee(document.body, { muster: fresh(), figures: KNIGHTS, onCall: (call, m) => musterCall(m, call), endings: [{ label: 'Continue', act: () => {} }], ...o });
  open.push(s);
  return s;
};
const node = (s: MeleeScreen): StubNode => s.root as unknown as StubNode;
const button = (s: MeleeScreen, label: string): StubNode => node(s).all().find((n) => n.tagName === 'BUTTON' && n.textContent === label && !n.hidden)!;
const press = (s: MeleeScreen, label: string): void => button(s, label).click();
const shout = (s: MeleeScreen, what: string): void => node(s).querySelector(`[data-shout="${what}"]`)!.click();
const said = (s: MeleeScreen): string => node(s).querySelector('.ml-caller')!.textContent;
/** Let the clock run for `ms`, a tenth of a second at a time. */
const run = (ms: number): void => { for (const end = now + ms; now < end;) { now += 100; frames.splice(0).forEach((f) => f(now)); } };
const toEnd = (s: MeleeScreen): void => { for (let i = 0; s.phase() !== 'after' && i < 100; i++) run(1000); };

describe('who can fight', () => {
  /** A house of hired knights against whoever the calendar sent, strangers and all, as the game will open it. */
  const looks = (c: Competition): Record<string, Figure> => Object.fromEntries(c.entrants.map((e, i) => [e.id, makeRecruit(i + 1)]));

  it('fights a competition through to its prize, saving each call before it is seen', () => {
    let c = enterAt('melee', 4), acted: Muster | null = null;
    const s = show({
      muster: currentMelee(c)!, figures: looks(c), occasion: 'The Great Muddy Melee',
      onCall(call, m) { expect(m).toEqual(currentMelee(c)); c = playCall(c, call).competition; return currentMelee(c); },
      endings: [{ label: 'Leave', act: () => {} }, { label: 'Continue', act: (m) => { acted = m; } }],
    });
    expect(node(s).words()).toContain('The Great Muddy Melee');
    // Painted from their looks, so there is no borrowed portrait of one of the eight.
    expect(node(s).all().some((n) => n.tagName === 'IMG')).toBe(false);
    press(s, 'Sound the horn'); toEnd(s);
    expect(isOver(c)).toBe(true); expect(s.muster()).toEqual(currentMelee(c)); expect(settle(c).finishes).toHaveLength(4);
    press(s, 'Continue'); expect(acted).toEqual(currentMelee(c));
  });

  it('refuses a melee that is over, someone without a look and colours that do not exist, and leaves nothing behind', () => {
    let over = fresh(); while (!over.melee?.verdict) over = musterCall(over);
    expect(() => show({ muster: over })).toThrow(/over/);
    expect(() => show({ figures: { torra: KNIGHTS.torra } })).toThrow(/looks like/);
    const m = fresh(); expect(() => show({ muster: { ...m, yours: m.yours.map((k) => ({ ...k, house: 'beige' })) } })).toThrow(/beige/);
    expect((document.body as unknown as StubNode).childNodes).toHaveLength(0);
  });
});

describe('making the calls', () => {
  it('starts with where they stand, and keeps the rivals to a rumour', () => {
    const calls: string[] = [], moved = vi.fn(), s = show({ placing: ['front', 'front', 'flank', 'banner'], onPlacing: moved, onCall: (call, m) => { calls.push(call); return musterCall(m, call); } });
    expect(said(s)).toMatch(/^Overheard at supper/);
    node(s).all().filter((n) => n.getAttribute('data-post') === 'banner')[0]!.click();
    expect(moved).toHaveBeenCalledWith(['banner', 'front', 'flank', 'banner']); expect(calls).toEqual([]);
    press(s, 'Sound the horn');
    expect(calls).toEqual([placingCall(['banner', 'front', 'flank', 'banner']), WAIT]); expect(s.phase()).toBe('fight');
  });

  it('carries a shout to the next beat, and lets you change your mind until then', () => {
    const s = show(); press(s, 'Sound the horn');
    shout(s, 'charge'); shout(s, 'charge'); shout(s, 'grab'); shout(s, 'charge');
    expect(musterCalls(s.muster()).slice(1)).toEqual([WAIT]);
    while (musterCalls(s.muster()).length < 4) run(200);
    expect(musterCalls(s.muster()).slice(1)).toEqual([WAIT, 'charge', WAIT]);
  });

  it('accepts two shouts on successive beats and replaces either while queued', () => {
    const s = show(); press(s, 'Sound the horn');
    for (const [beat, choice] of [[2, 'charge'], [3, 'shields']] as const) {
      shout(s, 'grab'); shout(s, choice);
      for (let steps = 0; steps < 50 && musterCalls(s.muster()).length <= beat; steps++) run(100);
      expect(musterCalls(s.muster())[beat]).toBe(choice);
    }
    expect(musterCalls(s.muster())).toEqual([expect.any(String), WAIT, 'charge', 'shields']);
  });

  it('marks the fall, then the rise, before the next headline in normal and calm play', () => {
    for (const calm of [false, true]) {
      vi.stubGlobal('matchMedia', () => ({ matches: calm }));
      const s = show({ placing: ['front', 'front', 'flank', 'banner'] });
      const pip = node(s).querySelectorAll('.ml-man')[2]!;
      press(s, 'Sound the horn');
      run(1700); expect(pip.getAttribute('aria-label')).toContain('still going');
      run(100); expect(pip.getAttribute('aria-label')).toContain('on the floor');
      run(900); expect(pip.getAttribute('aria-label')).toContain('on the floor');
      run(100); expect(pip.getAttribute('aria-label')).not.toContain('on the floor');
      s.close();
    }
  });

  it('holds everybody still when a save fails, and asks again', () => {
    let works = false;
    const s = show({ onCall: (call, m) => (works ? musterCall(m, call) : null) });
    press(s, 'Sound the horn');
    expect(s.phase()).toBe('place'); expect(said(s)).toMatch(/could not be saved/);
    works = true; press(s, 'Sound the horn'); shout(s, 'charge'); works = false; run(6000);
    expect(musterCalls(s.muster())).toHaveLength(2); expect(said(s)).toMatch(/could not be saved/);
    works = true; press(s, 'Play'); run(100);
    // The shout that was waiting is still waiting.
    expect(musterCalls(s.muster())[2]).toBe('charge');
  });

  it('will not take back a melee it did not call for', () => {
    const s = show({ onCall: (_call, m) => musterCall(m, 'flank flank flank flank') });
    expect(() => press(s, 'Sound the horn')).toThrow(/exactly the call/);
  });

  it('can be closed from inside a call', () => {
    const s = show({ onCall: (call, m) => { if (m.melee) s.close(); return musterCall(m, call); } });
    press(s, 'Sound the horn'); run(500);
    expect((document.body as unknown as StubNode).childNodes).toHaveLength(0); expect(frames).toHaveLength(0);
  });
});

describe('coming back', () => {
  it('opens part way through on the same fight, waiting for you, and ends the same way', () => {
    const one = show(); press(one, 'Sound the horn'); run(5000);
    const saved = JSON.parse(JSON.stringify(one.muster())) as Muster; toEnd(one);
    const two = show({ muster: saved });
    expect(two.phase()).toBe('fight'); run(5000); expect(two.muster()).toEqual(saved);
    press(two, 'Play'); toEnd(two);
    expect(two.muster()).toEqual(one.muster());
  });

  it('replays the fight without calling anything again', () => {
    const onCall = vi.fn((call: string, m: Muster) => musterCall(m, call)), s = show({ onCall });
    press(s, 'Sound the horn'); toEnd(s);
    const n = onCall.mock.calls.length, end = s.muster();
    press(s, 'Replay'); expect(s.phase()).toBe('fight'); shout(s, 'charge'); toEnd(s);
    expect(onCall).toHaveBeenCalledTimes(n); expect(s.muster()).toEqual(end);
  });

  it('stops for a pause, and while something is open over the field', () => {
    const s = show(); press(s, 'Sound the horn'); press(s, 'Pause'); run(8000);
    expect(musterCalls(s.muster())).toHaveLength(2);
    press(s, 'Play'); s.pause(true); run(8000); expect(musterCalls(s.muster())).toHaveLength(2);
    s.pause(false); run(8000); expect(musterCalls(s.muster()).length).toBeGreaterThan(2);
  });
});
