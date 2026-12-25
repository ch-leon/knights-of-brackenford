import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as rugby from '../../src/core/storageKeys';
import type { StorageLike } from '../../src/core/storage/local';
import { fileForKey, isMirroredKey, mirroredStorage, NativeMirror, startNativeMirror, type NativeFiles } from '../../src/core/storage/nativeMirror';
import { releaseAllSlotWriterLeases, slotWriterLockName } from '../../src/core/storage/writerSession';
import { cyrb53 } from '../../src/utils/hash';
import { HouseSaves, SAVE_VERSION, startAutosave, type HouseChange, type OpenHouse, type SectionChecks, type Slot } from '../../src/knights/save';
import { HOUSE_LOCK_NAMESPACE, houseSaveKey, isHouseSaveKey } from '../../src/knights/save/keys';
import { UPGRADES } from '../../src/knights/save/upgrades';
import { COMPETITION_NUMBERS, enter, isOver, makeCall, rivalHouses, seasonCalendar, settle, skipToMine, type Competition } from '../../src/knights/tourney';
import { CALLS } from '../../src/match/joust';
import { installLocks } from '../helpers/writerLocks';
import { flat, RICH } from './tourneyBots';

interface Fake extends StorageLike { map: Map<string, string>; touched: Set<string>; writes: number }

function fakeStorage(entries: Iterable<[string, string]> = []): Fake {
  const map = new Map<string, string>(entries);
  const touched = new Set<string>();
  const fake: Fake = {
    map, touched, writes: 0,
    getItem: (k) => { touched.add(k); return map.get(k) ?? null; },
    setItem: (k, v) => { touched.add(k); fake.writes++; map.set(k, v); },
    removeItem: (k) => { touched.add(k); map.delete(k); },
  };
  return fake;
}

const quota = (): never => { throw Object.assign(new Error('no room'), { name: 'QuotaExceededError' }); };

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

let clock = 1000;
let storage: Fake;
const tab = (checks: SectionChecks = {}, over: StorageLike | null = storage): HouseSaves =>
  new HouseSaves({ storage: () => over, checks, now: () => ++clock });

const change = (week = 1, sections: Record<string, unknown> = {}): HouseChange => ({
  summary: { houseName: 'House Bramble', colours: 'crimson', season: 1, week, crowns: 120 },
  sections: { house: { week, knights: ['Pip', 'Iri'] }, ...sections },
});

async function started(saves: HouseSaves, slot: Slot = 1, first = change()): Promise<OpenHouse> {
  const result = await saves.start(slot, first);
  if (!result.ok) throw new Error(`${result.reason}: ${result.detail}`);
  return result.house;
}

async function opened(saves: HouseSaves, slot: Slot = 1) {
  const result = await saves.open(slot);
  if (!result.ok) throw new Error(`${result.reason}: ${result.detail}`);
  return result;
}

/** The slot's texts, latest save first. */
const copies = (slot: Slot = 1) => (['a', 'b'] as const)
  .map((copy) => ({ key: houseSaveKey(slot, copy), text: storage.map.get(houseSaveKey(slot, copy)) ?? '{}' }))
  .sort((x, y) => (JSON.parse(y.text).revision ?? 0) - (JSON.parse(x.text).revision ?? 0));

/** A sound save with some of its fields replaced, as another build could have written it. */
function rewritten(text: string, fields: Record<string, unknown>): string {
  const { checksum: _, ...rest } = { ...JSON.parse(text), ...fields };
  const body = JSON.stringify(rest).slice(1);
  return `{"checksum":"${cyrb53(body)}",${body}`;
}

beforeEach(() => {
  storage = fakeStorage();
  installLocks();
});

