// src/knights/house/house.ts — a house, and everything that can change it between two weeks. Pure: every
// function takes a house and gives back a new one. Every change leaves a line in the diary saying why.
import type { HouseId } from '../../art/knights/palette';
import type { KnightId, StatId } from '../../art/knights/roster';
import { afterCompetition, forget, type Changed } from '../bonds';
import type { Contract, Length } from '../contracts';
import { addWays, knownAs, learns, moveEarned, moveOf, type Deed, type EarnedNameId, type Recruit, type Ways } from '../people';
import { hurtWeeksFor, renownHabit, sulkingHabit } from '../people/habits';
import { newLand } from '../land';
import { diceFor } from '../quests/dice';
import { hiredKnight, learn, namedKnight, raiseStat } from './knight';
import { becauseOf, namesFor } from './naming';
import { HOUSE, SEASON } from './tuning';
import type { CompetitionResult, Errand, HouseKnight, HouseState, Line, Outcome, SeasonTally } from './types';
import { WORDS } from './words';

const no = (message: string): { ok: false; message: string } => ({ ok: false, message });
export const newTally = (season: number): SeasonTally => ({ season, earned: 0, spent: 0, renown: 0, ridden: 0, won: 0, unhorsings: 0 });

/** What a house has before its first quest, and what one saved before quests paid in full is given when it is opened. */
export const NO_SPOILS: Pick<HouseState, 'patrons' | 'waiting'> = { patrons: {}, waiting: [] };

export interface NewHouse { seed: number; name: string; colours: HouseId; /** The first four, if not the usual ones. */ knights?: readonly KnightId[] }

export function newHouse({ seed, name, colours, knights = HOUSE.starters }: NewHouse): HouseState {
  if (!Number.isInteger(seed)) throw new Error('A house seed is a whole number');
  const { crowns, renown } = HOUSE;
  return {
    seed, name, colours, crowns, renown, season: 1, week: 1, knights: knights.map((id) => namedKnight(id, 1)),
    hurt: {}, busy: {}, owed: 0, land: newLand(colours), ...NO_SPOILS, applied: [], diary: { crowns, renown, lines: [] }, lastWeek: null, tally: newTally(1), seasons: [],
  };
}

/** Weeks since the start, from 1. It never goes back to 1. */
export const turnOf = (h: Pick<HouseState, 'season' | 'week'>): number => (h.season - 1) * SEASON.weeks + h.week;
export const wageBill = (h: Pick<HouseState, 'knights'>): number => h.knights.reduce((n, k) => n + k.wage, 0);
export const knightIn = (h: Pick<HouseState, 'knights'>, id: string): HouseKnight | undefined => h.knights.find((k) => k.id === id);

export const note = (h: HouseState, ...lines: readonly Line[]): HouseState => ({ ...h, diary: { ...h.diary, lines: [...h.diary.lines, ...lines] } });
const swap = (h: HouseState, knight: HouseKnight): HouseState => ({ ...h, knights: h.knights.map((k) => (k.id === knight.id ? knight : k)) });

/** Put knights back whose ties have changed, and say so in the diary. */
export const bonded = (h: HouseState, { knights, lines }: Changed<HouseKnight>): HouseState => note({ ...h, knights }, ...lines.map((l): Line => ({ what: 'news', ...l })));

// ── Crowns and renown ──────────────────────────────────────────────────────

/** Move crowns, renown or both, and write down why. Neither goes below nothing, and the line says what really moved. */
export function change(h: HouseState, by: { crowns?: number; renown?: number }, text: string, what?: Line['what']): HouseState {
  const crowns = Math.max(-h.crowns, Math.round(by.crowns ?? 0)), renown = Math.max(-h.renown, Math.round(by.renown ?? 0));
  const t = h.tally, tally = { ...t, earned: t.earned + Math.max(0, crowns), spent: t.spent + Math.max(0, -crowns), renown: t.renown + renown };
  const line: Line = { what: what ?? (crowns ? 'crowns' : 'renown'), text, ...(crowns ? { crowns } : {}), ...(renown ? { renown } : {}) };
  return note({ ...h, crowns: h.crowns + crowns, renown: h.renown + renown, tally }, line);
}

/** Buy something: an entry, a building, a gift for the horse. */
export function spend(h: HouseState, cost: number, text: string): Outcome {
  return cost > h.crowns ? no(WORDS.no.poor(cost, h.crowns)) : { ok: true, house: cost > 0 ? change(h, { crowns: -cost }, text) : h };
}

