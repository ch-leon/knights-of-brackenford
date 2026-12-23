// src/knights/save/saves.ts — three slots of houses in this device's storage.
//
// Each slot keeps its two latest saves and a write only ever replaces the older one, so a write
// that is cut short, refused or damaged leaves the last good save alone. Opening a slot takes
// the browser's two-tab lock (src/core/storage/writerSession.ts) and holds it until the house is
// closed. Where a browser has no such lock, a save first checks that nobody else has written.
//
// Nothing here throws for a bad save or bad storage: every call says what happened, with words
// that can be shown to the player.

import { browserStorage, type StorageLike } from '../../core/storage/local';
import { acquireSlotWriterSession, canWriteSlot, releaseSlotWriterSession, withSlotWriter } from '../../core/storage/writerSession';
import { decodeSave, encodeSave, sectionProblem, summaryProblem, type HouseSummary, type SavedHouse, type SectionChecks } from './envelope';
import { COPIES, HOUSE_LOCK_NAMESPACE, houseSaveKey, SLOTS, type Copy, type Slot } from './keys';
import { plainProblem } from './plain';

const MESSAGES = {
  empty: 'There is no house in this slot.',
  occupied: 'There is already a house in this slot. Delete it first.',
  damaged: 'This save is damaged and can’t be opened. It has been left as it was.',
  newer: 'This house was saved by a newer version of the game. Update the game to open it.',
  busy: 'This house is open in another tab. Close it there first.',
  full: 'This device has no room left to save. Nothing already saved was lost.',
  blocked: 'This device won’t let the game use its storage, so houses can’t be loaded or saved.',
  changed: 'This house was saved somewhere else after you opened it. Open it again to carry on.',
  invalid: 'Something in this house doesn’t add up, so it wasn’t saved. Your last save is safe.',
  closed: 'This house is no longer open here, so it wasn’t saved.',
} as const;

export type Problem = keyof typeof MESSAGES;
export interface Failed<P extends Problem = Problem> {
  ok: false;
  reason: P;
  /** Plain words for the player. */
  message: string;
  /** What exactly was wrong, for the console. */
  detail?: string;
}
const failed = <P extends Problem>(reason: P, detail?: string): Failed<P> =>
  ({ ok: false, reason, message: MESSAGES[reason], ...(detail ? { detail } : {}) });

export type SlotListing =
  | { slot: Slot; status: 'empty' }
  /** `recovered`: its other copy is damaged, so this may be one save behind. */
  | { slot: Slot; status: 'ready'; summary: HouseSummary; lastPlayed: number; recovered: boolean }
  | { slot: Slot; status: 'damaged' | 'newer' | 'blocked'; message: string; detail?: string };

/** What to save. A section left out keeps its last saved value, so pass only what changed. */
export interface HouseChange {
  summary: HouseSummary;
  sections: Record<string, unknown>;
}

export type SaveProblem = 'full' | 'blocked' | 'changed' | 'invalid' | 'closed';
export type SaveResult = { ok: true; revision: number } | Failed<SaveProblem>;
export type OpenResult =
  | { ok: true; house: OpenHouse; summary: HouseSummary; sections: Record<string, unknown>; lastPlayed: number; recovered: boolean }
  | Failed<'empty' | 'damaged' | 'newer' | 'busy' | 'blocked'>;
export type StartResult = { ok: true; house: OpenHouse } | Failed<'occupied' | 'newer' | 'busy' | SaveProblem>;
export type DeleteResult = { ok: true } | Failed<'busy' | 'blocked'>;

type Texts = Record<Copy, string | null>;
type SlotRead =
  | { status: 'empty'; texts: Texts }
  | { status: 'ready'; texts: Texts; copy: Copy; saved: SavedHouse; recovered: boolean }
  | { status: 'damaged' | 'newer' | 'blocked'; detail: string };

function readTexts(storage: StorageLike, slot: Slot): Texts {
  return { a: storage.getItem(houseSaveKey(slot, 'a')), b: storage.getItem(houseSaveKey(slot, 'b')) };
}

function readSlot(storage: StorageLike | null, slot: Slot, checks: SectionChecks): SlotRead {
  if (!storage) return { status: 'blocked', detail: 'no storage' };
  let texts: Texts;
  try {
    texts = readTexts(storage, slot);
  } catch (error) {
    return { status: 'blocked', detail: String(error) };
  }
  let best: { copy: Copy; saved: SavedHouse } | undefined;
  const problems: string[] = [];
  for (const copy of COPIES) {
    const text = texts[copy];
    if (text === null) continue;
    const decoded = decodeSave(text, checks);
    // Falling back to an older copy here would throw away what the newer game saved.
    if (decoded.status === 'newer') return { status: 'newer', detail: `version ${decoded.version}` };
    if (decoded.status === 'damaged') problems.push(`${copy}: ${decoded.problem}`);
    else if (!best || decoded.saved.revision > best.saved.revision) best = { copy, saved: decoded.saved };
  }
  if (best) return { status: 'ready', texts, ...best, recovered: problems.length > 0 };
  return problems.length > 0 ? { status: 'damaged', detail: problems.join('; ') } : { status: 'empty', texts };
}

