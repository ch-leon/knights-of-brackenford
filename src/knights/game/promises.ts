// src/knights/game/promises.ts — promises in the house game: giving your word, what would break it, and what comes of it. The six
// promises are in src/knights/promises/. One is kept on the knight (`promise`) until it is kept or broken, and its share of the week
// belongs to hiring.ts, so there is nothing here for systems.ts to list. Oaths that strangers ask for are in oaths.ts.
import { captainOf } from '../captain';
import { atHome, knightIn, note, overallOf, SEASON, turnOf, whereabouts, type HouseKnight, type WeekStep } from '../house';
import { WEIGHTS, type Fact } from '../memory';
import type { Recruit } from '../people';
import { aboutPromise, fillPromise, KINDS, PROMISE_IDS, PROMISE_TEXT, PROMISE_WORDS, promiseIn, PROMISES, type GivenWord, type PromiseId } from '../promises';
import type { Offer } from '../tourney';
import { retiring } from './ageing';
import { ours, putOnRecord } from './memory';
import type { Plan } from './oaths';
import type { Game } from './systems';

type Done = { ok: true; game: Game } | { ok: false; message: string };
type Told = Omit<Fact, 'turn'>;

const holding = (game: Game, id: string, promise: GivenWord | null): Game => ({ ...game, house: { ...game.house, knights: game.house.knights.map((k) => {
  if (k.id !== id) return k;
  const { promise: _, ...rest } = k;
  return promise ? { ...rest, promise } : rest;
}) } });

// ── Giving your word ───────────────────────────────────────────────────────

const seasonEnd = (turn: number): number => Math.ceil(turn / SEASON.weeks) * SEASON.weeks;
/** The last turn a promise made today would be about. */
function runsTo(game: Game, id: PromiseId, k: { id: string; contract?: { until: number } }): number {
  const turn = turnOf(game.house), end = seasonEnd(turn), { runs } = KINDS[id];
  if (runs === 'contract' && k.contract && k.contract.until > turn) return k.contract.until;
  return runs === 'season' && end - turn >= PROMISES.notice ? end : end + SEASON.weeks;
}

/** Whether they saw you break a promise, or it was theirs, in the last season. */
export const doubts = (game: Game, id: string): boolean => game.memory.facts.some((f) => (f.what === 'saw' || (f.what === 'broke' && promiseIn(f.about) !== undefined))
  && f.to.people.includes(id) && f.to.house === game.house.colours && turnOf(game.house) - f.turn < PROMISES.doubt);

/** Why you can't promise this knight that, or null. An oath is their one promise for as long as it lasts. */
export function refusesPromise(game: Game, knightId: string, id: PromiseId): string | null {
  const k = knightIn(game.house, knightId);
  if (!k) return PROMISE_WORDS.gone;
  if (!KINDS[id].ready) return PROMISE_WORDS.notYet;
  if (id === 'captain' && captainOf(game.house.knights)?.id === k.id) return PROMISE_WORDS.leads(k.name);
  if (k.promise || k.oath) return PROMISE_WORDS.already(k.name);
  if (game.house.knights.filter((o) => o.promise).length >= PROMISES.most) return PROMISE_WORDS.full(PROMISES.most);
  return retiring(game, k.id) && runsTo(game, id, k) > game.ageing.notices[k.id]! ? PROMISE_WORDS.retiring(k.name) : null;
}
/** Everything this knight would take your word on today. */
export const promisesFor = (game: Game, knightId: string): PromiseId[] => PROMISE_IDS.filter((id) => refusesPromise(game, knightId, id) === null);

/** The share of the wage they ask for that this promise can stand in for, when a contract is being talked over. */
export function promiseWorth(game: Game, knightId: string, id: PromiseId): number {
  const wants = knightIn(game.house, knightId)?.loyalty.wants;
  return (KINDS[id].for === wants ? PROMISES.worthMost : PROMISES.worth) * (doubts(game, knightId) ? PROMISES.doubted : 1);
}

