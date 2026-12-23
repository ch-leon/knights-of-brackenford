// src/knights/game — the house game's rules put together: one game, one week, one save. No drawing and no DOM.
export * from './competitions';
export { latest, type CrierState } from './crier';
export * from './game';
export type { Circuit, RaceRow } from '../tourney';
export { metAnybody, talkBefore } from './rivals';
export { hear, LINES, type LineId, type StewardState } from './steward';
export type { Desk, OpenScreen, ScreenDef, System } from './system';
export { openAt, rivalBook, type HousePage, type RiderPage } from './rivalBook';
export { SCREENS, SYSTEMS, type Game } from './systems';