describe('house save: round trips and slots', () => {
  it('brings back every section exactly as it was saved', async () => {
    const sections = {
      house: { name: 'Ünwin’s “Rest” 🐉', knights: [{ id: 1, stats: [1, 2.5, -3] }], motto: null, open: true },
      competitions: { running: [{ seed: 4294967295, calls: ['aim', 'brace'] }] },
      quests: [], village: { '10': 'keep', '2': 'smithy' }, hiring: { board: {} },
    };
    const saves = tab();
    (await started(saves, 2, change(3, sections))).close();
    const loaded = await opened(tab(), 2);
    expect(loaded.sections).toEqual(sections);
    expect(loaded.summary).toEqual(change(3).summary);
    expect(loaded.recovered).toBe(false);
  });

  it('lists three slots with a summary and when each was last played', async () => {
    const saves = tab();
    expect(saves.list()).toEqual([1, 2, 3].map((slot) => ({ slot, status: 'empty' })));
    const house = await started(saves, 2);
    expect(house.save(change(4))).toEqual({ ok: true, revision: 3 });
    expect(saves.list()).toEqual([
      { slot: 1, status: 'empty' },
      { slot: 2, status: 'ready', summary: change(4).summary, lastPlayed: clock, recovered: false },
      { slot: 3, status: 'empty' },
    ]);
  });

  it('keeps the slots apart, and closes one house when another opens', async () => {
    const saves = tab();
    const first = await started(saves, 1, change(1));
    const third = await started(saves, 3, change(7));
    expect(first.save(change(2))).toMatchObject({ ok: false, reason: 'closed' });
    expect(third.save(change(8)).ok).toBe(true);
    expect((await opened(saves, 1)).summary.week).toBe(1);
    expect((await opened(saves, 3)).summary.week).toBe(8);
  });

  it('never starts a new house on top of an old one', async () => {
    const saves = tab();
    (await started(saves, 1, change(5))).close();
    const before = new Map(storage.map);
    expect(await saves.start(1, change(1))).toMatchObject({ ok: false, reason: 'occupied' });
    expect(storage.map).toEqual(before);
  });

  it('deletes one slot for good, and closes the house if it was open', async () => {
    const saves = tab();
    (await started(saves, 1)).close();
    const house = await started(saves, 2);
    house.save(change(2));
    expect(await saves.delete(2)).toEqual({ ok: true });
    expect(house.save(change(3))).toMatchObject({ ok: false, reason: 'closed' });
    expect(saves.list().map((s) => s.status)).toEqual(['ready', 'empty', 'empty']);
    expect(await saves.open(2)).toMatchObject({ ok: false, reason: 'empty' });
    expect((await saves.start(2, change(1))).ok).toBe(true);
  });
});

describe('house save: sections', () => {
  it('keeps a section it does not recognise, through loads and saves', async () => {
    const dragons = { eggs: 3, names: ['Smudge'] };
    (await started(tab(), 1, change(1, { dragons }))).close();
    const { house, sections } = await opened(tab({ house: () => null }));
    expect(sections.dragons).toEqual(dragons);
    house.save(change(2));
    house.save(change(3));
    house.close();
    expect((await opened(tab())).sections).toEqual({ ...change(3).sections, dragons });
  });

  it('saves only the sections it is given and keeps the rest', async () => {
    const house = await started(tab(), 1, change(1, { village: { mill: 1 } }));
    house.save({ summary: change(1).summary, sections: { competitions: { pass: 2 } } });
    house.close();
    expect((await opened(tab())).sections).toEqual({ ...change(1).sections, village: { mill: 1 }, competitions: { pass: 2 } });
  });

  it('keeps what was saved, not what the game did to it afterwards', async () => {
    const live = { mill: 1 };
    const house = await started(tab(), 1, change(1, { village: live }));
    live.mill = 99;
    house.save({ summary: change(1).summary, sections: {} });
    house.close();
    expect((await opened(tab())).sections.village).toEqual({ mill: 1 });
  });

  it('gives each system the say over its own section, and a broken one is never saved', async () => {
    const checks: SectionChecks = {
      house: (v) => ((v as { week: number }).week > 0 ? null : 'week must be above 0'),
      quests: () => { throw new Error('quest check fell over'); },
    };
    const saves = tab(checks);
    const house = await started(saves);
    const before = new Map(storage.map);
    expect(house.save(change(0))).toMatchObject({ ok: false, reason: 'invalid', detail: 'house: week must be above 0' });
    expect(house.save(change(2, { quests: [] }))).toMatchObject({ ok: false, reason: 'invalid', detail: expect.stringContaining('fell over') });
    expect(storage.map).toEqual(before);
    expect(house.save(change(2)).ok).toBe(true);
  });

  it.each<[string, unknown]>([
    ['NaN', { coins: NaN }], ['a Map', { seen: new Map() }], ['a Date', [new Date()]], ['a function', { go: () => 1 }],
    ['a gap in a list', [undefined]], ['nothing', undefined],
  ])('refuses %s, which would not come back the same', async (_name, village) => {
    const house = await started(tab());
    expect(house.save(change(2, { village }))).toMatchObject({ ok: false, reason: 'invalid', detail: expect.stringMatching(/^village/) });
  });

  it('refuses an object that contains itself, without crashing', async () => {
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect((await started(tab())).save(change(2, { village: loop }))).toMatchObject({ ok: false, reason: 'invalid' });
  });

  it('refuses a summary the title screen could not show', async () => {
    const bad = change();
    bad.summary.crowns = NaN;
    expect(await tab().start(1, bad)).toMatchObject({ ok: false, reason: 'invalid' });
    expect(storage.map.size).toBe(0);
  });
});

