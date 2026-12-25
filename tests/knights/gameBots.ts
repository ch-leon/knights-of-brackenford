// The whole house game played by itself for many seasons, everything joined, by houses that play in
// different ways. Used to see whether the money, the renown and the winning still make sense once every
// system adds up. For the tables, run (about a second for each house, and GAME_PLANS=family,plain picks some):
//   GAME_SURVEY=32 GAME_SEASONS=10 npx vite-node tests/knights/gameBots.ts
// The figures Release 1 is judged on have a command of their own, in releaseBots.ts.
import { clearGearComparisons } from '../../src/knights/armoury';
import type { DuesId } from '../../src/knights/estate';
import { VILLAGE_H, VILLAGE_W } from '../../src/art/knights/village/layout';
import type { BuildingId } from '../../src/art/knights/village/catalogue';
import * as G from '../../src/knights/game';
import { takeOn } from '../../src/knights/game/hiring';
import type { Game } from '../../src/knights/game';
import { lengthsFor, type Length } from '../../src/knights/contracts';
import { captainOf } from '../../src/knights/captain';
import { isRestless } from '../../src/knights/loyalty';
import { answerName, atHome, buildAt, knightIn, nameOffers, overallOf, turnOf, villageOf, wageBill, whereabouts, type HouseKnight, type HouseState } from '../../src/knights/house';
import { promiseIn, type PromiseId } from '../../src/knights/promises';
import { plotsOf } from '../../src/knights/land';
import { bestFirst, chanceFor, questDef, type RewardItem } from '../../src/knights/quests';
import { currentJoust, numbersOf, rating, suitability, type Competition, type Legs, type Offer } from '../../src/knights/tourney';
import { counterTo, tellOf, type Call } from '../../src/match/joust';
import { suggestSpot, TRADES } from '../../src/knights/village';
import { reachOf, type Recruit } from '../../src/knights/people';
import type { LodgerId } from '../../src/knights/lodgers';
import type { RoomId } from '../../src/knights/keep';
import { SPREAD_IDS, SPREADS } from '../../src/knights/feast';
import { costOf, PURSES, type Plan as Show, type PurseId } from '../../src/knights/hosting';
import { makeRng } from '../../src/utils/rng';
import { dressed, kindsWorn, shop } from './armouryBots';
import { isFamilyId } from '../../src/knights/families';
import { careful } from './feastBots';
import { WORTH_IT } from './liegeBots';

/** Who a house looks for at the gate, and which of them it takes first. */
interface Hiring { wants(r: Recruit): boolean; worth(r: Pick<Recruit, 'overall' | 'potential' | 'age'>): number; /** Send the worst away for somebody clearly better, once the house is full. */ swaps: boolean; /** Send the worst away while there are more than they want. Quests bring home knights nobody asked for. */ trims: boolean }
const HIRING = {
  /** Anybody, by how good they are and how good they could be, less a little for every year they have already faded. */
  anyone: { wants: () => true, worth: (r) => (r.overall + r.potential) / 2 - Math.max(0, r.age - 38), swaps: true, trims: false },
  /** The same, without a thought for their age. */
  whoever: { wants: () => true, worth: (r) => (r.overall + r.potential) / 2, swaps: true, trims: false },
  /** Beginners, for how good they could be. They stay for good. */
  young: { wants: (r) => r.tier === 'prospect', worth: (r) => r.potential, swaps: false, trims: false },
  /** Only the best there are, for how good they are today. */
  stars: { wants: (r) => r.tier === 'star', worth: (r) => r.overall, swaps: true, trims: true },
  /** Grown knights with some years left in them. They stay for good. */
  veterans: { wants: (r) => r.age >= 28 && r.age <= 40, worth: (r) => r.overall, swaps: false, trims: true },
} as const satisfies Readonly<Record<string, Hiring>>;
type Taste = keyof typeof HIRING;