// ── Where everybody is ─────────────────────────────────────────────────────

export type Whereabouts = { at: 'home' } | { at: 'hurt'; weeks: number } | { at: 'busy'; errand: Errand; weeks: number };

/** What a knight is doing this week, and for how many more weeks, this one included. Only one at home can be given something to do. */
export function whereabouts(h: HouseState, id: string): Whereabouts {
  const turn = turnOf(h), busy = h.busy[id], fit = h.hurt[id] ?? 0;
  if (busy && busy.freeFrom > turn) return { at: 'busy', errand: { kind: busy.kind, id: busy.id, title: busy.title }, weeks: busy.freeFrom - turn };
  return fit > turn ? { at: 'hurt', weeks: fit - turn } : { at: 'home' };
}
export const atHome = (h: HouseState): HouseKnight[] => h.knights.filter((k) => whereabouts(h, k.id).at === 'home');

/** Why this knight can't be given something to do, or null. */
function excuse(h: HouseState, id: string): string | null {
  const k = knightIn(h, id), w = whereabouts(h, id);
  if (!k) return WORDS.no.stranger;
  return w.at === 'hurt' ? WORDS.no.hurt(k.name, w.weeks) : w.at === 'busy' ? WORDS.no.busy(k.name, w.errand.title) : null;
}

/** Give knights something to do, from this week, for this many weeks. The one door to competitions and quests, so nobody is in two places. */
export function send(h: HouseState, ids: readonly string[], errand: Errand, weeks = 1): Outcome {
  if (!ids.length) return no(WORDS.no.nobody);
  if (new Set(ids).size < ids.length) return no(WORDS.no.twice);
  for (const id of ids) { const why = excuse(h, id); if (why) return no(why); }
  const freeFrom = turnOf(h) + Math.max(1, weeks), { kind, id, title } = errand;
  return { ok: true, house: { ...h, busy: { ...h.busy, ...Object.fromEntries(ids.map((k) => [k, { kind, id, title, freeFrom }])) } } };
}

/** Send word to come back: free again next week, whatever they were doing. */
export function callBack(h: HouseState, ids: readonly string[]): HouseState {
  const next = turnOf(h) + 1, busy = Object.entries(h.busy).map(([id, b]) => [id, ids.includes(id) ? { ...b, freeFrom: Math.min(b.freeFrom, next) } : b] as const);
  return { ...h, busy: Object.fromEntries(busy) };
}

/**
 * The one rule for being hurt, whatever did it: they miss this many whole weeks after this one,
 * give or take what their traits make of it. A second knock never shortens the first.
 */
export function hurt(h: HouseState, id: string, weeks: number, why: string): HouseState {
  const k = knightIn(h, id), turn = turnOf(h);
  if (!k || weeks <= 0) return h;
  const fitFrom = Math.max(h.hurt[id] ?? 0, turn + 1 + hurtWeeksFor(weeks, k.traits));
  return remember(note({ ...h, hurt: { ...h.hurt, [id]: fitFrom } }, { what: 'hurt', knightId: id, weeks: fitFrom - turn - 1, text: WORDS.hurt(k.name, fitFrom - turn - 1, why) }), id, ['hurt']);
}

/** The weeks these knights miss for what happened in one week's lines: the last word on each, and the longest of those, or 0. A result only knows what the fall was worth, before traits and decrees. */
export const weeksHurt = (lines: readonly Pick<Line, 'knightId' | 'weeks'>[], ids: readonly string[]): number =>
  Math.max(0, ...ids.map((id) => lines.reduce((n, l) => (l.knightId === id ? l.weeks ?? n : n), 0)));

// ── Getting better ─────────────────────────────────────────────────────────

const statLine = (k: HouseKnight, stat: StatId, points: number, why: string): Line => ({ what: 'stat', knightId: k.id, stat, points, text: WORDS.stat(k.name, stat, points, why) });

/** Experience from anywhere. `source` keeps its dice apart from everything else's that week. */
export function giveXp(h: HouseState, id: string, xp: number, why: string, source: string): HouseState {
  const k = knightIn(h, id);
  // Past a certain age there is nothing left to teach them.
  if (!k || xp <= 0 || !learns(k.age)) return h;
  const { knight, gained } = learn(k, xp, diceFor(h.seed, turnOf(h), `xp:${source}:${id}`));
  return note(swap(h, knight), ...(Object.entries(gained) as [StatId, number][]).map(([s, n]) => statLine(k, s, n, why)));
}