describe('house save: damage', () => {
  async function savedTwice(): Promise<void> {
    const house = await started(tab(), 1, change(1));
    house.save(change(2));
    house.close();
  }

  it.each<[string, (text: string) => string]>([
    ['cut in half', (t) => t.slice(0, t.length / 2)],
    ['emptied', () => ''],
    ['one digit changed', (t) => t.replace('"crowns":120', '"crowns":920')],
    ['replaced by other JSON', () => '{"version":1}'],
    ['null', () => 'null'],
  ])('goes back to the save before when the latest is %s, and says so', async (_name, spoil) => {
    await savedTwice();
    const [latest, previous] = copies();
    storage.map.set(latest.key, spoil(latest.text));
    expect(tab().list()[0]).toMatchObject({ status: 'ready', recovered: true, summary: { week: 1 } });
    const loaded = await opened(tab());
    expect(loaded).toMatchObject({ recovered: true, summary: { week: 1 } });
    // Playing on writes over the damaged copy, never the one that saved the day.
    loaded.house.save(change(3));
    expect(storage.map.get(previous.key)).toBe(previous.text);
    loaded.house.close();
    expect(await opened(tab())).toMatchObject({ recovered: false, summary: { week: 3 } });
  });

  it('survives a cut at every possible length', async () => {
    await savedTwice();
    const [latest] = copies();
    for (let length = 0; length < latest.text.length; length++) {
      storage.map.set(latest.key, latest.text.slice(0, length));
      expect(tab().list()[0], `cut to ${length}`).toMatchObject({ status: 'ready', recovered: true, summary: { week: 1 } });
    }
  });

  it('with both copies damaged, refuses to open and leaves them as they are', async () => {
    await savedTwice();
    for (const { key, text } of copies()) storage.map.set(key, text.slice(0, 40));
    const before = new Map(storage.map);
    const saves = tab();
    expect(saves.list()[0]).toMatchObject({ status: 'damaged', message: expect.stringContaining('damaged') });
    expect(await saves.open(1)).toMatchObject({ ok: false, reason: 'damaged' });
    expect(await saves.start(1, change())).toMatchObject({ ok: false, reason: 'occupied' });
    expect(storage.map).toEqual(before);
    expect(await saves.delete(1)).toEqual({ ok: true }); // only when the player asks
    expect((await saves.start(1, change())).ok).toBe(true);
  });

  it('treats a section its own system rejects as damage', async () => {
    await savedTwice();
    const checks: SectionChecks = { house: (v) => ((v as { week: number }).week === 2 ? 'odd week' : null) };
    expect(await opened(tab(checks))).toMatchObject({ recovered: true, summary: { week: 1 } });
  });

  it('a write that stops half way leaves the last good save', async () => {
    const house = await started(tab(), 1, change(1));
    house.save(change(2));
    vi.spyOn(storage, 'setItem').mockImplementationOnce((k, v) => { storage.map.set(k, v.slice(0, 90)); });
    expect(house.save(change(3))).toMatchObject({ ok: false, reason: 'blocked' });
    expect(tab().list()[0]).toMatchObject({ status: 'ready', recovered: true, summary: { week: 2 } });
    expect(house.save(change(3)).ok).toBe(true); // and the game can simply try again
    expect(tab().list()[0]).toMatchObject({ recovered: false, summary: { week: 3 } });
  });
});

