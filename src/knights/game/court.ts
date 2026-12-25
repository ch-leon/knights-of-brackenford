// src/knights/game/court.ts — the morning court: up to three people who come to see you after the week's paper. This
// picks them, puts a price on every answer, and does what you chose. What they come about is in matters/.
import { COURT, COURT_WORDS, MATTER_NAMES, VILLAGERS, type MatterId, type VillagerId } from '../court';
import { FAMILIES, FAMILY_WORDS, isFamilyId, type FamilyId } from '../families';
import { change, knightIn, letGo, note, send, turnOf, type HouseKnight } from '../house';
import { WEIGHTS } from '../memory';
import { diceFor } from '../quests/dice';
import { MATTERS, type Answer, type Mark, type Matter, type Scene, type Upshot } from './matters';
import { ifTheyWent, rippleText } from './captain';
import { settlerIn } from './families';
import { letFollow, ours, putOnRecord } from './memory';
import { isOpen } from './opening';
import { givePromise, refusesPromise } from './promises';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

/** Somebody waiting to see you. What they say is worked out from the matter when you look, never saved. */
export interface Visit { matter: MatterId; who: string; about: readonly string[]; since: number; /** The last turn they wait. */ until: number }
export interface CourtState {
  waiting: readonly Visit[];
  /** The last turn each person came, by their id, and about each thing: "quarrel" for anybody and "quarrel/cael" for one of yours. */
  came: Readonly<Record<string, number>>;
}
export type Person = { knight: HouseKnight } | { villager: VillagerId } | { family: FamilyId };

const matterOf = (id: string): Matter | undefined => MATTERS.find((m) => m.id === id);
const isVillager = (id: string): id is VillagerId => Object.keys(VILLAGERS).includes(id);
/** Anybody who isn't one of your knights. */
const isOutsider = (id: string): boolean => isVillager(id) || isFamilyId(id);

// ── Who is there ───────────────────────────────────────────────────────────

/** Whether everybody in it is still in the house. */
const here = (game: Game, v: Pick<Visit, 'who' | 'about'>): boolean => (isOutsider(v.who) || !!knightIn(game.house, v.who)) && v.about.every((id) => knightIn(game.house, id));
/** And whether there is anything left to say about it. */
const holds = (game: Game, v: Visit): boolean => { const m = matterOf(v.matter); return m !== undefined && here(game, v) && (m.stands?.(game, v) ?? true); };
/** Everybody still waiting for an answer, first come first. */
export const waitingAtCourt = (game: Game): Visit[] => game.court.waiting.filter((v) => holds(game, v));
/** Whoever the paper sends you to this morning. In the week of a main event, only somebody whose last week it is. */
export const atCourt = (game: Game): Visit[] => waitingAtCourt(game).filter((v) => !COURT.mainEvents.includes(game.house.week) || v.until <= turnOf(game.house));
export const personAt = (game: Game, { who }: Pick<Visit, 'who'>): Person => (isVillager(who) ? { villager: who } : isFamilyId(who) ? { family: who } : { knight: knightIn(game.house, who)! });
const nameAt = (game: Game, v: Visit): string => (isVillager(v.who) ? VILLAGERS[v.who].name : isFamilyId(v.who) ? FAMILIES[v.who].head : knightIn(game.house, v.who)!.name);
export const sceneAt = (game: Game, v: Visit): Scene => matterOf(v.matter)!.scene(game, v);

