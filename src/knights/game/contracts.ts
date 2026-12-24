// src/knights/game/contracts.ts — contracts in the house game: talking about a new one, signing it, and what happens when
// nobody does. The numbers and the sums are src/knights/contracts/. A contract is kept on the knight, and what is saved
// here is only whoever has walked out and is still looking for a house.
import { HOUSES, isHouseId } from '../../art/knights';
import {
  askFor, canTalk, CONTRACT_WORDS, CONTRACTS, lastSeasonOf, lengthsFor, newContract, releaseFor, signingFee, type Ask, type Contract, type Length,
} from '../contracts';
import { askingWage, change, freeNext, hiredKnight, knightIn, note, overallOf, resign, SEASON, turnOf, walkOut, type HouseKnight, type HouseState, type WeekStep } from '../house';
import { loyaltyWord } from '../loyalty';
import { WEIGHTS } from '../memory';
import { makeRecruit } from '../people';
import type { PromiseId } from '../promises';
import { diceFor } from '../quests/dice';
import { retiring } from './ageing';
import { joinRivals, rivalsOf } from './houses';
import { ours, putOnRecord } from './memory';
import { givePromise, promiseWorth, refusesPromise } from './promises';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

/** Somebody who used to be yours, whole, so that they are the same person wherever they turn up. */
export interface FreeKnight { knight: HouseKnight; /** The turn they left. */ since: number }
export interface ContractsState { free: readonly FreeKnight[] }

export const freeKnights = (game: Pick<Game, 'contracts'>): readonly FreeKnight[] => game.contracts.free;

// ── Talking ────────────────────────────────────────────────────────────────

/** The rival houses who would have this knight: anybody whose own riders are worse, on average. */
export function wouldHave(game: Game, k: HouseKnight): number {
  const mine = overallOf(k);
  return rivalsOf(game).filter(({ riders }) => riders.reduce((n, r) => n + r.overall, 0) / riders.length < mine).length;
}
/** What they ask to stay, or null if they won't at any price. */
export const askOf = (game: Game, k: HouseKnight): Ask | null => askFor(askingWage(k), loyaltyWord(k.loyalty.now), wouldHave(game, k));

/** Whether they are ready to talk about a new contract. They may still say no: see `whyNoTalk`. */
export const inTalks = (game: Game, k: HouseKnight): boolean => canTalk(k.contract, turnOf(game.house)) && !retiring(game, k.id);
/** Everybody whose contract ends this season and who hasn't signed another, soonest to be missed first. Nobody before the talks open. */
export const contractsEnding = (game: Game): HouseKnight[] => game.house.knights.filter((k) => inTalks(game, k)).sort((a, b) => overallOf(b) - overallOf(a));
/** Your knights who are going whatever anybody pays for them: retiring, or packed. */
export const goingAnyway = (game: Game): string[] => game.house.knights.filter((k) => retiring(game, k.id) || k.contract.over || k.contract.met).map((k) => k.id);

/** Why there is no new contract to be had from them now, or null. */
export function whyNoTalk(game: Game, k: HouseKnight): string | null {
  const { no } = CONTRACT_WORDS;
  if (k.contract.over) return no.over(k.name);
  if (retiring(game, k.id)) return no.retiring(k.name);
  if (!inTalks(game, k)) return no.closed(k.name);
  if (!askOf(game, k)) return no.leaving(k.name);
  return game.house.owed > 0 ? no.owing : null;
}

export interface Terms { seasons: Length; wage: number; /** Crowns, once, to sign. */ fee: number; contract: Contract; /** The share of the wage your word stands in for, or 0. */ word: number }
export const lengthsOf = (k: Pick<HouseKnight, 'age'>): readonly Length[] => lengthsFor(k.age);
/** What this contract would come to, or null for somebody who won't sign one. A promise given with it takes the place of some of the wage. */
export function termsFor(game: Game, k: HouseKnight, seasons: Length, withRelease: boolean, promise?: PromiseId): Terms | null {
  const ask = askOf(game, k);
  if (!ask) return null;
  const word = promise ? promiseWorth(game, k.id, promise) : 0, wage = Math.max(1, Math.round((withRelease ? ask.wage : ask.tied) * (1 - word)));
  return { seasons, wage, word, fee: signingFee(wage, seasons), contract: newContract(turnOf(game.house), seasons, withRelease ? releaseFor(wage) : undefined) };
}

