// src/knights/save/keys.ts — every key the house save keeps in browser storage.
//
// Houses live under these, so they never change, even if the game is renamed. All of them
// start `brackenford-`: rugby saves (`nrl-…`, `nrlsim.…`) can share the same browser storage
// and are never read, changed or deleted. No imports: the iPhone backup reads from here too
// (src/core/storage/nativeMirror.ts).

export const SLOTS = [1, 2, 3] as const;
export type Slot = (typeof SLOTS)[number];

/** Each slot holds its two latest saves. A write only ever replaces the older one. */
export const COPIES = ['a', 'b'] as const;
export type Copy = (typeof COPIES)[number];

export function houseSaveKey(slot: Slot, copy: Copy): string {
  return `brackenford-save-${slot}-${copy}`;
}

const HOUSE_SAVE_KEYS: ReadonlySet<string> = new Set(SLOTS.flatMap((slot) => COPIES.map((copy) => houseSaveKey(slot, copy))));

export function isHouseSaveKey(key: string): boolean {
  return HOUSE_SAVE_KEYS.has(key);
}

/** Keeps the two-tab lock on a house apart from the lock on the rugby slot of the same number. */
export const HOUSE_LOCK_NAMESPACE = 'brackenford-house';
