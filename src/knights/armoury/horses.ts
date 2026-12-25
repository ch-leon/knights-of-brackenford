// src/knights/armoury/horses.ts — horses as animals: they tire, go lame, get to know somebody, grow old, and now and then one dies.
// Pure, and the same for your house and a rival's: an armoury in, an armoury and what happened out.
//
// The dice for an event come from its own seed and the rider, never from the clock or the horse, so closing the game changes
// nothing, and picking another horse doesn't pick other dice.
import type { Rng } from '../../utils/rng';
import type { Coat } from '../../art/knights/roster';
import { SEASON } from '../house/tuning';
import { HORSES } from '../people/names';
import { between, branch } from '../people/roll';
import { legsFor, restedBy, tireBy, tiringOf, type Legs } from '../tourney/legs';
import { kitOn } from '../tourney/tent';
import type { Competition } from '../tourney/types';
import { COAT_KIND, HORSE_TUNING as T } from './tuning';
import { HABITS, LAST_SEASON, NOTES, YEARS, type HabitId } from './horseWords';
import type { Armoury, HorseSelf, Thing, Wearing } from './types';

export type HorseThing = Thing & { horse: HorseSelf };
export const isHorse = (t: Thing | undefined): t is HorseThing => t?.horse !== undefined;

// ── Who it is ──────────────────────────────────────────────────────────────

const own = ({ name, coat }: Pick<HorseSelf, 'name' | 'coat'>, what: string): Rng => branch(0, `${what} ${name} ${coat}`);
const HABIT_IDS = Object.keys(HABITS) as HabitId[];
/** The one thing it does. A horse from before there were any has had one all along. */
export const habitOf = (h: HorseSelf): HabitId => (h.habit !== undefined && h.habit in HABITS ? h.habit : own(h, 'habit').pick(HABIT_IDS));

const seasonOf = (turn: number): number => Math.floor((turn - 1) / SEASON.weeks);
/** How many seasons it has been ridden. */
export const seasonsOf = (h: HorseSelf, turn: number): number => Math.max(0, seasonOf(turn) - seasonOf(h.since));
export const ageOf = (h: HorseSelf, turn: number): number => T.startsAt + seasonsOf(h, turn);
/** Whether this season is its last. Everybody is told as the one before it ends. */
export const inLastSeason = (h: HorseSelf, turn: number): boolean => seasonsOf(h, turn) >= between(own(h, 'seasons'), T.seasons) - 1;
/** Its age and its habit, and whether it is nearly done. */
export const horseWords = (h: HorseSelf, turn: number): string[] => [YEARS(ageOf(h, turn)), HABITS[habitOf(h)], ...(inLastSeason(h, turn) ? [LAST_SEASON] : [])];

const COATS = Object.keys(COAT_KIND) as Coat[];
/** Somebody new, for a dealer or a rival. An older one has an earlier `since`, which can be before the game began. */
export function rollHorse(dice: Rng, turn: number, taken: readonly string[] = [], coats: readonly Coat[] = COATS): HorseSelf {
  const free = HORSES.filter((n) => !taken.includes(n)), name = dice.pick(free.length ? free : HORSES), coat = dice.pick(coats);
  return { name, coat, since: turn - between(dice, T.dealer) * SEASON.weeks, habit: dice.pick(HABIT_IDS) };
}

// ── How it is ──────────────────────────────────────────────────────────────

/** The same four words riders have. */
export const horseLegs = ({ horse }: { horse?: HorseSelf | undefined }): Legs => legsFor(horse?.tired);
const needs = (h: HorseSelf): number => ({ shadow: T.quick, biter: T.slow } as Partial<Record<HabitId, number>>)[habitOf(h)] ?? T.knows;
/** Whether it knows this rider, which makes it easier to ride and harder to lose. */
export const knowsRider = ({ horse }: { horse?: HorseSelf | undefined }, rider: string): boolean => horse !== undefined && (horse.together?.[rider] ?? 0) >= needs(horse);
/** Somebody who has had this horse since before you met either of them. */
export const longTogether = (h: HorseSelf, rider: string): HorseSelf => ({ ...h, together: { ...h.together, [rider]: needs(h) } });

