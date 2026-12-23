// src/knights/house/week.ts — the week turning, as a short list of steps in a fixed order.
//
// Another system joins in by handing endWeek() a step with a place in WEEK_ORDER. It gets the whole game,
// so it can move its own state along and the house's in one go:
//
//   const market: WeekStep<Game> = { id: 'market', when: 'village', run: (g) => ({ ...g, house: change(g.house, { crowns: 30 }, 'Market day') }) };
//   game = endWeek(game, [market]);
import type { Rng } from '../../utils/rng';
import { diceFor } from '../quests/dice';
import { healer, overslept, trainingRate } from './habits';
import { afterWeek } from '../bonds';
import { atHome, bonded, change, giveXp, knightIn, newTally, note, remember, turnOf, wageBill } from './house';
import { askingWage } from './knight';
import { fillBeds, payGifts, payRent } from './spoils';
import { SEASON, TRAINING, WAGES } from './tuning';
import type { HouseState, Line } from './types';
import { WORDS } from './words';

/** Steps run in this order, and within a place in the order they were handed over. After the last, the week is summed up and the next begins. */
export const WEEK_ORDER = ['village', 'training', 'healing', 'wages', 'competitions', 'quests', 'season'] as const;
export type WeekPlace = (typeof WEEK_ORDER)[number];

export interface HasHouse { house: HouseState }
export interface Moment { turn: number; season: number; week: number; /** The Grand Tourney's week. */ lastOfSeason: boolean; /** This step's own dice, this week. */ dice: Rng }
export interface WeekStep<G extends HasHouse> { id: string; when: WeekPlace; run(game: G, at: Moment): G }

/**
 * Whoever is at home with nothing else on, less what the village has already taught them this week. Riding,
 * questing and mending all take the week instead. Traits decide how much goes in.
 */
function train(h: HouseState): HouseState {
  if (h.owed > 0) return note(h, { what: 'wages', text: WORDS.noTraining });
  // The rate is read from the house as the week began, so nobody's lesson depends on who went first.
  return atHome(h).reduce((now, k) => (overslept(h, k.id) ? note(now, { what: 'news', knightId: k.id, text: WORDS.overslept(k.name) })
    : giveXp(now, k.id, Math.round(TRAINING.week * trainingRate(h, k.id) - (h.taught?.[k.id] ?? 0)), WORDS.training, 'training')), h);
}

/** With Healing Hands about, everyone who would still be in bed next week gets a second week's mending in this one. Not in the week they were hurt: no mending starts until the next. */
function tend(h: HouseState): HouseState {
  const next = turnOf(h) + 1, by = healer(h), fresh = new Set(h.diary.lines.filter((l) => l.what === 'hurt').map((l) => l.knightId));
  const slow = Object.keys(h.hurt).filter((id) => h.hurt[id]! > next && !fresh.has(id));
  if (!by || !slow.length) return h;
  return note({ ...h, hurt: { ...h.hurt, ...Object.fromEntries(slow.map((id) => [id, h.hurt[id]! - 1])) } }, { what: 'news', knightId: by.id, text: WORDS.mending(by.name) });
}

function heal(before: HouseState): HouseState {
  const h = tend(before), next = turnOf(h) + 1, up = Object.keys(h.hurt).filter((id) => h.hurt[id]! <= next);
  if (!up.length) return h;
  const left = Object.fromEntries(Object.entries(h.hurt).filter(([, fit]) => fit > next));
  return note({ ...h, hurt: left }, ...up.flatMap((id): Line[] => { const k = knightIn(h, id); return k ? [{ what: 'fit', knightId: id, text: WORDS.fit(k.name) }] : []; }));
}

/**
 * Old wages first, then this week's, down to the last few crowns, which stay so there is always an entry fee.
 * What is left is owed, up to a limit, so a bad month is never a hole nobody can climb out of. Nobody walks
 * out: they stop training until they are paid.
 */