describe('house save: versions', () => {
  it('refuses a save from a newer game, and never touches it', async () => {
    const house = await started(tab(), 1, change(1));
    house.save(change(2));
    house.close();
    // The newer build has saved once: its copy is beside one this build could read.
    const [latest] = copies();
    storage.map.set(latest.key, rewritten(latest.text, { version: SAVE_VERSION + 1, summary: 'a new shape', sections: 7 }));
    const before = new Map(storage.map);
    const saves = tab();
    expect(saves.list()[0]).toMatchObject({ status: 'newer', message: expect.stringContaining('Update the game') });
    expect(await saves.open(1)).toMatchObject({ ok: false, reason: 'newer' });
    expect(await saves.start(1, change())).toMatchObject({ ok: false, reason: 'newer' });
    expect(storage.map).toEqual(before);
  });

  it('has a way up from every older version', () => {
    expect(Object.keys(UPGRADES).map(Number)).toEqual(Array.from({ length: SAVE_VERSION - 1 }, (_, i) => i + 1));
  });
});

describe('house save: full or blocked storage', () => {
  it('reports full storage and keeps the last save', async () => {
    const house = await started(tab(), 1, change(1));
    house.save(change(2));
    const before = new Map(storage.map);
    vi.spyOn(storage, 'setItem').mockImplementationOnce(quota);
    expect(house.save(change(3))).toMatchObject({ ok: false, reason: 'full', message: expect.stringContaining('no room') });
    expect(storage.map).toEqual(before);
    expect(house.save(change(3))).toEqual({ ok: true, revision: 4 });
  });

  it.each([0, 1])('reports it for a new house too, and leaves the slot empty and free (after %i writes)', async (written) => {
    const { held } = installLocks();
    const real = storage.setItem;
    vi.spyOn(storage, 'setItem').mockImplementation((k, v) => (storage.writes < written ? real(k, v) : quota()));
    const saves = tab();
    expect(await saves.start(1, change())).toMatchObject({ ok: false, reason: 'full' });
    expect(saves.list()[0].status).toBe('empty');
    await tick();
    expect(held.size).toBe(0);
  });

  it.each<[string, () => StorageLike | null]>([
    ['missing', () => null],
    ['throwing', () => {
      const no = (): never => { throw new Error('denied'); };
      return { getItem: no, setItem: no, removeItem: no };
    }],
  ])('says so when storage is %s', async (_name, make) => {
    const saves = tab({}, make());
    expect(saves.list().map((s) => s.status)).toEqual(['blocked', 'blocked', 'blocked']);
    expect(await saves.open(1)).toMatchObject({ ok: false, reason: 'blocked' });
    expect(await saves.start(1, change())).toMatchObject({ ok: false, reason: 'blocked' });
    expect(await saves.delete(1)).toMatchObject({ ok: false, reason: 'blocked' });
  });

  it('saves again after the browser clears its data under an open house', async () => {
    const house = await started(tab(), 1, change(1));
    house.save(change(2));
    storage.map.clear();
    expect(house.save(change(3)).ok).toBe(true);
    house.close();
    expect((await opened(tab())).summary.week).toBe(3);
  });
});

