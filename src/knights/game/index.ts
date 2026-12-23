// src/knights/game — the house game's rules put together: one game, one week, one save. No drawing and no DOM.
export * from './competitions';
export { latest, type CrierState } from './crier';
export * from './game';
export { afterHiring, HIRING_FROM, takeOn, type AfterHiring, type HiringState } from './hiring';
export type { Circuit, RaceRow } from '../tourney';
export { talkBefore } from './rivals';
export { hear, LINES, type LineId, type StewardState } from './steward';
export type { Desk, OpenScreen, ScreenDef, System } from './system';
export { SCREENS, SYSTEMS, type Game } from './systems';
