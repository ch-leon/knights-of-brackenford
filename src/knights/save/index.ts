// src/knights/save/index.ts — the house save. How to use it: docs/knights/save.md.
export * from './autosave';
export type { HouseSummary, SectionCheck, SectionChecks } from './envelope';
export { SLOTS, type Slot } from './keys';
export * from './saves';
export { SAVE_VERSION } from './upgrades';