export interface Plan {
  /** Weeks of wages always kept back before anything is bought. */
  keep: number;
  /** The most knights they want. */
  most: number;
  /** Who they take on. */
  hires: Taste;
  /** Stay off the hiring board, even after a departure. Contracts and quest arrivals still work. */
  noBoard?: boolean;
  /** Enter a competition if the best knight for it is no further than this below the company. */
  dare: number;
  quests: boolean;
  builds: boolean;
  /** Rooms for the keep, in the order they are bought. */
  rooms: readonly RoomId[];
  /** Which lodgers are let in: all, none, or these. */
  lodgers: 'all' | 'none' | readonly LodgerId[];
  /** What the liege is told. */
  liege: 'obey' | 'ignore' | 'choosy';
  /** A tourney of their own each season: the best they can afford, or a cheap one that pays for itself. */
  hosts: 'best' | 'cheap' | 'never';
  /** A feast each season: the best food they can afford, and guests seated with care. */
  feasts: boolean;
  /** What people at the morning court are told: whatever is worth most, or nothing at all. */
  court: 'answers' | 'ignores';
  /** Sign knights again when their contracts run out, if they are worth it. Otherwise nobody ever asks them. */
  signs: boolean;
  /** Promises: made when they can be kept, and then kept; made to anybody who asks and forgotten; or never made. */
  word: 'keeps' | 'forgets' | 'never';
  /** Make the calls by answering the rival's tell. Otherwise the knights ride for themselves. */
  calls: boolean;
  /** Buy horses and gear, have them mended and made better, and dress riders for whoever is coming. Otherwise they never open the Armoury. `bold` rides a Tired horse sooner than borrow one. */
  armoury: 'shops' | 'bold' | 'never';
  /** Look after their knights: choose a captain, rest anybody Spent, from quests too, and let a name stick when it is what somebody wants most. */
  kind: boolean;
  /** What families pay, asked for as soon as it can be. `minded` takes heavy dues until a family is Grumbling, then goes back to fair. */
  dues: DuesId | 'minded';
  /** Buys the grain a winter is short of before the price goes up, holds a harvest supper when there is plenty, and talks round a family who mean to leave. */
  feeds: boolean;
  /** The families: `welcomes` them and hears them out; `neglects` them, which takes in and houses everybody and then never answers another thing they ask; or `ignores` them, which never answers one, so only Hobb lives there. */
  land: 'welcomes' | 'neglects' | 'ignores';
}
const SENSIBLE: Plan = { keep: 4, most: 12, hires: 'anyone', dare: 8, quests: true, builds: true, rooms: ['maps', 'guests', 'hall', 'library'], lodgers: 'all', liege: 'choosy', hosts: 'best', feasts: true, court: 'answers', signs: true, word: 'keeps', calls: true, armoury: 'shops', kind: true, dues: 'fair', feeds: true, land: 'welcomes' };
export const PLANS = {
  sensible: SENSIBLE,
  /** The same, but the knights choose their own calls. */
  handsOff: { ...SENSIBLE, calls: false },
  /** The same, but promises anybody anything and never thinks of it again. */
  liar: { ...SENSIBLE, word: 'forgets' },
  /** The same, but never promises anything. */
  silent: { ...SENSIBLE, word: 'never' },
  /** The same, but never opens the Armoury: the old set and the first two horses, for ever. */
  unarmed: { ...SENSIBLE, armoury: 'never' },
  /** The same, but sends horses out Tired. */
  bold: { ...SENSIBLE, armoury: 'bold' },
  /** The same, on light dues, on heavy ones, and on heavy ones for as long as nobody minds. */
  light: { ...SENSIBLE, dues: 'light' }, heavy: { ...SENSIBLE, dues: 'heavy' }, minded: { ...SENSIBLE, dues: 'minded' },
  /** The same, with every family taken in and then forgotten, and with none. */
  neglects: { ...SENSIBLE, land: 'neglects', feeds: false }, ignores: { ...SENSIBLE, land: 'ignores', feeds: false },
  /** Historical comparison. Can replace departures below four. */
  family: { ...SENSIBLE, most: 4 },
  strictFamily: { ...SENSIBLE, most: 4, noBoard: true },
  /** Half a house: six good ones. */
  six: { ...SENSIBLE, most: 6 },
  /** Only rides. */
  rider: { ...SENSIBLE, quests: false },
  /** Hardly rides: quests and the village. */
  quester: { ...SENSIBLE, dare: -4 },
  /** Keeps nothing back. */
  spender: { ...SENSIBLE, keep: 0.5, dare: 16 },
  /** Holds a small tourney every season, for the money. */
  penny: { ...SENSIBLE, hosts: 'cheap' },
  /** Never has anybody round. */
  private: { ...SENSIBLE, hosts: 'never', feasts: false },
  /** The three ways to run a house that Release 1 has to keep about level. Raises its own: beginners, kept for good. */
  raise: { ...SENSIBLE, hires: 'young', rooms: ['library', 'pages', 'maps', 'guests', 'hall'] },
  /** Buys stars, and sends the weakest away to make room. */
  stars: { ...SENSIBLE, most: 8, hires: 'stars' },
  /** Keeps six veterans. */
  veterans: { ...SENSIBLE, most: 6, hires: 'veterans' },
  /** Plays the first screens and never opens the others. */
  plain: { ...SENSIBLE, hires: 'whoever', quests: false, rooms: [], lodgers: 'none', liege: 'ignore', hosts: 'never', feasts: false, court: 'ignores', signs: false, word: 'never', armoury: 'never', kind: false, dues: 'fair', feeds: false, land: 'ignores' },
} as const satisfies Readonly<Record<string, Plan>>;