export interface HorseNote { tone: 'bad' | 'good'; text: string }
/** What to be told before this rider takes it out. `rider` is a knight's id and name. */
export function horseNotes(t: Thing, rider: { id: string; name: string }, turn: number): HorseNote[] {
  if (!isHorse(t)) return [];
  const { name } = t.horse, tired = horseLegs(t) === 'tired', old = inLastSeason(t.horse, turn), risk = tired && old ? NOTES.tiredAndOld : tired ? NOTES.tired : old ? NOTES.old : null;
  return [...(risk ? [{ tone: 'bad' as const, text: risk(name) }] : []), ...(knowsRider(t, rider.id) ? [{ tone: 'good' as const, text: NOTES.knows(name, rider.name) }] : [])];
}

// ── What happens to it ─────────────────────────────────────────────────────

export interface HorseNews {
  what: 'died' | 'lame' | 'lentLame' | 'knows' | 'old' | 'retired';
  /** Its name. */
  horse: string;
  coat?: Coat;
  /** Whoever was riding. */
  rider?: { id: string; name: string };
  /** The event it happened at. */
  at?: string;
  weeks?: number;
  /** Everybody a dead horse knew. */
  knew?: readonly string[];
  /** Why sending a horse who died was a risk, if it was. */
  risked?: 'tired' | 'old' | 'both';
}
interface Happened { armoury: Armoury; news: readonly HorseNews[] }

/** Out of the stable for good. Whoever last had it is free to be given another. */
function gone(a: Armoury, t: HorseThing, turn: number, died: boolean): Armoury {
  const { name, coat } = t.horse, wearing: Record<string, Wearing> = {};
  for (const [id, on] of Object.entries(a.wearing)) {
    const { horse, spare, ...rest } = on, left: Wearing = { ...rest, ...(horse && horse !== t.id ? { horse } : {}), ...(spare && spare.id !== t.id ? { spare } : {}) };
    if (horse !== t.id && spare?.id !== t.id) wearing[id] = on; else if (Object.keys(left).length) wearing[id] = left;
  }
  return { ...a, wearing, things: a.things.filter((o) => o.id !== t.id), field: [...(a.field ?? []), { id: t.id, name, coat, turn, ...(died ? { died } : {}) }] };
}
/** Out to grass before its time, because you said so. */
export function toGrass(a: Armoury, id: string, turn: number): Armoury { const t = a.things.find((o) => o.id === id); return isHorse(t) ? gone(a, t, turn, false) : a; }
/** This one is that knight's, up to and including the turn `until`. */
export const promiseHorse = (a: Armoury, id: string, to: string, until: number): Armoury => { const t = a.things.find((o) => o.id === id); return isHorse(t) ? put(a, t, {}, { promised: { to, until } }) : a; };
const put = (a: Armoury, t: HorseThing, change: Partial<Thing>, horse: Partial<HorseSelf> = {}): Armoury => ({ ...a, things: a.things.map((o) => (o.id === t.id ? { ...o, ...change, horse: { ...t.horse, ...horse } } : o)) });

const LOUD: readonly string[] = ['quarterday', 'grand'];

/**
 * What a finished event did to the horses, once, as it finishes. Every joust is a chance of a lame horse and a much smaller one of a
 * dead one, and it shows after the last of them, so nobody rides a horse that isn't there. `mine` is whose horses these are.
 */
