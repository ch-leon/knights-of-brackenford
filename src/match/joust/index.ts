// src/match/joust/index.ts — the mounted joust: two riders, three passes, one call before each.
export * from './types';
export { BEATS, CALL_INFO, callEdge, counterTo, isCall, leanings, likelyCall, type CallInfo } from './calls';
export { allowedCalls, askable, effectsOn, type Askable, type Effect, type Fired, type Rule, type When } from './effects';
export { GEAR, isSplit, knobsOf, SLOTS, type Kit, type KindOf, type Piece, type Slot, type Step, type Treasure } from './kit';
export { GEAR_TUNING, type GearKnobs } from './kitTuning';
export { gearCredits, gearStory, type GearCredit } from './kitCredit';
export { attack, chanceOf, outcomeAt, type Attack, type Rider } from './odds';
export { fullCallOf, passInfo, ridePass, simulateJoust, startJoust, withAsk, type CallPlan, type FullCall, type JoustSetup, type PassCalls, type PassInfo } from './match';
export { awayColours, jouster, rivalHouse } from './roster';
export { habitsOf, honesty, SIGNS, tellOf, type Habits, type Sign, type Tell } from './tells';
export { JOUST_TUNING } from './tuning';