/** The people for a new morning. Whoever was put off last week still has their place. */
function morning(game: Game): Game {
  const { house, court: { came } } = game, turn = turnOf(house), left = waitingAtCourt(game).filter((v) => v.until >= turn);
  if (!isOpen(game, 'court')) return game;
  const dice = diceFor(house.seed, turn, 'court'), main = COURT.mainEvents.includes(house.week), quiet = dice.next() < COURT.quiet;
  const since = (key: string): number => turn - (came[key] ?? -Infinity);
  // Each has their own dice, so adding a matter doesn't reshuffle who else comes.
  const all = MATTERS.flatMap((m) => m.callers(game).map((c) => ({ m, c, roll: diceFor(house.seed, turn, `court:${m.id}:${c.who}`).next() })))
    .filter(({ m, c }) => here(game, { who: c.who, about: c.about ?? [] }) && (c.ends || (since(c.who) >= COURT.away && since(m.id) >= (m.again ?? (m.silly ? COURT.sillyAgain : COURT.again)))));
  type One = (typeof all)[number];
  const ends = all.filter(({ c }) => c.ends), feel = all.filter(({ m, c, roll }) => !c.ends && !m.silly && roll < COURT.comes).sort((a, b) => (b.c.pull ?? 0) - (a.c.pull ?? 0) || a.roll - b.roll);
  const silly = dice.next() < COURT.silly ? all.filter(({ m, c }) => !c.ends && m.silly).sort((a, b) => (b.c.pull ?? 0) - (a.c.pull ?? 0) || a.roll - b.roll) : [];
  const picked: One[] = [];
  const letIn = (from: readonly One[], most: number): void => {
    let n = 0;
    for (const one of from) {
      // Nobody twice, and nothing twice, in the same morning.
      const { m, c } = one, taken = [...left.map((v) => [v.matter, v.who] as const), ...picked.map((p) => [p.m.id, p.c.who] as const)];
      if (n >= most || taken.length >= COURT.most) return;
      if (taken.some(([matter, who]) => who === c.who || (matter === m.id && !c.ends))) continue;
      picked.push(one); n++;
    }
  };
  letIn(ends, COURT.most);
  if (!main && !quiet) { letIn(feel, COURT.feelings); letIn(silly, 1); }
  const visit = ({ m, c }: One): Visit => ({ matter: m.id, who: c.who, about: c.about ?? [], since: turn, until: turn + (c.ends || m.silly ? 0 : COURT.waits) });
  const seen = Object.fromEntries(picked.flatMap(({ m, c }): [string, number][] => [[c.who, turn], [m.id, turn], ...(m.silly ? [] : [[`${m.id}/${c.who}`, turn] as [string, number]])]));
  return { ...game, court: { waiting: [...picked.map(visit), ...left].sort((a, b) => a.until - b.until), came: Object.fromEntries(Object.entries({ ...came, ...seen }).filter(([, t]) => turn - t < COURT.remembers)) } };
}

// ── Answering ──────────────────────────────────────────────────────────────

/** Everybody these would be remembered by, once each. */
export const rememberedBy = (game: Game, marks: readonly Mark[] = []): string => {
  const ids = [...new Set(marks.flatMap((m) => m.who))], names = ids.flatMap((id) => { const k = knightIn(game.house, id); return k ? [k.name] : isFamilyId(id) && settlerIn(game, id) ? [FAMILIES[id].name] : []; });
  if (ids.length > 2 && ids.length === game.house.knights.length && names.length === ids.length && !ids.some(isFamilyId)) return COURT_WORDS.everyone;
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
};

/** What an answer costs and brings, and who will remember it, as the button says it. How they will take it is for the player to guess. */
export function priceOf(game: Game, a: Answer): { does: readonly string[]; remembers: string | null } {
  const by = (n: number | undefined, what: string): string[] => (n ? [`${n > 0 ? '+' : '\u2212'}${Math.abs(n)} ${what}`] : []);
  const away = a.away?.who.map((id) => knightIn(game.house, id)?.name ?? '').join(' and '), who = rememberedBy(game, a.marks);
  return { does: [...by(a.crowns, 'crowns'), ...by(a.renown, 'renown'), ...(away ? [COURT_WORDS.away(away)] : []), ...(a.leaves ? goesText(game, a.leaves.who) : []), ...(a.promise ? [COURT_WORDS.word] : []), ...(a.more ? [a.more] : [])], remembers: who ? COURT_WORDS.remembers(FAMILY_WORDS.up(who)) : null };
}

/** Who leaves, and what that does to everybody who looks up to them. */
function goesText(game: Game, id: string): string[] {
  const felt = rippleText(ifTheyWent(game, id) ?? []);
  return [`${knightIn(game.house, id)?.name ?? ''} leaves`, ...(felt ? [felt.replace(/\.$/, '')] : [])];
}