describe('house save: two tabs', () => {
  const lock = slotWriterLockName(1, HOUSE_LOCK_NAMESPACE);

  it('refuses to open or delete a house another tab has open', async () => {
    (await started(tab())).close();
    const { held } = installLocks();
    held.add(lock);
    const before = new Map(storage.map);
    const saves = tab();
    expect(await saves.open(1)).toMatchObject({ ok: false, reason: 'busy', message: expect.stringContaining('another tab') });
    expect(await saves.delete(1)).toMatchObject({ ok: false, reason: 'busy' });
    expect(saves.list()[0].status).toBe('ready'); // looking is always allowed
    expect(storage.map).toEqual(before);
  });

  it('refuses to start in an empty slot another tab is starting in', async () => {
    const { held } = installLocks();
    held.add(lock);
    expect(await tab().start(1, change())).toMatchObject({ ok: false, reason: 'busy' });
    expect(storage.map.size).toBe(0);
  });

  it('holds its lock while open and gives it up on close', async () => {
    const { held } = installLocks();
    const house = await started(tab());
    expect([...held]).toEqual([lock]);
    house.close();
    await tick();
    expect(held.size).toBe(0);
  });

  it('gives up the lock when what it finds behind it cannot be opened or started', async () => {
    (await started(tab())).close();
    await tick();
    const good = new Map(storage.map);
    const { held, request } = installLocks();
    const grant = request.getMockImplementation()!;
    // Another tab gets its work in between the first look and the lock.
    const meanwhile = (work: () => void): void => {
      request.mockImplementationOnce((name, options, callback) => { work(); return grant(name, options, callback); });
    };
    meanwhile(() => storage.map.clear());
    expect(await tab().open(1)).toMatchObject({ ok: false, reason: 'empty' });
    await tick();
    expect(held.size).toBe(0);
    meanwhile(() => { for (const [key, text] of good) storage.map.set(key, text); });
    expect(await tab().start(1, change(9))).toMatchObject({ ok: false, reason: 'occupied' });
    await tick();
    expect(held.size).toBe(0);
    expect(storage.map).toEqual(good);
    meanwhile(() => { storage.map.set(houseSaveKey(1, 'a'), rewritten(good.get(houseSaveKey(1, 'a'))!, { revision: 50, summary: change(8).summary })); });
    expect((await opened(tab())).summary.week).toBe(8);
  });

  it('does not save once its lock is gone', async () => {
    const house = await started(tab());
    releaseAllSlotWriterLeases();
    expect(house.save(change(2))).toMatchObject({ ok: false, reason: 'closed' });
  });

  it('closes the house before, even where the browser has no locks', async () => {
    vi.stubGlobal('navigator', {});
    const saves = tab();
    const first = await started(saves, 1);
    await started(saves, 2);
    expect(first.save(change(2))).toMatchObject({ ok: false, reason: 'closed' });
  });

  it('a double tap on Start makes one house, and it can save', async () => {
    const saves = tab();
    const [one, two] = await Promise.all([saves.start(1, change(1)), saves.start(1, change(1))]);
    expect(two).toMatchObject({ ok: false, reason: 'occupied' });
    expect(one.ok && one.house.save(change(2)).ok).toBe(true);
  });

  it('a double tap on Delete cannot reach a house started after it', async () => {
    const saves = tab();
    (await started(saves)).close();
    const [, , fresh] = await Promise.all([saves.delete(1), saves.delete(1), saves.start(1, change(5))]);
    expect(fresh.ok && fresh.house.save(change(6)).ok).toBe(true);
    expect(saves.list()[0]).toMatchObject({ status: 'ready', summary: { week: 6 } });
  });

  it.each([1, 2] as const)('closing a house while slot %i opens does not cost the new one its lock', async (slot) => {
    const saves = tab();
    (await started(saves, 2)).close();
    const first = await started(saves, 1);
    const opening = saves.open(slot);
    first.close();
    const result = await opening;
    expect(result.ok && result.house.save(change(2)).ok).toBe(true);

    const again = saves.open(slot); // and once more, closing a moment later
    await Promise.resolve();
    await Promise.resolve();
    if (result.ok) result.house.close();
    const second = await again;
    expect(second.ok && second.house.save(change(3)).ok).toBe(true);
  });

  it('waits out a lock that is just being let go, as after a reload', async () => {
    (await started(tab())).close();
    const { held } = installLocks();
    held.add(lock);
    setTimeout(() => held.delete(lock), 20);
    expect((await tab().open(1)).ok).toBe(true);
  });

  it('does not share a lock with the rugby slot of the same number', () => {
    expect(lock).not.toBe(slotWriterLockName(1, null));
  });

  it('where the browser has no locks, the second tab to save is refused, not the first tab’s work', async () => {
    vi.stubGlobal('navigator', {});
    (await started(tab(), 1, change(1))).close();
    const one = (await opened(tab())).house;
    const two = (await opened(tab())).house;
    expect(one.save(change(2)).ok).toBe(true);
    const before = new Map(storage.map);
    expect(two.save(change(9))).toMatchObject({ ok: false, reason: 'changed' });
    expect(storage.map).toEqual(before);
    expect(one.save(change(3)).ok).toBe(true);
  });
});