/** Promised a place in the Grand Tourney this week, by a house that means it. */
const promisedGrand = (game: Game, plan: Plan, id: string): boolean => plan.word === 'keeps' && knightIn(game.house, id)?.promise?.id === 'grand' && knightIn(game.house, id)!.promise!.until === turnOf(game.house);
type Done = { ok: true; game: Game } | { ok: false };
/** Do it if it can be done. */
const did = (game: Game, done: Done): Game => (done.ok ? done.game : game);

/** The last week of cheap grain. */
const CHEAP = 8;
const NEXT: readonly BuildingId[] = ['sparringRing', 'market', 'mill', 'armoury', 'smithy', 'tiltyard', 'stables', 'archeryButts', 'fletcher', 'tavern', 'messHall', 'chapel', 'infirmary', 'statue', 'banner', 'garden'];
const spare = (h: HouseState, keep: number, more = 0): number => h.crowns - keep * (wageBill(h) + more);
const potential = (k: Pick<HouseKnight, 'stats' | 'ceilings' | 'order' | 'age'>): number => overallOf({ ...k, stats: reachOf(k) });

/** Somebody looking on, for a survey of its own. */
export interface Watch { entered?(before: Game, after: Game): Game; /** Each Monday, first thing. What it gives back is the game that is played. */ week(g: Game): Game; /** Once each competition is over. */ after(c: Competition): void }
/** What each rider last wore to a joust, and how often that changed. */
interface Sets { last: Record<string, string>; changed: number; of: number }

export interface Rode { /** Which one it was. Everybody you send to the same one shares it. */ event: string; /** Whether it was a joust. */ joust: boolean; competition: string; season: number; place: number; crowns: number; renown: number; fee: number; by: string; order: string; traits: readonly string[]; rating: number; level: number; won: number; ridden: number; /** On what sort of legs they set out. */ legs: Legs }
/** Somebody who has left. `lost` is a house that didn't choose it. `retired` is somebody who was too old, which counts as neither. */
export interface Gone { id: string; season: number; lost: boolean; retired?: true }
/** A joust one of yours rode against somebody who used to be. */
export interface Met { id: string; season: number }
/** The other rider in each joust between one of yours and somebody who has left. */
export const formerIn = ({ mine, bouts }: Pick<Competition, 'mine' | 'bouts'>, gone: readonly Gone[]): string[] => bouts.flatMap(({ left, right }) => [[left, right], [right, left]] as const)
  .filter(([yours, theirs]) => mine.includes(yours) && !mine.includes(theirs) && gone.some((g) => g.id === theirs)).map(([, theirs]) => theirs);

/** Eligible at the time the bot considers this offer. Skips exclude ineligible offers. */
interface Activity {
  offered: number; eligible: number; skipped: number; started: number; wins: number;
  riders: number; firsts: number; netPrizes: number;
}
export type SeasonActivity = Record<string, Activity>;

