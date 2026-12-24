// src/knights/house/duties.ts — light duties: one gentle job a week for a knight in the infirmary. Each is worth
// less than the week they would have had on their feet, so nobody is ever glad to be hurt.
import type { Rng } from '../../utils/rng';
import { learns } from '../people';
import { change, giveXp, knightIn, note, turnOf, whereabouts } from './house';
import { overallOf } from './knight';
import { DUTIES } from './tuning';
import type { HouseKnight, HouseState } from './types';
import type { HasHouse, WeekStep } from './week';
import { WORDS } from './words';

export const DUTY_IDS = ['tavern', 'coach', 'memoirs'] as const;
export type DutyId = (typeof DUTY_IDS)[number];
/** A job for this week. Coaching needs somebody to coach. */
export type Duty = { job: 'tavern' } | { job: 'memoirs' } | { job: 'coach'; pupil: string };

/** Who is doing what this week, by knight. Everyone is asked again each week. */
export interface DutiesState { jobs: Readonly<Record<string, Duty>> }
export interface HasDuties extends HasHouse { duties: DutiesState }

export const noDuties = (): DutiesState => ({ jobs: {} });

type Answer = { ok: true; duties: DutiesState } | { ok: false; message: string };
const no = (message: string): Answer => ({ ok: false, message });

/** Why this knight can't coach that one this week, or null. */
function noLesson(h: HouseState, { jobs }: DutiesState, coach: HouseKnight, pupilId: string): string | null {
  const pupil = knightIn(h, pupilId), say = WORDS.duties.no;
  if (h.owed > 0) return say.owing;
  if (!pupil) return WORDS.no.stranger;
  if (whereabouts(h, pupilId).at !== 'home') return say.pupilOut(pupil.name);
  if (!learns(pupil.age)) return say.tooOld(pupil.name);
  if (overallOf(coach) - overallOf(pupil) < DUTIES.coach.better) return say.tooGood(pupil.name, coach.name);
  if (Object.entries(jobs).some(([id, d]) => id !== coach.id && d.job === 'coach' && d.pupil === pupilId)) return say.taken(pupil.name);
  return null;
}

/** Give a hurt knight a job for this week, in place of any they had. Nothing is paid until the week ends. */
export function giveDuty(h: HouseState, duties: DutiesState, id: string, duty: Duty): Answer {
  const k = knightIn(h, id);
  if (!k) return no(WORDS.no.stranger);
  if (whereabouts(h, id).at !== 'hurt') return no(WORDS.duties.no.fit(k.name));
  const why = duty.job === 'coach' ? noLesson(h, duties, k, duty.pupil) : null;
  return why === null ? { ok: true, duties: { jobs: { ...duties.jobs, [id]: duty } } } : no(why);
}

/** Back to bed. */
export const dropDuty = ({ jobs }: DutiesState, id: string): DutiesState => ({ jobs: Object.fromEntries(Object.entries(jobs).filter(([k]) => k !== id)) });

export interface Patient {
  knight: HouseKnight;
  /** Still to go, this one included. */
  weeks: number;
  duty: Duty | null;
  /** Who they could coach this week. If it is empty, leave the job off the list. */
  pupils: readonly HouseKnight[];
}

/** Everybody a screen should offer a job to. */
export function infirmary(h: HouseState, duties: DutiesState): Patient[] {
  return h.knights.flatMap((knight): Patient[] => {
    const w = whereabouts(h, knight.id);
    if (w.at !== 'hurt') return [];
    return [{ knight, weeks: w.weeks, duty: duties.jobs[knight.id] ?? null, pupils: h.knights.filter((p) => p !== knight && noLesson(h, duties, knight, p.id) === null) }];
  });
}

/** One job done, and what came of it. */
function work(h: HouseState, k: HouseKnight, duty: Duty, dice: Rng): HouseState {
  const say = WORDS.duties, line = (lines: readonly ((name: string) => string)[]): string => lines[Math.floor(dice.next() * lines.length)]!(k.name);
  if (duty.job === 'tavern') return change(h, { crowns: DUTIES.tavern.crowns }, line(say.tavern));
  if (duty.job === 'memoirs') return change(h, { renown: DUTIES.memoirs.renown }, line(say.memoirs));
  const pupil = knightIn(h, duty.pupil);
  // The pupil was free when the lesson was planned. Since then they may have ridden out, been hurt or left.
  if (!pupil || whereabouts(h, pupil.id).at !== 'home') return note(h, { what: 'news', knightId: k.id, text: say.stoodUp(k.name, pupil?.name) });
  return giveXp(h, pupil.id, DUTIES.coach.xp, say.coached(k.name), `coach:${k.id}`);
}

/** The week's gentle jobs, done before anybody is let out of bed. Then the slate is wiped. */
export function dutiesStep<G extends HasDuties>(): WeekStep<G> {
  return { id: 'duties', when: 'training', run: (game, { dice }) => {
    const { house: before, duties: { jobs } } = game;
    // In the order the knights stand in, not the order they were asked, so a reloaded save plays out the same.
    const house = before.knights.reduce((h, k) => {
      const duty = jobs[k.id];
      return duty && (h.hurt[k.id] ?? 0) > turnOf(h) ? work(h, k, duty, dice) : h;
    }, before);
    return { ...game, house, duties: noDuties() };
  } };
}