describe('house save: leaving in the middle of a competition', () => {
  const setOut = (): Competition => {
    const offer = seasonCalendar(3, 1).find((o) => COMPETITION_NUMBERS[o.competition].shape === 'knockout')!;
    const knights = Array.from({ length: COMPETITION_NUMBERS[offer.competition].enter[0] }, (_, i) => flat(`k${i}`, 60, offer.competition));
    const entry = enter(offer, RICH, knights, rivalHouses(3, 1, RICH.house));
    if (!entry.ok) throw new Error(entry.message);
    return skipToMine(entry.competition);
  };

  it('never loses or replays a pass of a real competition, though the game stops after every one', async () => {
    const plan = (pass: number) => CALLS[pass % CALLS.length];
    let straight = setOut();
    let passes = 0;
    for (; !isOver(straight); passes++) straight = skipToMine(makeCall(straight, plan(passes)).competition);
    expect(passes).toBeGreaterThan(2);

    (await started(tab(), 1, change(4, { competitions: setOut() }))).close();
    for (let pass = 0; pass < passes; pass++) {
      const { house, sections } = await opened(tab());
      const called = makeCall(sections.competitions as Competition, plan(pass));
      // The call is stored before its pass is shown, and the app dies during the pass.
      expect(house.save({ summary: change(4).summary, sections: { competitions: called.competition } }).ok).toBe(true);
      house.close();
      const back = await opened(tab());
      const stored = back.sections.competitions as Competition;
      expect(stored).toEqual(called.competition);
      back.house.save({ summary: change(4).summary, sections: { competitions: skipToMine(stored) } });
      back.house.close();
    }
    const end = (await opened(tab())).sections.competitions as Competition;
    expect(settle(end)).toEqual(settle(straight));
  });

  it('pays the prize and marks it paid in the same write, or does neither', async () => {
    const house = await started(tab(), 1, change(4, { competitions: { paid: false } }));
    const prize = { ...change(4, { competitions: { paid: true } }), summary: { ...change(4).summary, crowns: 500 } };
    vi.spyOn(storage, 'setItem').mockImplementationOnce(quota);
    house.save(prize);
    let now = (await opened(tab()));
    expect([now.summary.crowns, now.sections.competitions]).toEqual([120, { paid: false }]);
    now.house.save(prize);
    now = await opened(tab());
    expect([now.summary.crowns, now.sections.competitions]).toEqual([500, { paid: true }]);
  });

  it('is one storage write per save', async () => {
    const house = await started(tab());
    const before = storage.writes;
    house.save(change(2));
    expect(storage.writes - before).toBe(1);
  });
});