function ride(game: Game, plan: Plan, rode: Rode[], gone: readonly Gone[], met: Met[], sets: Sets, activity: SeasonActivity, watch?: Watch): Game {
  const saved = (o: Offer, id: string): boolean => o.competition !== 'grand' && promisedGrand(game, plan, id);
  // Dearest first, counting a point of renown as six crowns, as the quest and contest bots do.
  const top = (o: Offer): number => { const p = numbersOf(o).prizes[0]!; return p.crowns + 6 * p.renown; };
  for (const offer of [...G.onThisWeek(game)].sort((a, b) => top(b) - top(a))) {
    const key = offer.hosted ? `hosted-${offer.competition}` : offer.competition;
    const row = activity[key] ??= { offered: 0, eligible: 0, skipped: 0, started: 0, wins: 0, riders: 0, firsts: 0, netPrizes: 0 };
    row.offered++;
    if (!G.canEnter(game, offer)) continue;
    row.eligible++;
    row.skipped++;
    const n = numbersOf(offer), [fewest, most] = G.seatsFor(game, offer);
    const able = atHome(game.house).filter((k) => G.whyNot(game, offer, k.id) === null && !saved(offer, k.id) && (promisedGrand(game, plan, k.id) || (G.ratedFor(game, offer, k) >= n.level - plan.dare && !(plan.kind && G.legsIn(game, k.id) === 'spent'))))
      .sort((a, b) => Number(promisedGrand(game, plan, b.id)) - Number(promisedGrand(game, plan, a.id)) || G.ratedFor(game, offer, b) - G.ratedFor(game, offer, a)).slice(0, most);
    let ids = able.map((k) => k.id);
    while (ids.length > fewest && G.whyNotEnter(game, offer, ids)) ids = ids.slice(0, -1);
    if (ids.length < fewest) continue;
    const before = game.house, setOut = Object.fromEntries(ids.map((id) => [id, G.legsIn(game, id)])), joust = G.wantsGear(offer), asked = joust && plan.armoury !== 'never' && G.armouryOpen(game) ? dressed(game, ids, G.othersAt(game, offer, ids).map((r) => r.id), plan.armoury === 'bold') : {}, wears = joust ? kindsWorn(game, ids, asked) : {}, went = G.enterCompetition(game, offer.id, ids, asked);
    if (!went.ok) continue;
    for (const [id, now] of Object.entries(wears)) { const was = sets.last[id]; sets.last[id] = now; if (was !== undefined) { sets.of++; if (was !== now) sets.changed++; } }
    const fee = before.crowns - went.game.house.crowns;
    game = watch?.entered?.(game, went.game) ?? went.game;
    for (let i = 0; !G.isOver(game.competitions.running!); i++) {
      if (i > 400) throw new Error(`${offer.competition} never ends`);
      const next = G.nextJoust(game.competitions.running!), joust = next?.yours && plan.calls ? currentJoust(game.competitions.running!) : null;
      if (joust) {
        const tell = tellOf(joust, 'right');
        // Good players answer the tell three times in four. Nobody is perfect.
        game = G.rideCall(game, tell && (offer.seed + i) % 4 ? counterTo(tell.suggests) : (['high', 'brace', 'spur'] as Call[])[(offer.seed + i) % 3]!).game;
      } else game = G.leaveThemToIt(game);
    }
    met.push(...formerIn(game.competitions.running!, gone).map((id) => ({ id, season: before.season })));
    watch?.after(game.competitions.running!);
    const { game: over, result } = G.finish(game);
    game = over;
    row.skipped--;
    row.started++;
    row.riders += ids.length;
    const firsts = result.finishes.filter((f) => f.place === 1).length;
    row.firsts += firsts;
    row.wins += Number(firsts > 0);
    row.netPrizes += result.crowns - fee;
    for (const f of result.finishes) {
      const k = able.find((o) => o.id === f.knightId)!, r = result.record[k.id];
      rode.push({ event: `${turnOf(before)}-${offer.id}`, joust, competition: offer.competition, season: before.season, place: f.place, crowns: result.crowns / result.finishes.length, renown: result.renown / result.finishes.length, fee: fee / ids.length, by: k.id, order: k.order, traits: k.traits, rating: suitability(n, k), level: n.level, won: r?.won ?? 0, ridden: r?.ridden ?? 0, legs: setOut[k.id]! });
    }
  }
  return game;
}

function quest(game: Game, plan: Plan): Game {
  if (!G.boardIsUp(game)) return game;
  for (const { id, questId } of game.quests.offers) {
    const [fewest] = questDef(questId).party, free = bestFirst(questId, atHome(game.house).filter((k) => (!plan.kind || G.legsIn(game, k.id) !== 'spent') && (plan.word !== 'keeps' || G.wouldBreak(game, k.id, { quest: questId, weeks: questDef(questId).weeks }) === null))), party = free.slice(0, fewest);
    if (free.length < fewest + 1 || chanceFor(questId, party) < 0.6) continue;
    game = did(game, G.sendParty(game, id, party.map((k) => k.id)));
  }
  return game;
}

/** What the last season brought in is what a wage bill has to be paid from. */
const incomeOf = (house: HouseState): number => (house.seasons[house.seasons.length - 1]?.earned ?? house.tally.earned * (12 / house.week)) / 12;

/** Talk to everybody whose contract is ending, best first. `unwanted` is anybody they would rather let go. */
function sign(game: Game, plan: Plan, unwanted: Set<string>, counts: Pick<Career, 'renewals'>): Game {
  if (!plan.signs) return game;
  const all = game.house.knights.map((k) => overallOf(k)), { swaps }: Hiring = HIRING[plan.hires], full = game.house.knights.length >= plan.most;
  return G.contractsEnding(game).reduce((g, { id }, i) => {
    const k = knightIn(g.house, id)!;
    // Nobody they could easily better, once there is somebody at every table.
    if (swaps && plan.most > 4 && full && potential(k) < mean(all) - 6) { unwanted.add(id); return g; }
    unwanted.delete(id);
    const longest = (k.age ?? 0) < 28 ? 3 : (k.age ?? 0) < 35 ? 2 : 1, seasons = ([...lengthsFor(k.age)].reverse().find((n) => n <= longest) ?? 1) as Length;
    const word = G.promisesFor(g, id).filter((p) => swears(g, plan, id, p)).sort((a, b) => G.promiseWorth(g, id, b) - G.promiseWorth(g, id, a))[0];
    for (const n of [seasons, 1] as const) {
      const t = G.termsFor(g, k, n, i > 1, word);
      if (!t || wageBill(g.house) - k.wage + t.wage > Math.max(incomeOf(g.house) * 0.9, wageBill(g.house)) || spare(g.house, 3) < t.fee) continue;
      const done = G.signAgain(g, id, n, i > 1, word);
      if (done.ok) { counts.renewals++; return done.game; }
    }
    return g;
  }, game);
}

