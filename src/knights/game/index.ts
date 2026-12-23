// src/knights/game — the house game's rules put together: one game, one week, one save. No drawing and no DOM.
export * from './competitions';
export { latest, type CrierState } from './crier';
export { askDuty } from './duties';
export * from './game';
export { boardIsUp, candidates, homeThisWeek, mostFor, outing, outOnQuests, QUESTING, questOffer, questWords, sendParty, whyNotSend, type Candidate, type Homecoming, type Outing, mail, reply, type Mail } from './quests';
export { answerLiege, decreeNow, mustAnswer } from './liege';
export { buildRoom, pullDownRoom } from './keep';
export { atGate, findHome, livingHere, placesFor, sendOn, takeIn, turnUp, type LodgersState } from './lodgers';
export { afterHiring, HIRING_FROM, takeOn, type AfterHiring, type HiringState } from './hiring';
export type { Circuit, RaceRow } from '../tourney';
export { talkBefore, metAnybody } from './rivals';
export { strangerCase, suspectFigure } from './stranger';
export { hear, LINES, type LineId, type StewardState } from './steward';
export { atSupper, type SupperState } from './supper';
export type { Desk, OpenScreen, ScreenDef, System } from './system';
export { postRows, postWaiting, type PostRow } from './post';
export { openAt, rivalBook, type HousePage, type RiderPage } from './rivalBook';
export { SCREENS, SYSTEMS, type Game } from './systems';