describe('house save: autosave', () => {
  function page() {
    const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    const reload = vi.fn();
    const win = Object.assign(new EventTarget(), { location: { reload } });
    return { doc, win, reload };
  }
  const week = (): number | undefined => {
    const [slot] = tab().list();
    return slot.status === 'ready' ? slot.summary.week : undefined;
  };

  it('saves a burst of changes once, and at once when asked', async () => {
    const house = await started(tab());
    let at = 1;
    const auto = startAutosave(house, () => change(at), vi.fn(), page());
    const before = storage.writes;
    for (at = 2; at < 6; at++) auto.changed();
    await tick();
    expect([week(), storage.writes - before]).toEqual([6, 1]);
    at = 7;
    auto.changed();
    expect(auto.now().ok).toBe(true);
    expect(week()).toBe(7);
    await tick();
    expect(storage.writes - before).toBe(2);
    auto.stop();
  });

  it('saves when the app goes to the background, and lets go when the page closes', async () => {
    const saves = tab();
    const house = await started(saves);
    const p = page();
    let at = 2;
    startAutosave(house, () => change(at), vi.fn(), p);
    p.doc.visibilityState = 'hidden';
    p.doc.dispatchEvent(new Event('visibilitychange'));
    expect(week()).toBe(2);
    at = 3;
    p.win.dispatchEvent(new Event('pagehide'));
    expect(week()).toBe(3);
    expect(house.save(change(4))).toMatchObject({ reason: 'closed' });
    p.win.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
    expect(p.reload).toHaveBeenCalledOnce();
  });

  it('cannot bring back a house that was just deleted', async () => {
    const saves = tab();
    const auto = startAutosave(await started(saves), () => change(2), vi.fn(), page());
    const deleting = saves.delete(1);
    auto.changed();
    expect(await deleting).toEqual({ ok: true });
    auto.changed();
    await tick();
    expect(saves.list()[0].status).toBe('empty');
  });

  it('saves a waiting change when stopped, then nothing more', async () => {
    const house = await started(tab());
    const p = page();
    let at = 2;
    const auto = startAutosave(house, () => change(at), vi.fn(), p);
    auto.changed();
    auto.stop();
    expect(week()).toBe(2);
    at = 3;
    auto.changed();
    p.doc.visibilityState = 'hidden';
    p.doc.dispatchEvent(new Event('visibilitychange'));
    p.win.dispatchEvent(new Event('pagehide'));
    await tick();
    expect(week()).toBe(2);
  });

  it('does not reload a page that is only shown for the first time', async () => {
    const p = page();
    startAutosave(await started(tab()), () => change(2), vi.fn(), p);
    p.win.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: false }));
    p.win.dispatchEvent(new Event('pagehide'));
    p.win.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: false }));
    expect(p.reload).not.toHaveBeenCalled();
  });

  it('tells the game about every save that fails', async () => {
    const onProblem = vi.fn();
    const auto = startAutosave(await started(tab()), () => change(2), onProblem, page());
    vi.spyOn(storage, 'setItem').mockImplementationOnce(quota);
    auto.changed();
    await tick();
    expect(onProblem.mock.calls).toEqual([[expect.objectContaining({ reason: 'full' })]]);
  });
});

describe('house save: rugby saves are left alone', () => {
  const rugbyKeys = [
    ...[1, 2, 3].flatMap((n) => [
      rugby.slotKey(n), rugby.saveMetaKey(n), rugby.liveMatchKey(n), rugby.recoveryKey(n), rugby.retiredSaveKey(n),
      rugby.retiredNoticeKey(n), rugby.coachMilestonesKey(n), rugby.DEV_TEST_PREFIX + rugby.slotKey(n),
    ]),
    ...Object.values(rugby).flatMap((value) => (typeof value === 'string' ? [value] : [])),
  ];

  it('reads, changes and deletes nothing but its own keys, whatever happens', async () => {
    const before = new Map(rugbyKeys.map((key, i): [string, string] => [key, `rugby ${i}`]));
    storage = fakeStorage(before);
    const saves = tab();
    for (const slot of [1, 2, 3] as const) {
      const house = await started(saves, slot);
      for (let week = 2; week < 5; week++) house.save(change(week));
      storage.map.set(copies(slot)[0].key, 'damaged');
      const again = await opened(saves, slot);
      vi.spyOn(storage, 'setItem').mockImplementationOnce(quota);
      again.house.save(change(6));
      again.house.save(change(7));
      storage.map.set(houseSaveKey(slot, 'a'), rewritten(copies(slot)[0].text, { version: 99 }));
      await saves.open(slot);
      await saves.start(slot, change());
      saves.list();
      await saves.delete(slot);
    }
    expect(storage.map).toEqual(before);
    expect([...storage.touched].filter((key) => !isHouseSaveKey(key))).toEqual([]);
    expect([...storage.touched].every((key) => key.startsWith('brackenford-'))).toBe(true);
  });

  it('pins its keys, which must never change', () => {
    expect([1, 2, 3].flatMap((n) => [houseSaveKey(n as Slot, 'a'), houseSaveKey(n as Slot, 'b')])).toEqual([
      'brackenford-save-1-a', 'brackenford-save-1-b', 'brackenford-save-2-a', 'brackenford-save-2-b', 'brackenford-save-3-a', 'brackenford-save-3-b',
    ]);
  });

  it('does not load the rugby game', () => {
    const seen = new Set<string>();
    const follow = (file: string): void => {
      if (seen.has(file)) return;
      seen.add(file);
      for (const [, path] of readFileSync(file, 'utf8').matchAll(/from '(\.[^']+)'/g)) {
        const next = resolve(dirname(file), path);
        follow([`${next}.ts`, `${next}/index.ts`].find(existsSync)!);
      }
    };
    follow(resolve('src/knights/save/index.ts'));
    const outside = [...seen].map((f) => f.slice(resolve('src').length + 1)).filter((f) => !f.startsWith('knights/save/')).sort();
    expect(outside).toEqual(['core/storage/local.ts', 'core/storage/meta.ts', 'core/storage/types.ts', 'core/storage/writerSession.ts', 'core/storageKeys.ts', 'utils/hash.ts']);
  });
});