export function grow(game: Game, plan: Plan): Game {
  const { house } = game;
  if (plan.noBoard || !G.isOpen(game, 'hiring')) return game;
  const income = incomeOf(house);
  const { wants, worth, swaps, trims }: Hiring = HIRING[plan.hires], as = (k: Pick<HouseKnight, 'stats' | 'ceilings' | 'order' | 'age'>): number => worth({ overall: overallOf(k), potential: potential(k), age: k.age ?? 0 });
  const suits = game.hiring.candidates.map((c) => c.recruit).filter((r) => wants(r) && (plan.word !== 'keeps' || !G.takesPlaceOf(game, r).length) && wageBill(house) + r.wage <= Math.max(income * 0.9, wageBill(house)) && spare(house, plan.keep, r.wage) >= r.fee);
  const best = suits.sort((a, b) => as(b) - as(a))[0];
  if (best && house.knights.length < Math.min(plan.most, 12)) return did(game, takeOn(game, best.id));
  // A full house swaps its worst for somebody clearly better.
  const weakest = atHome(house).filter((k) => plan.word !== 'keeps' || !G.brokenBySale(game, k.id)).sort((a, b) => as(a) - as(b))[0], worst = plan.most > 4 && swaps ? weakest : undefined;
  if (trims && weakest && house.knights.length > plan.most) { const gone = G.sendAway(game, weakest.id); return gone.ok ? gone.game : game; }
  if (best && worst && as(best) > as(worst) + 10) {
    const gone = G.sendAway(game, worst.id);
    if (gone.ok) return did(gone.game, takeOn(gone.game, best.id));
  }
  return game;
}

function buy(game: Game, plan: Plan): Game {
  const up = game.village.buildings, id = plan.builds ? NEXT.find((b) => !up.some((o) => o.id === b)) : undefined;
  if (id) {
    if (spare(game.house, plan.keep) < TRADES[id].cost) return game;
    const from = up[up.length - 1] ?? { gx: VILLAGE_W >> 1, gy: VILLAGE_H >> 1 }, spot = suggestSpot(villageOf(game), id, { x: from.gx, y: from.gy }), done = spot && buildAt(game, id, spot.x, spot.y);
    return done?.ok ? done.game : game;
  }
  if (!G.isOpen(game, 'rooms')) return game;
  const room = plan.rooms.find((r) => !game.keep.rooms.includes(r)), done = room && G.buildRoom(game, room);
  return done && done.ok && spare(done.game.house, plan.keep) >= 0 ? done.game : game;
}

/** Once the town is built: a tourney of their own, then a feast. */
function entertain(game: Game, plan: Plan): Game {
  if (NEXT.some((b) => !game.village.buildings.some((o) => o.id === b))) return game;
  if (plan.hosts !== 'never' && G.isOpen(game, 'hosting') && !G.whyNoTourney(game)) {
    const show = (purse: Show['purse']): Show => ({ event: 'pies', purse, gate: 'fair', extra: 'pies' }), best = (Object.keys(PURSES) as PurseId[]).sort((a, b) => PURSES[b].crowns - PURSES[a].crowns);
    const one = (plan.hosts === 'cheap' ? best.slice(-1) : best).map(show).find((s) => !G.whyNotHold(game, s) && spare(game.house, plan.keep) >= costOf(s));
    if (one) game = did(game, G.sendInvitations(game, one));
  }
  if (!plan.feasts || !G.isOpen(game, 'feast') || G.whyNoFeast(game)) return game;
  const food = [...SPREAD_IDS].reverse().find((f) => spare(game.house, plan.keep) >= SPREADS[f].cost);
  return food ? did(game, G.ringBell(careful(game, food, makeRng(game.house.seed + turnOf(game.house)), 120))) : game;
}