function payWages(h: HouseState): HouseState {
  const bill = wageBill(h), purse = Math.max(0, h.crowns - WAGES.leave), back = Math.min(h.owed, purse), now = Math.min(bill, purse - back);
  const owed = Math.min(h.owed - back + bill - now, bill * WAGES.mostOwedWeeks);
  let next = h;
  if (back) next = change(next, { crowns: -back }, WORDS.backPay, 'wages');
  if (now) next = change(next, { crowns: -now }, WORDS.wages(h.knights.length), 'wages');
  if (owed) next = h.knights.reduce((now, k) => remember(now, k.id, ['unpaid']), change(next, { renown: -WAGES.renownLost }, WORDS.unpaid(owed), 'wages'));
  return { ...next, owed };
}

/** At the end of a season everyone asks for more if they are worth more. Nobody asks for less. */
function review(h: HouseState): HouseState {
  const lines: Line[] = [], knights = h.knights.map((k) => {
    const wage = k.wage + Math.max(0, Math.round((askingWage(k) - k.wage) * WAGES.raise));
    if (wage > k.wage) lines.push({ what: 'raise', knightId: k.id, text: WORDS.raise(k.name, k.wage, wage) });
    return wage > k.wage ? { ...k, wage } : k;
  });
  return note({ ...h, knights }, ...lines);
}

function houseSteps<G extends HasHouse>(): WeekStep<G>[] {
  const step = (id: string, when: WeekPlace, run: (h: HouseState, at: Moment) => HouseState): WeekStep<G> => ({ id, when, run: (g, at) => ({ ...g, house: run(g.house, at) }) });
  return [step('rent', 'village', payRent), step('training', 'training', train), step('healing', 'healing', heal), step('wages', 'wages', payWages),
    step('bonds', 'season', (h, at) => bonded(h, afterWeek(h.knights, atHome(h).map((k) => k.id), at.turn, at.dice))),
    step('wage-review', 'season', (h, at) => (at.lastOfSeason ? review(h) : h)),
    step('patrons', 'season', (h, at) => (at.lastOfSeason ? payGifts(h) : h)), step('beds', 'season', fillBeds)];
}

/** Every step a week will run, in order. */
export function weekSteps<G extends HasHouse>(extra: readonly WeekStep<G>[] = []): WeekStep<G>[] {
  const all = [...houseSteps<G>(), ...extra], twice = all.find((s, i) => all.findIndex((o) => o.id === s.id) !== i);
  if (twice) throw new Error(`Two week steps are called ${twice.id}`);
  return WEEK_ORDER.flatMap((place) => all.filter((s) => s.when === place));
}

/** Close the diary into a summary and open the next week, or the next season. */
function turnOver(h: HouseState): HouseState {
  const { season, week, crowns, renown, diary } = h, { taught: _, ...rest } = h, over = week >= SEASON.weeks, turn = turnOf(h) + 1;
  return {
    ...rest, ...(over ? { season: season + 1, week: 1, tally: newTally(season + 1), seasons: [...h.seasons, h.tally] } : { week: week + 1 }),
    busy: Object.fromEntries(Object.entries(h.busy).filter(([, b]) => b.freeFrom > turn)),
    lastWeek: { season, week, crowns: { from: diary.crowns, to: crowns }, renown: { from: diary.renown, to: renown }, lines: diary.lines },
    diary: { crowns, renown, lines: [] },
  };
}

/** Finish this week and start the next. The same game and the same steps always give the same week. */
export function endWeek<G extends HasHouse>(game: G, extra: readonly WeekStep<G>[] = []): G {
  const { seed, season, week } = game.house, turn = turnOf(game.house), lastOfSeason = week >= SEASON.weeks;
  const done = weekSteps(extra).reduce((g, s) => s.run(g, { turn, season, week, lastOfSeason, dice: diceFor(seed, turn, `step:${s.id}`) }), game);
  return { ...done, house: turnOver(done.house) };
}