describe('house save: the iPhone backup', () => {
  function files(): { disk: Map<string, string>; api: NativeFiles } {
    const disk = new Map<string, string>();
    const take = (name: string): string => {
      const text = disk.get(name);
      if (text === undefined) throw new Error(`no ${name}`);
      return text;
    };
    return {
      disk,
      api: {
        list: async () => [...disk.keys()],
        exists: async (name) => disk.has(name),
        read: async (name) => take(name),
        write: async (name, text) => { disk.set(name, text); },
        rename: async (from, to) => { disk.set(to, take(from)); disk.delete(from); },
        remove: async (name) => { disk.delete(name); },
      },
    };
  }

  it('copies every house save to the phone, and puts it back if the web view loses it', async () => {
    const { disk, api } = files();
    const mirror = new NativeMirror(api, vi.fn());
    const house = await started(tab({}, mirroredStorage(storage, mirror)), 2);
    house.save(change(2));
    house.close();
    await mirror.idle();
    expect([...disk.keys()].sort()).toEqual([fileForKey(houseSaveKey(2, 'a')), fileForKey(houseSaveKey(2, 'b'))]);

    storage = fakeStorage(); // iOS cleared the web view
    let back: StorageLike = storage;
    const boot = await startNativeMirror({
      ios: true, storage, keys: () => [], loadFiles: async () => api, install: (s) => { back = s; },
    });
    expect(boot.start).toBe('active');
    expect((await opened(tab({}, back), 2)).summary.week).toBe(2);
  });

  it('cannot put an old house back beside a new one', async () => {
    const { api } = files();
    const mirror = new NativeMirror(api, vi.fn());
    const old = await started(tab({}, mirroredStorage(storage, mirror)), 1, change(30));
    for (let week = 31; week < 36; week++) old.save(change(week));
    old.close();
    await mirror.idle();
    // A launch where the backup did not load: the old house goes and a new one starts, unseen by it.
    const saves = tab();
    await saves.delete(1);
    (await started(saves, 1, change(1))).close();
    await startNativeMirror({ ios: true, storage, keys: () => [...storage.map.keys()], loadFiles: async () => api, install: () => {}, log: vi.fn() });
    expect((await opened(tab())).summary.week).toBe(1);
  });

  it('backs up the six house keys and no lookalike', () => {
    expect(isMirroredKey('brackenford-save-1-a')).toBe(true);
    for (const key of ['brackenford-save-4-a', 'brackenford-save-1-c', 'brackenford-save-1', 'brackenford-other']) expect(isMirroredKey(key), key).toBe(false);
  });
});