/** Why this answer can't be given, or null. */
export function cantSay(game: Game, a: Answer, who: string): string | null {
  if (a.promise) { const why = refusesPromise(game, who, a.promise); if (why) return why; }
  const { house } = game, sent = a.away && send(house, a.away.who, { kind: 'court', id: 'court', title: a.away.title });
  if (-(a.crowns ?? 0) > house.crowns) return COURT_WORDS.costs(-a.crowns!, house.crowns);
  if (-(a.renown ?? 0) > house.renown) return COURT_WORDS.dull(-a.renown!);
  const gone = a.leaves && letGo(house, a.leaves.who);
  return sent && !sent.ok ? sent.message : gone && !gone.ok ? gone.message : null;
}

/** Do it: the payment, the week away, the memories, and anything else. */
function cameOf(game: Game, v: Visit, u: Upshot): Game {
  const { crowns, renown, away, leaves, marks = [], promise } = u, sent = away && send(game.house, away.who, { kind: 'court', id: `court-${v.matter}`, title: away.title });
  let next: Game = { ...game, house: sent?.ok ? sent.house : game.house };
  if (crowns || renown) next = { ...next, house: change(next.house, { ...(crowns ? { crowns } : {}), ...(renown ? { renown } : {}) }, `At court: ${MATTER_NAMES[v.matter]}`) };
  if (leaves) next = letFollow(next, leaves.who, leaves.after);
  const given = promise && givePromise(next, v.who, promise);
  if (given?.ok) next = given.game;
  next = u.also?.(next) ?? next;
  return putOnRecord(next, marks.filter((m) => m.who.length).map((m) => ({ what: m.did, by: ours(next), to: ours(next, ...m.who), ...(m.instead ? { other: ours(next, ...m.instead) } : {}), about: v.matter, weight: m.weight ?? WEIGHTS[m.did] })));
}
const same = (a: Visit, b: Visit): boolean => a.matter === b.matter && a.who === b.who && a.since === b.since;
const goes = (game: Game, v: Visit): Game => ({ ...game, court: { ...game.court, waiting: game.court.waiting.filter((o) => !same(o, v)) } });

/** Give somebody at court their answer. Save the game before you show `then`. */
export function answerAtCourt(game: Game, v: Visit, choice: number): { ok: true; game: Game; then: string } | { ok: false; message: string } {
  const here = waitingAtCourt(game).find((o) => same(o, v)), a = here && sceneAt(game, here).answers[choice];
  if (!here || !a) return { ok: false, message: COURT_WORDS.gone };
  const message = cantSay(game, a, v.who);
  return message ? { ok: false, message } : { ok: true, game: goes(cameOf(game, here, a), here), then: a.then };
}

/** Whoever has waited as long as they will goes home, and it says in the books what came of it. */
function goHome(game: Game): Game {
  const turn = turnOf(game.house), there = waitingAtCourt(game).filter((v) => v.until <= turn);
  const done = there.reduce((g, v) => { const { never } = sceneAt(g, v), next = cameOf(g, v, never); return goes({ ...next, house: note(next.house, { what: 'news', ...(isOutsider(v.who) ? {} : { knightId: v.who }), text: never.then }) }, v); }, game);
  // Anybody left whose week is over has moved out, or came about something this version has never heard of.
  return done.court.waiting.some((v) => v.until <= turn) ? { ...done, court: { ...done.court, waiting: done.court.waiting.filter((v) => v.until > turn) } } : done;
}

const isVisit = (v: unknown): boolean => isRecord(v) && typeof v.matter === 'string' && typeof v.who === 'string' && Array.isArray(v.about) && v.about.every((id) => typeof id === 'string') && Number.isInteger(v.since) && Number.isInteger(v.until);

export const court: System<Game, 'court'> = {
  id: 'court',
  fresh: () => ({ waiting: [], came: {} }),
  check: (v) => (isRecord(v) ? firstProblem([Array.isArray(v.waiting) && v.waiting.every(isVisit), 'somebody at court makes no sense'], [isRecord(v.came) && Object.values(v.came).every((t) => Number.isInteger(t)), 'nobody knows who has been to court']) : 'not an object'),
  steps: [{ id: 'court', when: 'village', run: goHome }],
  morning,
  // It opens by itself after the paper. The notice is the way back to anybody you put off.
  screens: [{
    id: 'court', label: 'Morning court', place: 'inside', hello: 'court',
    notice: (game) => { const [first, ...more] = waitingAtCourt(game); return first ? COURT_WORDS.notice(nameAt(game, first), more.length) : null; },
    load: () => import('../ui/screens/court'),
  }],
};