type Done = { ok: true; game: Game } | { ok: false; message: string };
/** Put it on them, once the fee is paid. The court takes the fee itself. */
export const signed = (game: Game, k: HouseKnight, { seasons, wage, contract }: Terms): Game => ({ ...game, house: resign(game.house, k.id, contract, wage, CONTRACT_WORDS.signed(k.name, seasons, wage)) });
/** Sign them again, with a promise if you give one. */
export function signAgain(game: Game, id: string, seasons: Length, withRelease: boolean, promise?: PromiseId): Done {
  const k = knightIn(game.house, id), message = k ? whyNoTalk(game, k) : 'They have gone.';
  if (!k || message) return { ok: false, message: message! };
  if (!lengthsOf(k).includes(seasons)) return { ok: false, message: CONTRACT_WORDS.no.length(k.name) };
  const refused = promise ? refusesPromise(game, id, promise) : null;
  if (refused) return { ok: false, message: refused };
  const terms = termsFor(game, k, seasons, withRelease, promise)!, { fee } = terms;
  if (fee > game.house.crowns) return { ok: false, message: `That costs ${fee} crowns and you have ${game.house.crowns}.` };
  const next = signed({ ...game, house: change(game.house, { crowns: -fee }, `${k.name} signed again`) }, k, terms);
  // Your word comes after the contract, so that one about staying lasts as long as the new one does.
  return promise ? givePromise(next, id, promise) : { ok: true, game: next };
}

// ── The week ───────────────────────────────────────────────────────────────

const withContract = (h: HouseState, id: string, contract: Contract, wage?: number): HouseState => ({ ...h, knights: h.knights.map((k) => (k.id === id ? { ...k, contract, wage: wage ?? k.wage } : k)) });

/** As the talks open, a rival house may meet one release price. That knight's contract then ends with the season, so there are weeks to talk them round. */
function meets(game: Game, turn: number): Game {
  const dice = diceFor(game.house.seed, turn, 'release'), wanted = game.house.knights.filter((k) => k.contract.release !== undefined && !lastSeasonOf(k.contract, turn) && !retiring(game, k.id));
  for (const k of [...wanted].sort((a, b) => overallOf(b) - overallOf(a))) {
    const word = loyaltyWord(k.loyalty.now), odds = word === 'devoted' ? 0 : Math.min(CONTRACTS.meets.most, CONTRACTS.meets.each * wouldHave(game, k)) / (word === 'loyal' ? 2 : 1), roll = dice.next(), pick = dice.next();
    if (roll >= odds) continue;
    const keen = rivalsOf(game).filter(({ riders }) => riders.reduce((n, r) => n + r.overall, 0) / riders.length < overallOf(k)), { house } = keen[Math.floor(pick * keen.length)]!;
    const contract: Contract = { ...k.contract, until: turn - 1 + SEASON.weeks - ((turn - 1) % SEASON.weeks), met: house };
    return { ...game, house: note(withContract(game.house, k.id, contract), { what: 'news', knightId: k.id, text: CONTRACT_WORDS.met(k.name, HOUSES[house].name, k.contract.release!) }) };
  }
  return game;
}

/** They go: to whoever paid for them, or off to look for a house. */
function goes(game: Game, k: HouseKnight, turn: number): Game {
  const { met, release } = k.contract, to = met && isHouseId(met) ? met : undefined, text = to ? CONTRACT_WORDS.bought(k.title, HOUSES[to].name) : CONTRACT_WORDS.walked(k.title);
  let next: Game = { ...game, house: walkOut(game.house, k.id, text) };
  if (to && release) next = { ...next, house: change(next.house, { crowns: release }, `${HOUSES[to].name} paid for ${k.name}`) };
  next = putOnRecord(next, [{ what: 'ranOut', by: ours(game), to: ours(game, k.id), ...(to ? { other: { house: to, people: [] } } : {}), weight: WEIGHTS.ranOut }], game);
  const there = to ? joinRivals(next, k, to, release) : null;
  return there ? there.game : { ...next, contracts: { free: [...next.contracts.free, { knight: k, since: turn }] } };
}

/** As a season ends: at most two of those with nothing signed go, whoever has been paid for first and then the least loyal. The rest stay a season more, for what they were asking. */
function runOut(game: Game, turn: number): Game {
  const due = game.house.knights.filter((k) => k.contract.until <= turn && !k.contract.over && !retiring(game, k.id)).sort((a, b) => Number(!!b.contract.met) - Number(!!a.contract.met) || a.loyalty.now - b.loyalty.now);
  const lost = game.house.knights.filter((k) => k.contract.over).length, room = Math.max(0, CONTRACTS.mostWalk - lost);
  let next = game;
  for (const k of due.slice(0, room)) {
    const house = withContract(next.house, k.id, { ...k.contract, over: true });
    next = { ...next, house: freeNext(house, k.id) ? house : note(house, { what: 'news', knightId: k.id, text: CONTRACT_WORDS.waiting(k.name) }) };
  }
  const stay = due.slice(room);
  if (!stay.length) return next;
  for (const k of stay) {
    const wage = Math.max(k.wage, askOf(game, k)?.tied ?? k.wage);
    next = { ...next, house: note(withContract(next.house, k.id, { signed: turn, until: turn + SEASON.weeks }, wage), { what: wage > k.wage ? 'raise' : 'news', knightId: k.id, text: CONTRACT_WORDS.stayed(k.name, wage) }) };
  }
  return putOnRecord(next, [{ what: 'noContract', by: ours(next), to: ours(next, ...stay.map((k) => k.id)), weight: WEIGHTS.noContract }]);
}

