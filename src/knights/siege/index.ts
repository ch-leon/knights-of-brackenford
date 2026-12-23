// src/knights/siege/index.ts — the wooden castle: five of yours storm it, five of theirs hold it, and
// everybody goes home for supper. Who does which job is most of it, then two shouts. No drawing, no saving.
export * from './types';
export { at, bestJobs, canShout, fit, going, likelyShout, minding, ownJobs, rivalPosts, rumour, shoutsLeft, siegecraft, SPLITS, USUAL, type JobCounts, type Rumour } from './captain';
export { siegeInfo, simulateSiege, startSiege, stormBeat, type SiegePlan, type SiegeSetup } from './siege';
export { jobsCall, rumourAt, storm, STORM_CALLS, stormCall, stormCalls, WAIT, type Storm } from './storm';
export { SIEGE_TUNING } from './tuning';
export { formWord, JOB_INFO, missileFor, MISSILES, SHOUT_INFO, whyItWent, type Missile } from './words';