/** Give them your word. They think more of you at once, unless they have seen what it is worth. */
export function givePromise(game: Game, knightId: string, id: PromiseId): Done {
  const message = refusesPromise(game, knightId, id);
  if (message) return { ok: false, message };
  const k = knightIn(game.house, knightId)!, next = holding(game, knightId, { id, since: turnOf(game.house), until: runsTo(game, id, k) });
  return { ok: true, game: doubts(game, knightId) ? next : putOnRecord(next, [{ what: 'promised', by: ours(game), to: ours(game, knightId), about: aboutPromise(id), weight: WEIGHTS.promised }]) };
}

/** "this season", or whichever season it is about. */
function whenOf(game: Game, until: number): string {
  const season = Math.ceil(until / SEASON.weeks);
  return PROMISE_WORDS.when(season - game.house.season, season);
}
/** What it would say if you made it today: your words, and what would keep it. */
export function promiseTerms(game: Game, k: HouseKnight, id: PromiseId, until = runsTo(game, id, k)): { says: string; rule: string; asks: string } {
  const { says, rule, asks } = PROMISE_TEXT[id], when = whenOf(game, until);
  return { says, rule: fillPromise(rule, k.name, when), asks: fillPromise(asks, k.name, when) };
}

// ── Living with it ─────────────────────────────────────────────────────────

/** How it comes out if this week ends now, or null while there is time left. */
function outcome(game: Game, k: HouseKnight): 'kept' | 'broke' | 'couldnt' | null {
  const { promise: p } = k, { house, competitions: c } = game;
  if (!p || turnOf(house) < p.until) return null;
  // Hiring somebody better, or sending them away, breaks these there and then. If they are still open, you kept them.
  if (p.id === 'place' || p.id === 'stay') return 'kept';
  if (p.id !== 'grand') return 'broke';
  if ([...c.ridden, ...(c.running ? [c.running] : [])].some((o) => o.offer.competition === 'grand' && o.mine.includes(k.id))) return 'kept';
  return whereabouts(house, k.id).at === 'hurt' ? 'couldnt' : 'broke';
}

/** Everybody whose promise is broken if you finish the week as things stand. Say so before you turn it: nothing else in the week breaks one. */
export const aboutToBreak = (game: Game): HouseKnight[] => game.house.knights.filter((k) => outcome(game, k) === 'broke');

export interface WordStanding { id: PromiseId; says: string; rule: string; /** Weeks left, this one included. */ weeks: number; /** It is broken when this week ends, unless you do something. */ atRisk: boolean; /** The raise can be given now, and comes to this much a week. */ raise: number | null }
/** For a knight's card, or null if you have promised them nothing. */
export function wordOn(game: Game, k: HouseKnight): WordStanding | null {
  const { promise: p } = k;
  if (!p) return null;
  const { says, rule } = promiseTerms(game, k, p.id, p.until), weeks = p.until - turnOf(game.house) + 1;
  return { id: p.id, says, rule, weeks, atRisk: outcome(game, k) === 'broke', raise: p.id === 'raise' && weeks <= PROMISES.raiseWeeks ? raiseOf(k) : null };
}

/** What would keep the promise that this plan breaks, for a warning, or null. */
export function planBreaks(game: Game, id: string, plan: Plan): string | null {
  const k = knightIn(game.house, id), p = k?.promise, turn = turnOf(game.house);
  if (!p || p.id !== 'grand') return null;
  const misses = 'quest' in plan ? turn <= p.until && turn + plan.weeks - 1 >= p.until : turn === p.until && plan.competition !== 'grand';
  return misses ? promiseTerms(game, k, p.id, p.until).rule : null;
}
/** Everybody promised a place in the Grand Tourney who could ride and isn't among these. */
export const leavesOut = (game: Game, offer: Offer, ids: readonly string[]): HouseKnight[] => (offer.competition !== 'grand' || offer.hosted ? []
  : game.house.knights.filter((k) => k.promise?.id === 'grand' && k.promise.until === turnOf(game.house) && !ids.includes(k.id) && whereabouts(game.house, k.id).at !== 'hurt'));
