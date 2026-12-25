// src/knights/tourney/index.ts — the competitions: many types, one set of rules, jousts and otherwise. No drawing, no saving,
// not in the main game yet.
export { seasonCalendar } from './calendar';
export * from './circuit';
export * from './competition';
export { COMPETITION_IDS, COMPETITIONS, SHAPE_NAMES, type CompetitionId, type CompetitionText } from './content';
export { barred, fieldFor, isPassing, isStranger, joins, newcomer, rivalHouses, sentFor, withMoves, yearOlder, type Rival, type RivalHouse, type Wanted } from './field';
export * from './legs';
export { numbersOf, textOf } from './offer';
export type { Pairing } from './shapes';
export { rating, SPORT_IDS, sportOf, SPORTS, suitability, type FieldResult, type FieldSport, type PairResult, type PairSport, type Sport, type SportId } from './sports';
export { bagOf, kitOn, pointless, putRight, squiresJob, TENT_JOBS, wearOf } from './tent';
export { COMPETITION_NUMBERS, TENT_TUNING, TOURNEY_TUNING, type CompetitionNumbers } from './tuning';
export { TWIST_IDS, twistOf, TWISTS, type Twist, type TwistId } from './twists';
export * from './types';