/** What an answer is worth to a house that means well: a point of renown is six crowns, a week of somebody's time is twenty, and being remembered kindly is fifteen. */
const worthSaying = (a: G.Answer): number => (a.promise ? 40 : 0) + (a.crowns ?? 0) + 6 * (a.renown ?? 0) - 20 * (a.away?.who.length ?? 0) + (a.marks ?? []).reduce((n, m) => n + m.who.length * (m.did === 'granted' ? 15 : -15), 0) - (a.leaves ? 200 : 0);
/** Whether they would say it: somebody who means to keep it only promises the Grand Tourney to one of their best two, or whoever has a place in it, and never promises to replace a captain. */
function swears(game: Game, plan: Plan, who: string, id: PromiseId): boolean {
  if (plan.word !== 'keeps') return plan.word === 'forgets';
  if (id === 'captain') return !captainOf(game.house.knights);
  const best = [...game.house.knights].sort((a, b) => rating(b) - rating(a)).slice(0, 2).some((k) => k.id === who);
  return id !== 'grand' || (!game.house.knights.some((k) => k.promise?.id === 'grand') && (best || G.raceIn(game).some((r) => r.id === who && r.through)));
}
/** What a family comes to court about before it has a home. */
const ARRIVING: readonly string[] = ['askWork', 'askShelter', 'askPlot'];
function holdCourt(game: Game, plan: Plan): Game {
  if (plan.court === 'ignores') return game;
  return G.atCourt(game).reduce((g, v) => {
    if (!G.waitingAtCourt(g).includes(v) || (isFamilyId(v.who) && plan.land !== 'welcomes' && !(plan.land === 'neglects' && ARRIVING.includes(v.matter)))) return g;
    // A family is worth more than what it costs to talk them round, unless this is a house that means its heavy dues.
    const value = (a: G.Answer): number => worthSaying(a) - (v.matter !== 'askLeave' ? 0 : plan.dues === 'heavy' ? (a.marks ? 100 : 0) : plan.feeds && !a.marks ? 100 : 0);
    const can = G.sceneAt(g, v).answers.map((a, i) => ({ a, i })).filter(({ a }) => G.cantSay(g, a, v.who) === null && (!a.promise || swears(g, plan, v.who, a.promise)) && (!a.crowns || a.crowns > 0 || spare(g.house, plan.keep) + a.crowns >= 0)).sort((x, y) => value(y.a) - value(x.a))[0];
    return can ? did(g, G.answerAtCourt(g, v, can.i)) : g;
  }, game);
}

/** The dues, and enough to eat. */
function tend(game: Game, plan: Plan): Game {
  if (!G.isOpen(game, 'court')) return game;
  const sour = game.families.here.some((s) => ['grumbling', 'furious'].includes(G.moodOf(game, s.id).word)), dues = plan.dues === 'minded' ? (sour ? 'fair' : 'heavy') : plan.dues;
  if (dues !== game.estate.dues) game = did(game, G.setDues(game, dues));
  if (!plan.feeds) return game;
  const { short, price, needs, store } = G.larder(game), sacks = Math.min(short, Math.floor(Math.max(0, spare(game.house, 1)) / price));
  if (sacks && game.house.week >= CHEAP) game = did(game, G.buyGrain(game, sacks));
  return store >= needs + G.mouthsIn(game) ? did(game, G.harvestSupper(game)) : game;
}

function chores(game: Game, plan: Plan): Game {
  const decree = G.mustAnswer(game) ? G.decreeNow(game) : null;
  if (decree) game = did(game, G.answerLiege(game, plan.liege === 'choosy' ? (WORTH_IT.includes(decree.id) ? 'obey' : 'ignore') : plan.liege));
  for (const { id } of game.lodgers.gate) {
    const wanted = plan.lodgers === 'all' || (plan.lodgers !== 'none' && plan.lodgers.includes(id));
    game = did(game, wanted ? G.takeIn(game, id) : G.sendOn(game, id));
  }
  game = holdCourt(tend(game, plan), plan);
  for (const k of game.house.knights) if (whereabouts(game.house, k.id).at === 'hurt') game = did(game, G.askDuty(game, k.id, { job: 'tavern' }));
  if (plan.word === 'keeps') for (const k of game.house.knights) if (k.promise?.id === 'raise') game = did(game, G.giveRaise(game, k.id));
  // Somebody has to lead: whoever wants to most, or else the best of them. Nobody is ever replaced.
  if (plan.kind && G.isOpen(game, 'knights') && !captainOf(game.house.knights)) {
    const [first] = [...game.house.knights].sort((a, b) => Number(b.promise?.id === 'captain') - Number(a.promise?.id === 'captain') || Number(b.loyalty.wants === 'captaincy') - Number(a.loyalty.wants === 'captaincy') || overallOf(b) - overallOf(a));
    if (first) game = did(game, G.makeCaptain(game, first.id));
  }
  if (plan.kind) for (const n of nameOffers(game.house)) if (knightIn(game.house, n.knightId)!.loyalty.wants === 'name') { const done = answerName(game.house, n.knightId, n.id, true); if (done.ok) game = { ...game, house: done.house }; }
  return game;
}

export interface Season { /** Loyalty, on average. */ loyalty: number; /** The share of the house that is Restless or worse, out of 1. */ restless: number; /** Knights who have ever got what they wanted, each time counted. */ wishes: number; knights: number; bill: number; crowns: number; overall: number; best: number; renown: number; rooms: number; buildings: number; earned: number; /** Families with a home, Hobb's too, and how many of them are Settled or better. */ homes: number; happy: number; /** Plots held. */ plots: number; ledger: Record<string, number> }
/** A reward can send several knights. Count them before the house checks for spare beds. */
export const knightsAwarded = (items: readonly RewardItem[]): number =>
  items.reduce((n, r) => n + (r.kind === 'knight' ? r.amount : 0), 0);