export function horsesAfter(start: Armoury, c: Competition, { turn, at, mine = c.mine }: { turn: number; at: string; mine?: readonly string[] }): Happened {
  const news: HorseNews[] = [];
  let a = start;
  for (const id of mine) {
    const who = c.entrants.find((e) => e.id === id);
    if (!who) continue;
    const rider = { id, name: who.name }, rode = new Map<string | undefined, { dies: number; lame: number }[]>();
    // Somebody who packed a second horse may have ridden both.
    c.bouts.forEach((b, i) => {
      if (!b.toll?.[id]) return;
      const d = branch(c.offer.seed, `horse ${id} ${i}`), on = kitOn(c, id, i)?.horse?.id;
      rode.set(on, [...(rode.get(on) ?? []), { dies: d.next(), lame: d.next() }]);
    });
    for (const [on, dice] of rode) {
      const t = a.things.find((o) => o.id === on);
      if (!isHorse(t)) { if (!on && dice.some((d) => d.lame < T.lame)) news.push({ what: 'lentLame', horse: '', rider, at }); continue; }
      const { horse } = t, about = { horse: horse.name, coat: horse.coat, rider, at }, tired = horseLegs(t) === 'tired' || horseLegs(t) === 'spent', old = inLastSeason(horse, turn);
      if (dice.some((d) => d.dies < (tired ? T.dies.tired : T.dies.rested) * (old ? T.lastSeason : 1))) {
        const knew = Object.keys(horse.together ?? {}).filter((o) => knowsRider(t, o));
        a = gone(a, t, turn, true);
        news.push({ ...about, what: 'died', knew, ...(tired || old ? { risked: tired && old ? 'both' : tired ? 'tired' : 'old' } : {}) });
        continue;
      }
      const habit = habitOf(horse), lame = dice.some((d) => d.lame < T.lame * (habit === 'careful' ? T.careful : 1));
      const together = { ...horse.together, [id]: (horse.together?.[id] ?? 0) + 1 }, now = { ...horse, together, tired: tireBy(horse.tired, tiringOf('joust') + (habit === 'drums' && LOUD.includes(c.offer.competition) ? T.drums : 0)) };
      // It misses this many whole weeks, starting with the next.
      a = put(a, t, lame ? { away: { why: 'lame', until: turn + 1 + T.lameWeeks } } : {}, now);
      if (lame) news.push({ ...about, what: 'lame', weeks: T.lameWeeks });
      if (knowsRider({ horse: now }, id) && !knowsRider(t, id)) news.push({ ...about, what: 'knows' });
    }
  }
  return { armoury: a, news };
}

/** The end of a week: whoever stayed in the stable is rested, and as a season ends the old ones go to the field. */
export function horsesWeek(start: Armoury, { turn, lastOfSeason }: { turn: number; lastOfSeason: boolean }): Happened {
  const news: HorseNews[] = [];
  let a = start;
  for (const t of start.things) {
    if (!isHorse(t)) continue;
    const { horse } = t, about = { horse: horse.name, coat: horse.coat };
    if (lastOfSeason && inLastSeason(horse, turn)) { a = gone(a, t, turn, false); news.push({ ...about, what: 'retired' }); continue; }
    if (lastOfSeason && inLastSeason(horse, turn + 1)) news.push({ ...about, what: 'old' });
    if (horse.tired && t.used !== turn) a = put(a, t, {}, { tired: habitOf(horse) === 'sleeper' ? Math.max(0, horse.tired - T.sleeperRest) : restedBy(horse.tired) });
  }
  return { armoury: a, news };
}

/** Forget anybody who has left the house. A horse remembers, but nobody asks it. */
export function onlyKnow(a: Armoury, house: readonly string[]): Armoury {
  const stale = (t: Thing): boolean => Object.keys(t.horse?.together ?? {}).some((id) => !house.includes(id));
  return a.things.some(stale) ? { ...a, things: a.things.map((t) => (isHorse(t) && stale(t) ? { ...t, horse: { ...t.horse, together: Object.fromEntries(Object.entries(t.horse.together!).filter(([id]) => house.includes(id))) } } : t)) } : a;
}