/** Whether they are worth a good deal more than they are paid. */
export const isUnderpaid = (k: HouseKnight): boolean => askingWage(k) >= k.wage * CONTRACTS.underpaid;
/** Everybody who has been here all season on far too little, and minds. */
function minds(game: Game, turn: number): Game {
  const ids = game.house.knights.filter((k) => k.joined <= turn - SEASON.weeks + 1 && !k.contract.over && isUnderpaid(k)).map((k) => k.id);
  return ids.length ? putOnRecord(game, [{ what: 'underpaid', by: ours(game), to: ours(game, ...ids), weight: WEIGHTS.underpaid }]) : game;
}

/** Anybody who said they are retiring stays yours until they do. */
const seesOut = (game: Game): Game => game.house.knights.filter((k) => (game.ageing.notices[k.id] ?? 0) > k.contract.until).reduce((g, k) => ({ ...g, house: withContract(g.house, k.id, { signed: k.contract.signed, until: g.ageing.notices[k.id]! }) }), game);

/** Two from the village, if that has left nobody at all: there is always somebody to ride. */
function volunteers(game: Game, turn: number): Game {
  const { house } = game;
  if (house.knights.length) return game;
  const dice = diceFor(house.seed, turn, 'volunteers'), came: HouseKnight[] = [];
  while (came.length < CONTRACTS.volunteers) {
    const r = makeRecruit(Math.floor(dice.next() * 4294967296), { tier: 'prospect' });
    if (![...came, ...house.waiting, ...game.hiring.candidates.map((c) => c.recruit)].some((o) => o.id === r.id || o.name === r.name)) came.push(hiredKnight({ ...r, background: CONTRACT_WORDS.volunteer }, turn + 1, 1));
  }
  return { ...game, house: note({ ...house, knights: came }, { what: 'joined', text: CONTRACT_WORDS.volunteers(came.map((k) => k.name).join(' and ')) }) };
}

/** Whoever is looking for a house finds one, within a few weeks. */
function looks(game: Game, turn: number): Game {
  return game.contracts.free.reduce((g, f) => {
    if (f.since >= turn) return g;
    const last = turn - f.since >= CONTRACTS.looking;
    if (!last && diceFor(g.house.seed, turn, `looking:${f.knight.id}`).next() >= CONTRACTS.finds) return g;
    const there = joinRivals(g, f.knight);
    if (!there && !last) return g;
    const next = there ? { ...there.game, house: note(there.game.house, { what: 'news', text: CONTRACT_WORDS.joined(f.knight.title, HOUSES[there.house].name) }) } : g;
    return { ...next, contracts: { free: next.contracts.free.filter((o) => o.knight.id !== f.knight.id) } };
  }, game);
}

const step: WeekStep<Game> = {
  // After everybody's birthday (ageing.ts), so that nobody misses theirs by leaving.
  id: 'contracts', when: 'season', run: (start, { turn, week, lastOfSeason }) => {
    let game = looks(seesOut(start), turn);
    if (lastOfSeason) game = minds(runOut(game, turn), turn);
    if (week === CONTRACTS.talks - 1) game = meets(game, turn + 1);
    game = game.house.knights.filter((k) => k.contract.over && freeNext(game.house, k.id)).reduce((g, k) => goes(g, k, turn), game);
    return volunteers(game, turn);
  },
};

const isFree = (f: unknown): boolean => isRecord(f) && Number.isInteger(f.since) && isRecord(f.knight) && typeof f.knight.id === 'string' && typeof f.knight.name === 'string' && [f.knight.stats, f.knight.ceilings, f.knight.look, f.knight.mount, f.knight.record].every(isRecord);

export const contracts: System<Game, 'contracts'> = {
  id: 'contracts',
  fresh: () => ({ free: [] }),
  check: (v) => (isRecord(v) ? firstProblem([Array.isArray(v.free) && v.free.every(isFree), 'somebody looking for a house makes no sense']) : 'not an object'),
  steps: [step],
  screens: [{
    id: 'contract', label: 'New contract', place: 'inside', hello: 'contract',
    notice: (game) => { const [first, ...more] = contractsEnding(game); return first ? (more.length ? `${more.length + 1} contracts are ending` : `${first.name}\u2019s contract is ending`) : null; },
    load: () => import('../ui/screens/contract'),
  }],
};
