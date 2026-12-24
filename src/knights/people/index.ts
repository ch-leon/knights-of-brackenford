// src/knights/people/index.ts — knights for hire: who they are, what they cost and where you meet
// them. No drawing code and no DOM. The eight named knights stay in src/art/knights/roster.ts.
export { birthday, hasHadEnough, learns, reachOf, yearsOf, type Years } from './ageing';
export { boardAt, nextWeek, openBoard, type Candidate, type HiringBoard, type Known } from './board';
export { EARNED_NAMES, earnedBy, knownAs, type Deed, type Deeds, type EarnedName, type EarnedNameId } from './earned';
export {
  alike, confusable, hiringFee, keyStats, makeHousehold, makeRecruit, makeUnlike, overallAs, weeklyWage, type Recruit, type RecruitOptions, type Stats,
} from './recruit';
export { JOUST_TRAITS, joustEffects, SPRING_WEEKS } from './joustTraits';
export { addWays, moveEarned, moveEffects, moveOf, SIGNATURE_MOVES, WAYS, wayWon, type SignatureMove, type SignatureMoveId, type Way, type Ways } from './moves';
export { HABITS, type Habit } from './habits';
export { argument, isOathId, OATH_IDS, OATH_TEXT, oathOf, sulking, type Breach, type Facts, type OathId, type OathOffer, type Sworn } from './oaths';
export { trait, TRAITS, type Trait } from './traits';
export { AGEING, BOARD, CLASSES, HOUSE_SIZE, OATHS, ORDERS, TIERS, type Order, type Tier } from './tuning';