export interface Career {
  boardHires: number; renewals: number; questRecruits: number; questRewards: number;
  competitions: SeasonActivity[];
  openingCash: number; arrears: number[]; beforeRollover: { cash: number; payroll: number }[];
  game: Game; /** Promises given, and what came of them. `unwarned` broke as a week ended without `aboutToBreak` saying so first. */ word: { promised: number; kept: number; broke: number; couldnt: number; unwarned: number }; /** How many came to court each week, from the first week anybody can. */ court: number[]; seasons: Season[]; owing: number; /** Jousting events after a rider's first, and how many they went to in something different. */ sets: { changed: number; of: number }; rode: Rode[]; gone: Gone[]; met: Met[]; /** For everybody whose contract ran out: how many weeks their page had said that it would, the last one included. */ warned: number[] }


/** Where a crown came from or went, from the line in the diary. */
function source(text: string, what: string): string {
  if (what === 'wages') return 'wages';
  if (what === 'joined') return 'hiring';
  if (what === 'result') return 'prizes';
  return text.replace(/^Entry: .*/, 'entry fees').replace(/[0-9]+/g, '#').slice(0, 40);
}

export function play(seed: number, seasons: number, plan: Plan, start: (g: Game) => Game = (g) => g, /** Something done to the house each Monday, to try a rule out. */ each: (h: HouseState) => HouseState = (h) => h, watch?: Watch): Career {
  clearGearComparisons();
  let game = start(G.newGame({ seed, name: 'Bot', colours: 'lastlight-teal' })), ledger: Record<string, number> = {};
  const unwanted = new Set<string>(), sets: Sets = { last: {}, changed: 0, of: 0 };
  const out: Career = {
    boardHires: 0, renewals: 0, questRecruits: 0, questRewards: 0,
    competitions: Array.from({ length: seasons }, () => ({})),
    openingCash: game.house.crowns, arrears: [], beforeRollover: [],
    game, word: { promised: 0, kept: 0, broke: 0, couldnt: 0, unwarned: 0 }, court: [], seasons: [], owing: 0, sets, rode: [], gone: [], met: [], warned: [] };
  const ending: Record<string, number> = {};
  const leaving = (from: Game, to: Game, lost: boolean): void => { for (const { id } of from.house.knights) if (!to.house.knights.some((k) => k.id === id)) out.gone.push(lost && G.retiring(from, id) && !to.house.lastWeek?.lines.some((l) => l.what === 'left' && l.knightId === id) ? { id, season: from.house.season, lost: false, retired: true } : { id, season: from.house.season, lost: lost && !unwanted.has(id) }); };
  for (let i = 0; i < seasons * 12; i++) {
    const monday = game;
    for (const k of G.contractsEnding(game)) ending[k.id] ??= turnOf(game.house);
    // Somebody who has signed again starts afresh.
    for (const id of Object.keys(ending)) if (!game.house.knights.some((k) => k.id === id && (k.contract.over || G.inTalks(game, k)))) delete ending[id];
    if (watch) game = watch.week(game);
    game = chores({ ...game, house: each(game.house) }, plan);
    if (plan.armoury !== 'never') game = shop(game, plan);
    game = ride(game, plan, out.rode, out.gone, out.met, sets, out.competitions[Math.floor(i / 12)]!, watch);
    if (plan.quests) game = quest(game, plan);
    game = sign(game, plan, unwanted, out);
    leaving(monday, game, true);
    // Only here does a house send anybody away itself. Whoever goes in the rest of the week is lost.
    const grown = grow(game, plan);
    // takeOn removes a successful hire from the board, even when swapping two knights.
    out.boardHires += game.hiring.candidates.length - grown.hiring.candidates.length;
    leaving(game, grown, false);
    const friday = entertain(buy(grown, plan), plan), due = G.aboutToBreak(friday).map((k) => k.id);
    if (friday.house.week === 12) out.beforeRollover.push({ cash: friday.house.crowns, payroll: wageBill(friday.house) });
    game = G.nextWeek(friday);
    // A reward can wait for a bed. Only welcome() records a joined line with a knight ID.
    out.questRecruits += game.house.lastWeek!.lines.filter((l) => l.what === 'joined' && l.knightId !== undefined).length;
    for (const n of game.quests.news) if (n.kind === 'returned') out.questRewards += knightsAwarded(n.reward);
    const said = game.memory.facts.filter((f) => f.turn === turnOf(friday.house) && promiseIn(f.about) !== undefined);
    for (const f of said) if (f.what === 'promised' || f.what === 'kept' || f.what === 'broke' || f.what === 'couldnt') out.word[f.what]++;
    out.word.unwarned += said.filter((f) => f.what === 'broke' && !due.includes(f.to.people[0]!) && !friday.memory.facts.includes(f)).length;
    leaving(grown, game, true);
    for (const l of game.house.lastWeek!.lines) if (l.what === 'left' && l.knightId && grown.house.knights.some((k) => k.id === l.knightId)) out.warned.push(turnOf(game.house) - (ending[l.knightId] ?? turnOf(game.house)));
    if (G.isOpen(game, 'court')) out.court.push(G.atCourt(game).length);
    const { house } = game;
    for (const l of house.lastWeek!.lines) if (l.crowns) { const s = source(l.text, l.what); ledger[s] = (ledger[s] ?? 0) + l.crowns; }
    out.owing += house.owed ? 1 : 0;
    if (house.week !== 1) continue;
    out.arrears.push(house.owed);
    const all = house.knights.map(overallOf), homed = game.families.here.filter((s) => G.homeOf(game, s.id));
    out.seasons.push({ loyalty: mean(house.knights.map((k) => k.loyalty.now)), restless: mean(house.knights.map((k) => Number(isRestless(k.loyalty)))), wishes: game.memory.facts.filter((f) => f.what === 'wish').length, knights: all.length, bill: wageBill(house), crowns: house.crowns, renown: house.renown, overall: all.reduce((a, b) => a + b, 0) / all.length, best: Math.max(...house.knights.map(rating)), rooms: game.keep.rooms.length, buildings: game.village.buildings.length, earned: house.seasons[house.seasons.length - 1]!.earned, homes: homed.length, happy: homed.filter((s) => ['settled', 'devoted'].includes(G.moodOf(game, s.id).word)).length, plots: plotsOf(house.land, 'you').length, ledger });
    ledger = {};
  }
  return { ...out, game };
}