/** Whether you told this knight you wouldn't sell them. */
export const brokenBySale = (game: Game, id: string | undefined): boolean => id !== undefined && knightIn(game.house, id)?.promise?.id === 'stay';
/** Everybody you told that nobody would take their place, if this stranger would. */
export const takesPlaceOf = (game: Game, r: Pick<Recruit, 'order' | 'overall'>): HouseKnight[] => game.house.knights.filter((k) => k.promise?.id === 'place' && k.order === r.order && r.overall > overallOf(k));

// ── Keeping it, and not ────────────────────────────────────────────────────

/** Breaking it, as the long memory has it: theirs, and everybody's who was at home to see. */
export function brokenWord(game: Game, { id, promise }: HouseKnight): Told[] {
  if (!promise) return [];
  const about = aboutPromise(promise.id), saw = atHome(game.house).filter((o) => o.id !== id).map((o) => o.id), by = ours(game), to = ours(game, id);
  return [{ what: 'broke', by, to, about, weight: WEIGHTS.broke }, ...(saw.length ? [{ what: 'saw', by, to: ours(game, ...saw), other: to, about, weight: WEIGHTS.saw } as const] : [])];
}
/** In the news, for whoever is still here to be upset about it. */
export const brokenNews = ({ name, promise }: HouseKnight): string => fillPromise(PROMISE_TEXT[promise!.id].broke, name);

function comesTo(game: Game, k: HouseKnight, what: 'kept' | 'broke' | 'couldnt'): Game {
  const { id, name, promise } = k, { kept, about } = PROMISE_TEXT[promise!.id], facts = what === 'broke' ? brokenWord(game, k) : [{ what, by: ours(game), to: ours(game, id), about: aboutPromise(promise!.id), weight: WEIGHTS[what] }];
  const text = what === 'broke' ? brokenNews(k) : fillPromise(what === 'kept' ? kept : PROMISE_WORDS.couldnt.split('{about}').join(about), name), next = holding(game, id, null);
  return putOnRecord({ ...next, house: note(next.house, { what: 'news', knightId: id, text }) }, facts);
}

/** You have done what you promised this knight. Nothing happens if you promised them something else, so whatever does it can always call this. */
export function keepWord(game: Game, knightId: string, id: PromiseId): Game {
  const k = knightIn(game.house, knightId);
  return k?.promise?.id === id ? comesTo(game, k, 'kept') : game;
}

const raiseOf = (k: Pick<HouseKnight, 'wage'>): number => Math.max(1, Math.round(k.wage * PROMISES.raise));
/** Give the raise you promised. Their wage goes up for good. */
export function giveRaise(game: Game, knightId: string): Done {
  const k = knightIn(game.house, knightId), more = k && wordOn(game, k);
  if (!k || more?.id !== 'raise') return { ok: false, message: PROMISE_WORDS.noRaise };
  if (more.raise === null) return { ok: false, message: PROMISE_WORDS.tooSoon };
  const house = { ...game.house, knights: game.house.knights.map((o) => (o === k ? { ...k, wage: k.wage + more.raise! } : o)) };
  return { ok: true, game: keepWord({ ...game, house }, knightId, 'raise') };
}

/** Somebody has been hired: whoever they are better than finds out what your word was worth. `before` is the house without them. */
export const tookPlace = (before: Game, after: Game, r: Pick<Recruit, 'order' | 'overall'>): Game => takesPlaceOf(before, r).reduce((g, k) => {
  const news = holding(g, k.id, null);
  return putOnRecord({ ...news, house: note(news.house, { what: 'news', knightId: k.id, text: brokenNews(k) }) }, brokenWord(before, k));
}, after);

/** First thing as the week ends, before anybody mends, so that it comes out just as `aboutToBreak` said it would. */
export const promisesStep: WeekStep<Game> = {
  id: 'promises', when: 'village', run: (start) => start.house.knights.reduce((game, { id }) => {
    const k = knightIn(game.house, id)!, what = outcome(start, k);
    return what ? comesTo(game, k, what) : game;
  }, start),
};