/** Points in one stat, up to the knight's ceiling. For a building that trains that stat. */
export function giveStat(h: HouseState, id: string, stat: StatId, points: number, why: string): HouseState {
  const k = knightIn(h, id);
  if (!k || !learns(k.age)) return h;
  const got = raiseStat(k, stat, points);
  return got.points ? note(swap(h, got.knight), statLine(k, stat, got.points, why)) : h;
}

// ── Names they earn ────────────────────────────────────────────────────────

/** Change a knight and count these deeds. If that earns them a name, the diary says so; `nameOffers` keeps asking until it is answered. */
export function remember(h: HouseState, id: string, deeds: readonly Deed[], also: (k: HouseKnight) => HouseKnight = (k) => k): HouseState {
  const k = knightIn(h, id);
  if (!k) return h;
  const count: Partial<Record<Deed, number>> = { ...k.deeds };
  for (const d of deeds) count[d] = (count[d] ?? 0) + 1;
  const knight = also({ ...k, ...(deeds.length ? { deeds: count } : {}) }), had = namesFor(h, k).map((n) => n.id);
  const lines = namesFor(h, knight).filter((n) => !had.includes(n.id)).map((n): Line => ({ what: 'name', knightId: id, text: becauseOf(n, k) }));
  return note(swap(h, knight), ...lines);
}

/** Say whether an earned name sticks. If it does, it takes the place of the one they had. If not, it is never brought up again. */
export function answerName(h: HouseState, id: string, nameId: EarnedNameId, sticks: boolean): Outcome {
  const k = knightIn(h, id);
  if (!k) return no(WORDS.no.stranger);
  const n = namesFor(h, k).find((o) => o.id === nameId);
  if (!n) return no(WORDS.no.noName);
  const answered: HouseKnight = { ...k, namesAnswered: [...(k.namesAnswered ?? []), n.id] };
  if (!sticks) return { ok: true, house: swap(h, answered) };
  const named = { ...answered, byname: n.name };
  return { ok: true, house: note(swap(h, named), { what: 'name', knightId: id, text: WORDS.named(knownAs(named)) }) };
}

// ── Coming and going ───────────────────────────────────────────────────────

/** Take somebody on, for the fee they are asking. It is two seasons if nobody says. */
export function hire(h: HouseState, r: Recruit, seasons?: Length): Outcome {
  if (h.knights.length >= HOUSE.most) return no(WORDS.no.full(HOUSE.most));
  if (knightIn(h, r.id)) return no(WORDS.no.already(r.name));
  if (h.owed > 0) return no(WORDS.no.owing);
  if (r.fee > h.crowns) return no(WORDS.no.poor(r.fee, h.crowns));
  return { ok: true, house: change({ ...h, knights: [...h.knights, hiredKnight(r, turnOf(h), seasons)] }, { crowns: -r.fee }, WORDS.joined(r.title), 'joined') };
}

/** A knight a quest promised. No fee, and they come even to a house that owes wages. With no bed free they wait for one. */
export function welcome(h: HouseState, r: Recruit): HouseState {
  if (h.knights.length >= HOUSE.most) return note({ ...h, waiting: [...h.waiting, r] }, { what: 'news', text: WORDS.waiting(r.title) });
  return note({ ...h, knights: [...h.knights, hiredKnight(r, turnOf(h))] }, { what: 'joined', knightId: r.id, text: WORDS.joined(r.title) });
}

/** Send a knight on their way, which is how a house that has grown too fast gets its wages down. They must be at home. */
export function letGo(h: HouseState, id: string): Outcome {
  const why = excuse(h, id), k = knightIn(h, id);
  if (why || !k) return no(why ?? WORDS.no.stranger);
  if (h.knights.length <= HOUSE.fewest) return no(WORDS.no.last);
  return { ok: true, house: note({ ...h, knights: forget(h.knights.filter((o) => o !== k), id) }, { what: 'left', knightId: id, text: WORDS.left(k.title) }) };
}

/** A new contract, at this wage. What it cost to sign is paid with `change`. */
export function resign(h: HouseState, id: string, contract: Contract, wage: number, text: string): HouseState {
  const k = knightIn(h, id);
  return k ? note(swap(h, { ...k, contract, wage }), { what: wage > k.wage ? 'raise' : 'news', knightId: id, text }) : h;
}

