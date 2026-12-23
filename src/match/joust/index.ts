// src/match/joust/index.ts — the mounted joust: two riders, three passes, one call before each.
export * from './types';
export { BEATS, CALL_INFO, callEdge, counterTo, isCall, leanings, likelyCall, type CallInfo } from './calls';
export { attack, chanceOf, outcomeAt, type Attack, type Rider } from './odds';
export { passInfo, ridePass, simulateJoust, startJoust, type CallPlan, type JoustSetup, type PassCalls, type PassInfo } from './match';
export { jouster, rivalHouse } from './roster';
export { JOUST_TUNING } from './tuning';