/** Competitions each knight entered, by season: the busiest one's, and the average for everybody there at the season's end. */
export function rides({ rode, seasons }: Pick<Career, 'rode' | 'seasons'>): { busiest: number; average: number }[] {
  return seasons.map(({ knights }, y) => {
    const each: Record<string, number> = {};
    for (const r of rode) if (r.season === y + 1) each[r.by] = (each[r.by] ?? 0) + 1;
    const all = Object.values(each);
    return { busiest: Math.max(0, ...all), average: all.reduce((a, b) => a + b, 0) / knights };
  });
}

export const middle = (all: readonly number[], at = 0.5): number => [...all].sort((a, b) => a - b)[Math.min(all.length - 1, Math.floor(all.length * at))]!;
export const mean = (all: readonly number[]): number => all.reduce((n, x) => n + x, 0) / Math.max(1, all.length);

const asked = Number(process.env['GAME_SURVEY'] ?? 0);
if (asked) {
  const years = Number(process.env['GAME_SEASONS'] ?? 10), only = process.env['GAME_PLANS']?.split(',');
  for (const [name, plan] of Object.entries(PLANS).filter(([n]) => !only || only.includes(n))) {
    const all = Array.from({ length: asked }, (_, i) => play(i * 7919 + 1, years, plan)), rode = all.flatMap((c) => c.rode);
    const jousts = rode.reduce((n, r) => n + r.ridden, 0), won = rode.reduce((n, r) => n + r.won, 0);
    console.log(`\n${name}: owes wages ${(100 * mean(all.map((c) => c.owing / (years * 12)))).toFixed(1)}% of weeks, wins ${Math.round((100 * won) / jousts)}% of jousts, ${(rode.length / asked / years).toFixed(0)} entries a season`);
    console.log(['season', 'knights', 'overall', 'week of wages', 'crowns 10/50/90%', 'weeks in hand', 'renown', 'rooms', 'first places', 'won the Grand'].map((h) => h.padStart(17)).join(''));
    for (let y = 0; y < years; y++) {
      const at = (of: (s: Season) => number, p = 0.5): number => Math.round(middle(all.map((c) => of(c.seasons[y]!)), p)), then = rode.filter((r) => r.season === y + 1);
      console.log([y + 1, at((s) => s.knights), at((s) => s.overall), at((s) => s.bill), [0.1, 0.5, 0.9].map((p) => at((s) => s.crowns, p)).join('/'), at((s) => s.crowns / s.bill), at((s) => s.renown), mean(all.map((c) => c.seasons[y]!.rooms)).toFixed(1),
        `${Math.round(100 * mean(then.map((r) => Number(r.place === 1))))}%`, `${Math.round((100 * then.filter((r) => r.competition === 'grand' && r.place === 1).length) / asked)}%`].map((v) => String(v).padStart(17)).join(''));
    }
  }
}