/** Whether they will be at home and well as the next week starts. */
export const freeNext = (h: HouseState, id: string): boolean => { const next = turnOf(h) + 1; return (h.busy[id]?.freeFrom ?? 0) <= next && (h.hurt[id] ?? 0) <= next; };
/** Somebody whose contract is over goes, even if they were the last one here. Whoever calls this makes sure that somebody still is. */
export const walkOut = (h: HouseState, id: string, text: string): HouseState => (knightIn(h, id)
  ? note({ ...h, knights: forget(h.knights.filter((o) => o.id !== id), id) }, { what: 'left', knightId: id, text }) : h);

/**
 * Somebody whose last season is over goes home for good, as the week ends. They finish what they are doing first, and mend, and
 * the last one in the house stays on until there is somebody else to answer the door. The house comes back as it was if they do.
 */
export function retire(h: HouseState, id: string): HouseState {
  const k = knightIn(h, id);
  if (!k || !freeNext(h, id) || h.knights.length <= HOUSE.fewest) return h;
  return note({ ...h, knights: forget(h.knights.filter((o) => o !== k), id) }, { what: 'retired', knightId: id, text: WORDS.retired(k.title) });
}

// ── Competitions ───────────────────────────────────────────────────────────

/** Pay out a finished competition: crowns, renown, experience, hurts and records, all at once and only ever once. A knight who has left is skipped. */
export function applyResult(h: HouseState, r: CompetitionResult, title: string = WORDS.result): HouseState {
  if (h.applied.includes(r.id)) return h;
  let next: HouseState = change({ ...h, applied: [...h.applied, r.id] }, r, title, 'result');
  for (const [id, did] of Object.entries(r.record)) {
    const k = knightIn(next, id);
    if (!k || !did.ridden) continue;
    const add = <T extends HouseKnight['record']>(to: T): T => ({ ...to, ridden: to.ridden + did.ridden, won: to.won + did.won, unhorsings: to.unhorsings + did.unhorsings });
    next = note({ ...next, tally: add(next.tally) }, { what: 'result', knightId: id, text: WORDS.jousts(k.name, did.ridden, did.won) });
    next = remember(next, id, [], (o) => ({ ...o, record: add(o.record) }));
  }
  const wins = Object.values(r.record).reduce((n, did) => n + did.won, 0);
  for (const [id, did] of Object.entries(r.record)) {
    // Their share of the renown, by how many of the wins were theirs.
    const k = knightIn(next, id), more = k && wins ? Math.round(r.renown * (did.won / wins) * (renownHabit(k.traits) - 1)) : 0;
    if (k && more) next = change(next, { renown: more }, more > 0 ? WORDS.cheered(k.name) : WORDS.slippedOff(k.name));
  }
  const { competition } = r;
  if (competition) for (const { knightId, place } of r.finishes ?? []) next = remember(next, knightId, [`${place === 1 ? 'won' : 'lost'}:${competition}`]);
  for (const [id, xp] of Object.entries(r.xp)) {
    const did = r.record[id], lost = did !== undefined && did.won < did.ridden;
    next = giveXp(next, id, lost ? Math.round(xp * sulkingHabit(knightIn(next, id)?.traits)) : xp, title, r.id);
  }
  for (const { knightId, weeks } of r.hurts) next = hurt(next, knightId, weeks, title);
  next = bonded(next, afterCompetition(next.knights, r.record, turnOf(next), diceFor(next.seed, turnOf(next), `bonds:${r.id}`)));
  return countWays(next, r.ways ?? {});
}

/** Remember how they won. The first signature move that earns a knight is theirs for good, and the diary says so. */
function countWays(h: HouseState, won: Readonly<Record<string, Ways>>): HouseState {
  return Object.entries(won).reduce((next, [id, more]) => {
    const k = knightIn(next, id);
    if (!k) return next;
    const ways = addWays(k.ways ?? {}, more), move = k.move ? undefined : moveOf(moveEarned(ways) ?? undefined);
    if (!move) return swap(next, { ...k, ways });
    return note(swap(next, { ...k, ways, move: move.id }), { what: 'news', knightId: id, text: WORDS.move(move.because.split('{name}').join(k.name), move.name, move.promise) });
  }, h);
}