function isFull(error: unknown): boolean {
  const name = (error as { name?: unknown } | null)?.name;
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED';
}

/**
 * Ask for a lock, and ask again if it is refused. Browsers let go of one a moment after the house
 * is closed or its page reloads, and that moment is not another tab.
 */
async function patiently<T>(ask: () => Promise<T>, refused: (answer: T) => boolean): Promise<T> {
  for (let tries = 1; ; tries++) {
    const answer = await ask();
    if (!refused(answer) || tries === 4) return answer;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

/** A house that is open for play. Only HouseSaves makes one. */
export class OpenHouse {
  private open = true;
  private revision: number;
  private readonly sections = new Map<string, string>();

  constructor(
    readonly slot: Slot,
    private readonly storage: StorageLike,
    private readonly checks: SectionChecks,
    private readonly now: () => number,
    /** Both copies as this page last saw them: anything else there is somebody else's save. */
    private readonly seen: Texts,
    /** The copy the next save replaces: never the latest good one. */
    private target: Copy,
    saved: SavedHouse | null,
    private readonly onClose: () => void,
  ) {
    this.revision = saved?.revision ?? 0;
    for (const [name, value] of Object.entries(saved?.sections ?? {})) this.sections.set(name, JSON.stringify(value));
  }

  /**
   * Save now, in one storage write that is finished when this returns: cheap enough to call
   * before every joust pass. All the sections land together or not at all.
   */
  save(change: HouseChange): SaveResult {
    if (!this.open || !canWriteSlot(this.slot, HOUSE_LOCK_NAMESPACE)) return failed('closed');
    const sections = new Map(this.sections);
    try {
      const problem = summaryProblem(change.summary);
      if (problem) return failed('invalid', problem);
      for (const [name, value] of Object.entries(change.sections)) {
        const bad = plainProblem(value);
        const unsound = bad ? `${name}: ${bad}` : sectionProblem(name, value, this.checks);
        if (unsound) return failed('invalid', unsound);
        sections.set(name, JSON.stringify(value));
      }
    } catch (error) {
      return failed('invalid', String(error)); // e.g. an object that contains itself
    }
    const text = encodeSave({ revision: this.revision + 1, savedAt: this.now(), summary: change.summary }, sections);

    const key = houseSaveKey(this.slot, this.target);
    try {
      const stored = readTexts(this.storage, this.slot);
      // A missing copy is not another tab's work: the browser's data was cleared. Save again.
      if (COPIES.some((copy) => stored[copy] !== null && stored[copy] !== this.seen[copy])) return failed('changed');
      this.storage.setItem(key, text);
      this.seen[this.target] = this.storage.getItem(key);
    } catch (error) {
      return failed(isFull(error) ? 'full' : 'blocked', String(error));
    }
    if (this.seen[this.target] !== text) return failed('blocked', 'the save did not read back the same');

    this.revision++;
    this.target = this.target === 'a' ? 'b' : 'a';
    for (const [name, json] of sections) this.sections.set(name, json);
    return { ok: true, revision: this.revision };
  }

  /** Stop saving and let another tab open this house. It does not save first. */
  close(): void {
    if (!this.open) return;
    this.open = false;
    this.onClose();
  }
}

export interface HouseSavesOptions {
  /** Each system's check of its own section, by section name. A section with no check is kept as it is. */
  checks?: SectionChecks;
  /** Asked at every call: the iPhone app swaps in its backed-up storage at boot. */
  storage?: () => StorageLike | null;
  now?: () => number;
}

/** Make one for the page and keep it. */
export class HouseSaves {
  private readonly checks: SectionChecks;
  private readonly storage: () => StorageLike | null;
  private readonly now: () => number;
  private current: OpenHouse | null = null;
  private last: Promise<unknown> = Promise.resolve();

  constructor(options: HouseSavesOptions = {}) {
    this.checks = options.checks ?? {};
    this.storage = options.storage ?? browserStorage;
    this.now = options.now ?? Date.now;
  }

  /** Every slot, for the title screen. Changes nothing. */
  list(): SlotListing[] {
    return SLOTS.map((slot): SlotListing => {
      const read = readSlot(this.storage(), slot, this.checks);
      if (read.status === 'empty') return { slot, status: 'empty' };
      if (read.status === 'ready') {
        const { saved: { summary, savedAt }, recovered } = read;
        return { slot, status: 'ready', summary, lastPlayed: savedAt, recovered };
      }
      return { slot, status: read.status, message: MESSAGES[read.status], detail: read.detail };
    });
  }

  /** Load a house to play it. Any other house open in this page is closed. */
  open(slot: Slot): Promise<OpenResult> {
    return this.inTurn(() => this.openNow(slot));
  }

  /** Put a new house in an empty slot, and save it at once. It never replaces a house. */
  start(slot: Slot, first: HouseChange): Promise<StartResult> {
    return this.inTurn(() => this.startNow(slot, first));
  }

  /** Delete whatever is in the slot, for good. Refused while another tab has it open. */
  delete(slot: Slot): Promise<DeleteResult> {
    return this.inTurn(() => this.deleteNow(slot));
  }

  /** One at a time, in the order asked: a double tap must not start two houses or share a lock. */
  private inTurn<T>(work: () => Promise<T>): Promise<T> {
    const result = this.last.then(work);
    this.last = result.catch(() => undefined);
    return result;
  }

  private async openNow(slot: Slot): Promise<OpenResult> {
    const before = readSlot(this.storage(), slot, this.checks);
    if (before.status !== 'ready') return failed(before.status, 'detail' in before ? before.detail : undefined);
    const refused = await this.claim(slot);
    if (refused) return refused;
    // Read again: another tab could have saved between the first look and the lock.
    const storage = this.storage();
    const read = readSlot(storage, slot, this.checks);
    if (!storage || read.status !== 'ready') {
      releaseSlotWriterSession();
      return failed(read.status === 'ready' ? 'blocked' : read.status, 'detail' in read ? read.detail : undefined);
    }
    const { summary, sections, savedAt } = read.saved;
    const house = this.adopt(slot, storage, read.texts, read.copy === 'a' ? 'b' : 'a', read.saved);
    return { ok: true, house, summary, sections, lastPlayed: savedAt, recovered: read.recovered };
  }

  private async startNow(slot: Slot, first: HouseChange): Promise<StartResult> {
    const occupied = (read: SlotRead): Failed<'occupied' | 'newer' | 'blocked'> | null =>
      read.status === 'empty' ? null
        : read.status === 'newer' || read.status === 'blocked' ? failed(read.status, read.detail) : failed('occupied');
    const before = occupied(readSlot(this.storage(), slot, this.checks));
    if (before) return before;
    const refused = await this.claim(slot);
    if (refused) return refused;
    const storage = this.storage();
    const read = readSlot(storage, slot, this.checks);
    if (!storage || read.status !== 'empty') {
      releaseSlotWriterSession();
      return occupied(read) ?? failed('blocked');
    }
    const house = this.adopt(slot, storage, read.texts, 'a', null);
    // Both copies from the start, so that a copy of an older house, put back from an iPhone's
    // backup, can never fill a gap beside this one.
    for (let n = 0; n < COPIES.length; n++) {
      const saved = house.save(first);
      if (saved.ok) continue;
      try { this.clear(storage, slot); } catch { /* the reason to report is the save's */ }
      house.close();
      return saved;
    }
    return { ok: true, house };
  }

  private clear(storage: StorageLike, slot: Slot): void {
    for (const copy of COPIES) storage.removeItem(houseSaveKey(slot, copy));
  }

  private async deleteNow(slot: Slot): Promise<DeleteResult> {
    const result = await patiently(() => withSlotWriter(slot, HOUSE_LOCK_NAMESPACE, (): DeleteResult => {
      const storage = this.storage();
      if (!storage) return failed('blocked', 'no storage');
      try {
        this.clear(storage, slot);
        const left = readTexts(storage, slot);
        if (left.a !== null || left.b !== null) return failed('blocked', 'the save is still there');
        // Before anything else can run: an autosave already waiting would put the house back.
        if (this.current?.slot === slot) this.current.close();
        return { ok: true };
      } catch (error) {
        return failed('blocked', String(error));
      }
    }), (answer) => answer.status === 'busy');
    if (!('value' in result)) return failed(result.status === 'busy' ? 'busy' : 'blocked', `lock ${result.status}`);
    return result.value;
  }

  /** Take the slot's lock. Success has already let go of the house that was open before. */
  private async claim(slot: Slot): Promise<Failed<'busy' | 'blocked'> | null> {
    const lock = await patiently(async () => {
      const answer = await acquireSlotWriterSession(slot, HOUSE_LOCK_NAMESPACE);
      if (answer !== 'acquired' && answer !== 'unsupported') return answer;
      // Closing the last house while this waited can have let go of the new lock too.
      if (!canWriteSlot(slot, HOUSE_LOCK_NAMESPACE)) return 'cancelled';
      // Hand over at once, so that closing the last house from here on leaves the lock alone.
      const previous = this.current;
      this.current = null;
      previous?.close();
      return answer;
    }, (answer) => answer !== 'acquired' && answer !== 'unsupported');
    return lock === 'acquired' || lock === 'unsupported' ? null : failed(lock === 'busy' ? 'busy' : 'blocked', `lock ${lock}`);
  }

  private adopt(slot: Slot, storage: StorageLike, texts: Texts, target: Copy, saved: SavedHouse | null): OpenHouse {
    const house: OpenHouse = new OpenHouse(slot, storage, this.checks, this.now, texts, target, saved, () => {
      if (this.current !== house) return;
      this.current = null;
      releaseSlotWriterSession();
    });
    this.current = house;
    return house;
  }
}
