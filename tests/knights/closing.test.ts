// Closing the house when the device won't save: the house must stay open and say so, and the last good save must stay as it was.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CHECKS, gameFrom, newGame, nextWeek, saveOf } from '../../src/knights/game';
import { HouseSaves } from '../../src/knights/save';
import { openGame } from '../../src/knights/ui/shell';
import { closeTopMost } from '../../src/ui/back';
import { installLocks } from '../helpers/writerLocks';
import { StubNode, stubDocument } from '../ui/stubDom';

vi.mock('../../src/knights/ui/town', () => ({ townPicture: () => ({ node: new StubNode('div'), draw: () => {}, stage: {
  setHouse: () => {}, setWeek: () => {}, setLand: () => {}, setHomes: () => {}, setTime: () => {}, follow: () => {}, cover: () => {}, reveal: () => {}, pop: () => {}, portrait: () => null, centreTile: () => ({ x: 5, y: 5 }), cast: { cheer: () => {} }, ghost: null, selected: null,
} }) }));
vi.mock('../../src/knights/ui/homecoming', () => ({ homecomings: () => ({ node: new StubNode('div'), look: () => {}, frame: () => {}, stop: () => {} }) }));
vi.mock('../../src/knights/ui/settings', () => ({ settings: () => ({ textSize: 'normal', muted: true }), changeSettings: () => {}, houseAudio: () => undefined, wordyTells: () => false }));
vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), statIcon: () => new StubNode('span'), crowns: (n: number) => new StubNode('span', String(n)) }));

/** A phone whose storage can be made to refuse every write. Slot 2 holds something that is nobody's business here. */
const kept = new Map<string, string>();
/** The screen's next frame, run by hand. */
let frame: (now: number) => void = () => {}, clock = 0;
const frames = (n: number): void => { clock = Math.max(clock, performance.now()); for (let i = 0; i < n; i++) frame(clock += 100); };
let full = false, held = new Set<string>();
const storage = {
  getItem: (k: string) => kept.get(k) ?? null, removeItem: (k: string) => { kept.delete(k); },
  setItem: (k: string, v: string) => { if (full) throw Object.assign(new Error('no room'), { name: 'QuotaExceededError' }); kept.set(k, v); },
};
const saves = (): HouseSaves => new HouseSaves({ checks: CHECKS, storage: () => storage });

