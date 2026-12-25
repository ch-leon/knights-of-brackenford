// src/knights/tourney/tent.ts — what a rider carries from one joust to the next, and the one job there is
// time for in between.
//
// Nothing here throws a die. The wear is written on each bout and the job on the competition, so a reload
// finds the same shield, the same horse and the same job. Rivals and jousts you leave alone follow the
// same rules: their squire does whatever is needed most.
import type { Effect, Jouster, Kit } from '../../match/joust';
import type { Pairing } from './shapes';
import { TENT_TUNING as T } from './tuning';
import type { Competition, Spare, TentJob, Wear } from './types';

export const TENT_JOBS = ['mend', 'rest', 'calm', 'spy', 'swap'] as const satisfies readonly TentJob[];
const NEW: Wear = { cracks: 0, spurs: 0 };

type Day = Pick<Competition, 'entrants' | 'bouts' | 'tent'>;
/** Whether they had their spare on in bout number `at`, counting from 0. The one after the last is the one being ridden now. */
function swappedAt({ bouts, tent }: Day, id: string, at: number): boolean {
  const before = bouts.slice(0, at + 1).filter((b) => b.swapped === id).length;
  return (before + (at >= bouts.length && tent?.knight === id && tent.job === 'swap' ? 1 : 0)) % 2 === 1;
}
const riderIn = (c: Day, id: string): Competition['entrants'][number] | undefined => c.entrants.find((e) => e.id === id);
/** What a rider had on in one bout: `entrant.kit` is only what they arrived in. Without `at`, what they have on now. */
export function kitOn(c: Day, id: string, at = c.bouts.length): Kit | undefined {
  const { kit, spare } = riderIn(c, id) ?? {};
  return kit && spare && swappedAt(c, id, at) ? { ...kit, [spare.slot]: spare.piece } : kit;
}
/** What is in their bag before the job is chosen: the spare, or whatever they took off for it. */
export function bagOf(c: Competition, id: string): Spare | null {
  const { kit, spare } = riderIn(c, id) ?? {}, off = spare && kit?.[spare.slot];
  return !spare || !off ? null : swappedAt({ entrants: c.entrants, bouts: c.bouts }, id, c.bouts.length) ? { slot: spare.slot, piece: off } : spare;
}

/** The state a rider came back to the tent in, or, with `swap`, what they would be in after swapping. A shield keeps its own cracks and a horse its own tiredness, on or off. */
export function wearOf(c: Competition, id: string, swap = false): Wear {
  const slot = riderIn(c, id)?.spare?.slot, on = swappedAt({ entrants: c.entrants, bouts: c.bouts }, id, c.bouts.length) !== swap;
  const last = (what: 'shield' | 'horse'): Wear => {
    for (let i = c.bouts.length - 1; i >= 0; i--) { const b = c.bouts[i]!; if ((b.left === id || b.right === id) && (slot !== what || swappedAt(c, id, i) === on)) return b.worn?.[id] ?? NEW; }
    return NEW;
  };
  return { cracks: last('shield').cracks, spurs: last('horse').spurs };
}

/** What the squire does when nobody says. A cracked shield always comes first. Null when there is nothing to put right. */
export const squiresJob = ({ cracks, spurs }: Wear): 'mend' | 'rest' | null => (cracks > 0 ? 'mend' : spurs > 0 ? 'rest' : null);

/** Why there is no point in this job, or null if there is one. */
export function pointless(job: TentJob, { cracks, spurs }: Wear, bag: Spare | null = null): string | null {
  if (job === 'mend' && cracks <= 0) return 'Not a scratch on it';
  if (job === 'rest' && spurs <= 0) return 'Already fresh';
  if (job === 'swap' && !bag) return 'Nothing else was packed';
  return null;
}

/** After the job. */
export const putRight = ({ cracks, spurs }: Wear, job: TentJob | null): Wear => ({ cracks: job === 'mend' ? 0 : cracks, spurs: job === 'rest' ? 0 : spurs });

/** What each job brings to the next joust, and only that one: `lasting` keeps them off the day's list of what is spent. */
const CALMED: Effect = {
  id: 'tent-calm', name: 'Calm', uses: T.calm.uses, line: '{name} was out-called, breathed out, and carried on.', rules: [{ kind: 'edge', lost: T.calm.lost }],
};
const RESTED: Effect = {
  id: 'tent-rest', name: 'Rested horse', uses: T.rest.uses, when: { calls: ['spur'] }, line: '{name}\'s horse has had a nap and a bucket of oats.', rules: [{ kind: 'turn', lance: 'own', from: 'glance', to: 'shatter' }],
};
const SPIED_ON: Effect = {
  id: 'tent-spy', name: 'Spied on', when: { pass: 'first' }, line: 'Pip knew what {name} was up to.', rules: [{ kind: 'tell', honest: T.spy.honest }],
};
export const lasting = (id: string): boolean => ![CALMED, RESTED, SPIED_ON].some((e) => e.id === id);

/** The rider as they come out of the tent: worn, put right, and with whatever the job brought. */
export function outOfTheTent(c: Competition, p: Pick<Pairing, 'left' | 'right'>, rider: Jouster): Jouster {
  const asked = c.tent && (c.tent.knight === p.left || c.tent.knight === p.right) ? c.tent : null, mine = asked?.knight === rider.id;
  const wear = wearOf(c, rider.id, mine && asked.job === 'swap'), job = mine ? asked.job : squiresJob(wear), { cracks, spurs } = putRight(wear, job);
  const effects = [...(rider.effects ?? [])];
  if (job === 'calm') effects.push(CALMED);
  if (job === 'rest') effects.push(RESTED);
  // First, so that it beats anything else the rival has that changes their tell.
  if (asked?.job === 'spy' && !mine) effects.unshift(SPIED_ON);
  const start = { ...rider.start, ...(cracks ? { cracks } : {}), ...(spurs ? { spurs } : {}) };
  return { ...rider, ...(effects.length ? { effects } : {}), ...(Object.keys(start).length ? { start } : {}) };
}
