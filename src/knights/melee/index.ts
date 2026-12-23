// src/knights/melee/index.ts — the melee: four against four on foot. Where you stand them is most of
// it, then two shouts. No drawing, no saving, not in the main game yet.
export * from './types';
export { bestPlacing, fit, likelyShout, rivalPlacing, rumour, SHAPES_OF_FOUR, type Rumour } from './captain';
export { canShout, fightBeat, formOn, meleeInfo, shoutsLeft, simulateMelee, startMelee, type MeleePlan, type MeleeSetup, type Shouts } from './melee';
export { standing } from './moves';
export { muster, MUSTER_CALLS, musterCall, musterCalls, placingCall, rumourAt, WAIT, type Muster } from './muster';
export { MELEE_TUNING } from './tuning';
export { formWord, POST_INFO, SHOUT_INFO, whyItWent } from './words';