beforeEach(() => {
  kept.clear(); kept.set('nrl-save-1', 'rugby'); full = false;
  ({ held } = installLocks()); stubDocument();
  Object.assign(document, { visibilityState: 'visible', addEventListener: () => {}, removeEventListener: () => {} });
  const page = { addEventListener: () => {}, removeEventListener: () => {}, setTimeout, clearTimeout, location: { reload: () => {} }, devicePixelRatio: 1 };
  vi.stubGlobal('window', page);
  for (const name of ['addEventListener', 'removeEventListener', 'cancelAnimationFrame']) vi.stubGlobal(name, () => 0);
  vi.stubGlobal('requestAnimationFrame', (run: (now: number) => void) => { frame = run; return 1; });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

/** Open a house saved in week 2, then play into week 3 with the storage full. */
async function stuck() {
  const game = nextWeek(newGame({ seed: 7, name: 'House Test', colours: 'lastlight-teal' })), made = await saves().start(1, saveOf(game));
  if (!made.ok) throw new Error(made.message);
  const host = new StubNode('div'), left = vi.fn();
  (document.body as unknown as StubNode).appendChild(host);
  openGame(host as never, made.house, game, left);
  const find = (words: string) => host.all().find((n) => n.tagName === 'BUTTON' && n.textContent.includes(words));
  const tap = async (words: string): Promise<void> => { await vi.waitFor(() => expect(find(words), words).toBeTruthy(), 20_000); find(words)!.click(); await Promise.resolve(); };
  await Promise.resolve();
  const before = new Map(kept);
  full = true;
  await tap('Next week'); await tap('Back to work'); await tap('⚙');
  const trouble = host.querySelector('.kh-trouble')!;
  return { host, left, find, tap, before, trouble };
}
async function stored(): Promise<number> {
  const read = await saves().open(1);
  if (!read.ok) throw new Error(read.message);
  read.house.close();
  return gameFrom(read.sections)!.house.week;
}

/** The week in the newest copy on the phone, read without opening the house a second time. */
const storedNow = async (): Promise<number> => Math.max(...[...kept].filter(([k]) => k.startsWith('brackenford-save-1-')).map(([, v]) => JSON.parse(v).sections.house.week as number));

describe('closing a house that can’t be saved', () => {
  it('keeps the house open, says why, and leaves the last good save alone', async () => {
    const { host, left, tap, before, trouble } = await stuck();
    await tap('Save and close');
    expect(left).not.toHaveBeenCalled();
    expect(host.childNodes).toHaveLength(1);
    expect(trouble.hidden).toBe(false);
    expect(trouble.textContent).toContain('no room left to save');
    expect(host.textContent).toContain('Week 3');
    expect(kept).toEqual(before);
    // Its lock is still held, so another tab can't open it and play on from the older save.
    expect(held.size).toBe(1);
  }, 30_000);

  it('closes with everything saved once there is room', async () => {
    const { host, left, tap } = await stuck();
    await tap('Save and close');
    full = false;
    await tap('Save and close');
    expect(left).toHaveBeenCalledTimes(1);
    expect(host.childNodes).toHaveLength(0);
    await vi.waitFor(() => expect(held.size).toBe(0));
    expect(await stored()).toBe(3);
    expect(kept.get('nrl-save-1')).toBe('rugby');
  }, 30_000);

  it('can be tried again from the message, without closing', async () => {
    const { left, tap, trouble } = await stuck();
    await tap('Save and close');
    full = false;
    await tap('Try again');
    expect(trouble.hidden).toBe(true);
    expect(left).not.toHaveBeenCalled();
    await tap('Save and close');
    expect(await stored()).toBe(3);
  }, 30_000);

  it('takes the message down when any later save works, not only a retry', async () => {
    const { left, find, tap, trouble } = await stuck();
    await tap('Save and close');
    full = false;
    await tap('‹'); await tap('Next week');
    expect(trouble.hidden).toBe(true);
    expect(left).not.toHaveBeenCalled();
    expect(await storedNow()).toBe(4);
    full = true;
    await tap('Back to work'); await tap('Next week');
    // They stayed. A save that fails now is told, but doesn't offer to throw the week away.
    expect(trouble.hidden).toBe(false);
    expect(find('Try again')).toBeTruthy();
    expect(find('Close without saving')).toBeUndefined();
    await tap('Back to work'); // the paper has loaded, so nothing is still on its way when the test ends
  }, 60_000);

  it('keeps the way out while the village runs on by itself, and drops it when they open a page', async () => {
    const { find, tap } = await stuck();
    await tap('‹');
    closeTopMost();
    expect(find('Close without saving')).toBeTruthy();
    const saved = vi.mocked(console.error).mock.calls.length;
    // Long enough for the residents to finish something, which changes the game and tries to save it.
    await vi.waitFor(async () => { frames(60); await Promise.resolve(); expect(vi.mocked(console.error).mock.calls.length).toBeGreaterThan(saved); }, 20_000);
    expect(find('Close without saving')).toBeTruthy();
    await tap('⚙');
    expect(find('Close without saving')).toBeUndefined();
    await tap('Save and close');
    expect(find('Close without saving')).toBeTruthy();
  }, 60_000);

  it('drops the way out once they play on with the phone still full', async () => {
    const { find, tap, trouble } = await stuck();
    await tap('Save and close');
    expect(find('Close without saving')).toBeTruthy();
    await tap('‹'); await tap('Next week');
    expect(trouble.hidden).toBe(false);
    expect(find('Close without saving')).toBeUndefined();
    await tap('Back to work');
  }, 60_000);

  it('does the same for Back from the village', async () => {
    const { left, tap, trouble } = await stuck();
    await tap('‹');
    closeTopMost();
    expect(left).not.toHaveBeenCalled();
    expect(trouble.hidden).toBe(false);
    full = false; closeTopMost();
    expect(left).toHaveBeenCalledTimes(1);
    expect(await stored()).toBe(3);
  }, 30_000);

  it('offers a way out to someone who can’t make room, and it goes back to the last good save', async () => {
    const { left, find, tap, before } = await stuck();
    expect(find('Close without saving')).toBeUndefined();
    await tap('Save and close');
    await tap('Close without saving');
    expect(left).toHaveBeenCalledTimes(1);
    expect(kept).toEqual(before);
    full = false;
    expect(await stored()).toBe(2);
  }, 30_000);
});
