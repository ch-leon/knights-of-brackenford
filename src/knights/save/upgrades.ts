// src/knights/save/upgrades.ts — bringing an older house save up to this version.
//
// To change the format: raise SAVE_VERSION by one and add the step that turns the previous
// version into it, e.g. `UPGRADES[1] = (save) => ({ ...save, sections: … })`. Steps run in
// order when a save is opened. The stored save is untouched until the next save, and even then
// the copy before it stays. An upgrade must pass on sections it does not know.

export const SAVE_VERSION = 1;

/** The parts of a save an upgrade may change. */
export interface UpgradableSave {
  summary: unknown;
  sections: Record<string, unknown>;
}

/** `UPGRADES[n]` turns a version n save into version n + 1. None yet: version 1 is the first. */
export const UPGRADES: Readonly<Record<number, (save: UpgradableSave) => UpgradableSave>> = {};
