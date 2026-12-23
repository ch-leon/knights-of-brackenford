// src/knights/tourney/tent.ts — what a rider carries from one joust to the next, and the one job there is
// time for in between.
//
// Nothing here throws a die. The wear is written on each bout and the job on the competition, so a reload
// finds the same shield, the same horse and the same job. Rivals and jousts you leave alone follow the
// same rules: their squire does whatever is needed most.
import type { Effect, Jouster } from '../../match/joust';
import type { Pairing } from './shapes';
import { TENT_TUNING as T } from './tuning';
import type { Competition, TentJob, Wear } from './types';

export const TENT_JOBS = ['mend', 'rest', 'calm', 'spy'] as const satisfies readonly TentJob[];
const NEW: Wear = { cracks: 0, spurs: 0 };

const lastOf = (c: Competition, id: string): Competition['bouts'][number] | undefined => [...c.bouts].reverse().find((b) => b.left === id || b.right === id);
/** The state a rider came back to the tent in. */
export const wearOf = (c: Competition, id: string): Wear => lastOf(c, id)?.worn?.[id] ?? NEW;

/** What the squire does when nobody says. A cracked shield always comes first. Null when there is nothing to put right. */
export const squiresJob = ({ cracks, spurs }: Wear): 'mend' | 'rest' | null => (cracks > 0 ? 'mend' : spurs > 0 ? 'rest' : null);

/** Why there is no point in this job, or null if there is one. */
export function pointless(job: TentJob, { cracks, spurs }: Wear): string | null {
  if (job === 'mend' && cracks <= 0) return 'Not a scratch on it';
  if (job === 'rest' && spurs <= 0) return 'Already fresh';
  return null;
}

/** After the job. */
export const putRight = ({ cracks, spurs }: Wear, job: TentJob | null): Wear => ({ cracks: job === 'mend' ? 0 : cracks, spurs: job === 'rest' ? 0 : spurs });

/** What each job brings to the next joust. The id has the joust's number in it, so the same job works again later in the day. */
const calmed = (joust: number): Effect => ({
  id: `tent-calm-${joust}`, name: 'Calm', uses: T.calm.uses, line: '{name} was out-called, breathed out, and carried on.', rules: [{ kind: 'edge', lost: T.calm.lost }],
});
const rested = (joust: number): Effect => ({
  id: `tent-rest-${joust}`, name: 'Rested horse', uses: T.rest.uses, when: { calls: ['spur'] }, line: '{name}\'s horse has had a nap and a bucket of oats.', rules: [{ kind: 'turn', lance: 'own', from: 'glance', to: 'shatter' }],
});
const spiedOn = (joust: number): Effect => ({
  id: `tent-spy-${joust}`, name: 'Spied on', when: { pass: 'first' }, line: 'Pip knew what {name} was up to.', rules: [{ kind: 'tell', honest: T.spy.honest }],
});

/** The rider as they come out of the tent: worn, put right, and with whatever the job brought. */
export function outOfTheTent(c: Competition, p: Pairing, rider: Jouster): Jouster {
  const asked = c.tent && (c.tent.knight === p.left || c.tent.knight === p.right) ? c.tent : null, mine = asked?.knight === rider.id;
  const wear = wearOf(c, rider.id), job = mine ? asked.job : squiresJob(wear), { cracks, spurs } = putRight(wear, job), joust = c.bouts.length;
  const effects = [...(rider.effects ?? [])];
  if (job === 'calm') effects.push(calmed(joust));
  if (job === 'rest') effects.push(rested(joust));
  // First, so that it beats anything else the rival has that changes their tell.
  if (asked?.job === 'spy' && !mine) effects.unshift(spiedOn(joust));
  const start = { ...rider.start, ...(cracks ? { cracks } : {}), ...(spurs ? { spurs } : {}) };
  return { ...rider, ...(effects.length ? { effects } : {}), ...(Object.keys(start).length ? { start } : {}) };
}
