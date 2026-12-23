// src/knights/game/duties.ts — light duties join the game: what the hurt knights have been asked to do this
// week. The jobs themselves are in src/knights/house/duties.ts.
import { dropDuty, dutiesStep, DUTY_IDS, giveDuty, infirmary, noDuties, type Duty } from '../house';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

/** Ask a hurt knight to do something gentle this week, or send them back to bed with null. */
export function askDuty(game: Game, knightId: string, duty: Duty | null): { ok: true; game: Game } | { ok: false; message: string } {
  const done = duty ? giveDuty(game.house, game.duties, knightId, duty) : { ok: true as const, duties: dropDuty(game.duties, knightId) };
  return done.ok ? { ok: true, game: { ...game, duties: done.duties } } : done;
}

const isDuty = (v: unknown): boolean => isRecord(v) && DUTY_IDS.some((id) => id === v.job) && (v.job !== 'coach' || typeof v.pupil === 'string');

export const duties: System<Game, 'duties'> = {
  id: 'duties',
  fresh: noDuties,
  check: (v) => (isRecord(v) ? firstProblem([isRecord(v.jobs) && Object.values(v.jobs).every(isDuty), 'a job nobody has heard of']) : 'not an object'),
  steps: [dutiesStep<Game>()],
  // Only while there is somebody in bed: a button in the corner, and one on the building if there is one.
  screens: [{ id: 'infirmary', label: 'Infirmary', place: 'home', at: 'infirmary', when: ({ house, duties: jobs }) => infirmary(house, jobs).length > 0, load: () => import('../ui/screens/infirmary') }],
};
