// src/knights/houses/week.ts — what the seven rival houses do with their week. Each is paid, pays its riders, and then does at most one
// thing: sell, buy, sign a stranger, sign one of its own again, or nothing. Who runs the house decides how (MANNERS in tuning.ts).
//
// Nobody here ever looks at your knights or your results, and nobody's stats are touched: a house only gets better by who is in it.
import type { HouseId } from '../../art/knights/palette';
import { AGEING, hiringFee, learns, overallAs, reachOf, trait, weeklyWage, type Recruit, type Tier } from '../people';
import { branch, chance, weighted } from '../people/roll';
import { diceFor } from '../quests/dice';
import type { StyleId } from '../rivals/styles';
import { joins, sentFor, type Rival, type RivalHouse } from '../tourney/field';
import type { Rng } from '../../utils/rng';
import { billOf, carries, planFor, rail, signsUntil, squadOf, standings } from './houses';
import { gearWeek } from './gear';
import { HOUSES_TUNING as T, MANNERS, PLANS, type Manner } from './tuning';
import type { Books, HousesState, Move, PlanId } from './types';

/** What the houses need to know about the week, from the game around them. */
export interface HousesWeek {
  seed: number; turn: number; season: number; week: number; lastOfSeason: boolean;
  /** Strangers on your own hiring board who are leaving tonight, so nobody takes anybody you could still have had. */
  leaving: readonly Recruit[];
  /** Riders in their last season, whom nobody buys and nobody signs. */
  retiring: ReadonlySet<string>;
  /** Somebody who has to stay where they are: whoever is under the Masked Stranger's mask. */
  stays: string | null;
  /** Names nobody new may have. */
  known: readonly string[];
}
export interface AfterWeek { state: HousesState; /** The strangers who were taken off your board. */ taken: readonly string[]; /** Riders no house has any more. */ gone: readonly Rival[] }

const steps = (crowns: number): number => Math.max(5, Math.round(crowns / 5) * 5);
export const inFair = (week: number): boolean => T.fairs.some(([from, to]) => week >= from && week <= to);
const lastOfFair = (week: number): boolean => T.fairs.some(([, to]) => week === to);

/** What somebody with a contract is worth, before anybody haggles: how good they are, how good they could be, their age, and the seasons left. */
export function worthOf(r: Pick<Rival, 'stats' | 'ceilings' | 'order' | 'overall' | 'age' | 'traits'>, seasonsLeft: number): number {
  const potential = overallAs(reachOf(r), r.order);
  return hiringFee({ overall: r.overall, potential, age: r.age, traits: r.traits }) * T.price * T.left[Math.max(1, Math.min(T.left.length, seasonsLeft)) - 1]!;
}

/** How much a house would like to have somebody: about their rating, bent by its plan and by whoever runs it. */
export function fancies(r: Pick<Rival, 'id' | 'stats' | 'ceilings' | 'order' | 'overall' | 'age' | 'traits'>, style: StyleId, plan: PlanId): number {
  const m: Manner = MANNERS[style], { future } = PLANS[plan], could = overallAs(reachOf(r), r.order);
  const years = m.ageless ? 0 : Math.max(0, r.age - AGEING.fades) * 1.5;
  const whim = m.whim ? branch(0, `${style} ${r.id}`).next() * m.whim + r.traits.filter((t) => trait(t).kind !== 'good').length * 5 - m.whim / 2 : 0;
  return r.overall + (could - r.overall) * future - years - (m.youngest && r.age > m.youngest ? 15 : 0) + whim;
}

/** The seven houses in the middle of a week, changed as it goes. Nothing outside this file ever sees one. */
class Valley {
  houses: RivalHouse[]; books: Record<string, Books>; until: Record<string, number>; moves: Move[] = []; gone: Rival[] = [];
  constructor(s: HousesState, readonly turn: number, readonly season: number) { this.houses = [...s.houses]; this.books = { ...s.books } as Record<string, Books>; this.until = { ...s.until }; }
  at = (house: HouseId): RivalHouse => this.houses.find((h) => h.house === house)!;
  riders = (): Rival[] => this.houses.flatMap((h) => h.riders);
  pay(house: HouseId, crowns: number): void { const b = this.books[house]!; this.books[house] = { ...b, purse: Math.max(0, b.purse + crowns) }; }
  put(house: HouseId, riders: readonly Rival[]): void { this.houses = this.houses.map((h) => (h.house === house ? { ...h, riders } : h)); }
  drop(r: Rival): void { this.put(r.house, this.at(r.house).riders.filter((o) => o.id !== r.id)); }
  add(house: HouseId, r: Rival, until: number): void { const h = this.at(house); this.put(house, [...h.riders, { ...r, house, style: h.style }]); this.until[r.id] = until; }
  tell(what: Move['what'], house: HouseId, more: Omit<Move, 'turn' | 'what' | 'house'> = {}): void { this.moves.push({ turn: this.turn, what, house, ...more }); }
  left = (id: string): number => this.until[id]! - this.season + 1;
  wanted(house: HouseId): number { const { least, most } = T.riders; return Math.max(least, Math.min(most, MANNERS[this.at(house).style].wants + PLANS[this.books[house]!.plan].wants)); }
  likes(house: HouseId, r: Rival): number { return fancies(r, this.at(house).style, this.books[house]!.plan); }
  /** Whoever this house would miss least, of those who can go. */
  spare(house: HouseId, stays: ReadonlySet<string>): Rival | undefined { return this.at(house).riders.filter((r) => !stays.has(r.id)).sort((a, b) => this.likes(house, a) - this.likes(house, b))[0]; }
  /** Out of work: they leave the valley, and nobody hears from them again. */
  leave(r: Rival): void { this.drop(r); delete this.until[r.id]; this.gone.push(r); this.tell('left', r.house, { who: whoIs(r) }); }
  /** Whether a house could take on this wage once it has paid this much. */
  affords(house: HouseId, crowns: number, wage: number): boolean { const { purse } = this.books[house]!; return purse >= crowns && carries(purse - crowns, billOf(this.at(house)) + wage); }
  after(s: HousesState): HousesState { return { ...s, houses: this.houses, books: this.books, until: this.until, moves: [...s.moves, ...this.moves].slice(-T.keeps) }; }
}
const whoIs = ({ id, title }: Pick<Rival, 'id' | 'title'>): { id: string; title: string } => ({ id, title });
const asks = ({ overall, traits }: Rival): number => weeklyWage(overall, traits);

/** What a house would really gain: how much it fancies them, over an empty place or the worst it has. Null if there is no point. */
function gain(v: Valley, house: HouseId, r: Rival, stays: ReadonlySet<string>): number | null {
  const { riders } = v.at(house), likes = v.likes(house, r);
  if (riders.length < v.wanted(house)) return likes;
  const worst = v.spare(house, stays);
  return worst && likes >= v.likes(house, worst) + T.better ? likes - v.likes(house, worst) : null;
}

/** Whoever has one rider too many lets the one they would miss least go: to a house with an empty place that wants them, or for good. */
function makeRoom(v: Valley, house: HouseId, stays: ReadonlySet<string>): void {
  while (v.at(house).riders.length > T.riders.most || v.at(house).riders.length > v.wanted(house) + 1) {
    const r = v.spare(house, stays);
    if (!r) return;
    findWork(v, r);
  }
}
/** Somebody without a contract looks for a house, and takes the one that wants them most. */
function findWork(v: Valley, r: Rival): void {
  const from = r.house, wage = asks(r);
  const to = v.houses.filter((h) => h.house !== from && h.riders.length < v.wanted(h.house) && v.affords(h.house, 0, wage)).sort((a, b) => v.likes(b.house, r) - squadOf(b) - v.likes(a.house, r) + squadOf(a))[0];
  if (!to) { v.leave(r); return; }
  v.drop(r); v.add(to.house, { ...r, wage }, v.season + 1); v.tell('free', to.house, { from, who: whoIs(r) });
}

/** Sell somebody: to whoever would gain most from them and will pay what is asked. `mustGo` is a house that takes what it can get. */
function sellFrom(v: Valley, seller: HouseId, r: Rival, dice: Rng, late: boolean, stays: ReadonlySet<string>, mustGo: boolean): boolean {
  const s = v.at(seller), manner: Manner = MANNERS[s.style], worth = worthOf(r, v.left(r.id)), ask = worth * (mustGo ? 0.6 : manner.asks * PLANS[v.books[seller]!.plan].asks) * wander(dice);
  const offers = v.houses.filter((h) => h.house !== seller).flatMap((h) => {
    const m: Manner = MANNERS[h.style], crowns = steps(Math.max(ask, Math.min(worth, ask * 1.1))), most = worth * m.pays * PLANS[v.books[h.house]!.plan].pays * (late ? m.late ?? 1 : 1), likes = gain(v, h.house, r, stays);
    if ((m.late && !late) || likes === null || most < ask || !v.affords(h.house, crowns, asks(r))) return [];
    return [{ house: h.house, crowns, likes }];
  });
  const best = offers.sort((a, b) => b.likes - a.likes)[0];
  if (!best) return false;
  strike(v, r, best.house, best.crowns, stays);
  return true;
}
const wander = (dice: Rng): number => 1 - T.haggle + 2 * T.haggle * dice.next();
/** Shake hands on it: the crowns go one way and the rider goes the other. */
function strike(v: Valley, r: Rival, to: HouseId, crowns: number, stays: ReadonlySet<string>): void {
  const from = r.house;
  v.drop(r); v.pay(from, crowns); v.pay(to, -crowns); v.add(to, { ...r, wage: asks(r) }, Math.max(v.until[r.id]!, v.season + 1));
  v.tell('sold', to, { from, who: whoIs(r), crowns });
  makeRoom(v, to, new Set([...stays, r.id]));
}

/** Go shopping: the rider somewhere else they would gain most from, if a price can be agreed. */
function buy(v: Valley, house: HouseId, dice: Rng, late: boolean, stays: ReadonlySet<string>): boolean {
  const h = v.at(house), m: Manner = MANNERS[h.style], { plan } = v.books[house]!, budget = m.pays * PLANS[plan].pays * (late ? m.late ?? 1 : 1);
  if (plan === 'sell' || (m.late && !late)) return false;
  const wanted = v.riders().filter((r) => r.house !== house && !stays.has(r.id)).flatMap((r) => {
    const from = v.at(r.house), seller: Manner = MANNERS[from.style], likes = gain(v, house, r, stays);
    if (likes === null || from.riders.length <= T.riders.least || (seller.keepsBest && from.riders.every((o) => o.overall <= r.overall))) return [];
    // Nobody breaks up a good squad for the price of an ordinary one.
    const worth = worthOf(r, v.left(r.id)), short = from.riders.length <= v.wanted(r.house) ? 1.1 : 0.9;
    const ask = worth * seller.asks * PLANS[v.books[r.house]!.plan].asks * short, crowns = steps(ask * wander(dice));
    return crowns <= worth * budget && v.affords(house, crowns, asks(r)) ? [{ r, crowns, likes }] : [];
  }).sort((a, b) => b.likes - a.likes);
  // Lady Blunt makes one honest offer, so everybody does: whoever they want most.
  const best = wanted[0];
  if (!best) return false;
  strike(v, best.r, house, best.crowns, stays);
  return true;
}

/** Sign a stranger: one who has given up on your board, or one they have sent for. */
function sign(v: Valley, house: HouseId, at: HousesWeek, dice: Rng, stays: ReadonlySet<string>, pool: Recruit[]): string | null {
  const { style } = v.at(house), names = new Set([...v.riders().map((r) => r.name), ...at.known]), lean = rail(v.houses), { tiers, looksAt } = T.strangers;
  const options: { r: Rival; board: boolean }[] = pool.filter((r) => !names.has(r.name)).map((r) => ({ r: joins(r, r.id, house, style), board: true }));
  // However many they look at, only one is ever sent for by name, so the others never lived anywhere.
  for (let i = 0; i < looksAt; i++) options.push({ r: sentFor(at.seed + i * 7919, at.turn, { house, style, tier: weighted(dice, tiers) as Tier, lean }, v.riders(), at.known), board: false });
  const best = options.flatMap((o) => { const likes = gain(v, house, o.r, stays); return likes !== null && v.affords(house, o.r.fee, o.r.wage) ? [{ ...o, likes }] : []; }).sort((a, b) => b.likes - a.likes)[0];
  if (!best) return null;
  v.pay(house, -best.r.fee); v.add(house, best.r, signsUntil(v.season, best.r.age, dice)); v.tell('signed', house, { who: whoIs(best.r), crowns: best.r.fee, ...(best.board ? { board: true as const } : {}) });
  makeRoom(v, house, new Set([...stays, best.r.id]));
  return best.r.id;
}

/** Somebody from the village, who costs nothing and is worth every crown of it. */
function volunteer(v: Valley, house: HouseId, at: HousesWeek): void {
  const { style } = v.at(house), n = v.at(house).riders.length, r = sentFor(at.seed + 104729 * (n + 1), at.turn, { house, style, tier: 'prospect', lean: -1, young: true }, v.riders(), at.known);
  // Two can come in one week, to a house with nobody.
  v.add(house, { ...r, id: `${r.id}-v${n}` }, v.season + 1); v.tell('volunteer', house, { who: whoIs({ ...r, id: `${r.id}-v${n}` }) });
}

/** Whether they would have this rider back when the contract is up. */
function keeps(v: Valley, house: HouseId, r: Rival): boolean {
  const h = v.at(house), m: Manner = MANNERS[h.style], { plan } = v.books[house]!, more = asks(r) - r.wage;
  if (m.loyal) return v.books[house]!.purse > more * 4;
  if ((plan === 'again' && !learns(r.age) && r.age >= AGEING.fades) || (m.youngest && r.age > m.youngest + 4) || h.riders.length > v.wanted(house)) return false;
  return carries(v.books[house]!.purse, billOf(h) + more);
}

/** One house's one thing. */
function act(v: Valley, house: HouseId, at: HousesWeek, pool: Recruit[], taken: string[], stays: ReadonlySet<string>): void {
  const dice = diceFor(at.seed, at.turn, `house:${house}`), { purse, plan } = v.books[house]!, h = v.at(house), manner: Manner = MANNERS[h.style], fair = inFair(at.week), late = lastOfFair(at.week);
  if (h.riders.length < T.riders.least) { volunteer(v, house, at); return; }
  const free = h.riders.filter((r) => !stays.has(r.id)), dearest = [...free].sort((a, b) => worthOf(b, v.left(b.id)) - worthOf(a, v.left(a.id)));
  // Money troubles come first, and there is only one way out of them.
  if (fair && purse + (T.purse.income - billOf(h)) * T.worries < 0) {
    for (const r of dearest) if (sellFrom(v, house, r, dice, late, stays, true)) { v.tell('broke', house, { who: whoIs(r) }); return; }
  }
  const ending = at.week >= T.renewsFrom ? free.filter((r) => v.until[r.id] === at.season && keeps(v, house, r)).sort((a, b) => v.likes(house, b) - v.likes(house, a))[0] : undefined;
  if (ending) {
    v.put(house, h.riders.map((r) => (r === ending ? { ...r, wage: asks(r) } : r))); v.until[ending.id] = signsUntil(at.season, ending.age, dice);
    v.tell('renewed', house, { who: whoIs(ending) }); return;
  }
  const short = h.riders.length < v.wanted(house);
  if (!short && !chance(dice, T.busy)) return;
  if (fair) {
    const selling = manner.youngest ? dearest.filter((r) => r.age >= manner.youngest!) : plan === 'sell' || plan === 'again' ? dearest.filter((r) => plan === 'sell' || !learns(r.age)) : h.riders.length > v.wanted(house) ? [v.spare(house, stays)!] : [];
    const top = manner.keepsBest ? h.riders.reduce((a, b) => (b.overall > a.overall ? b : a)) : null;
    if (h.riders.length > T.riders.least) for (const r of selling) if (r && r !== top && sellFrom(v, house, r, dice, late, stays, false)) return;
    if (buy(v, house, dice, late, stays)) return;
  }
  if (short || (plan !== 'sell' && chance(dice, T.busy / 2))) {
    const id = sign(v, house, at, dice, stays, pool);
    if (id !== null) { const i = pool.findIndex((r) => r.id === id); if (i >= 0) { pool.splice(i, 1); taken.push(id); } }
  }
}

/** The end of a season: whoever has no contract left goes where they are wanted, or stays for another year if nobody else asks and the house can stand it. */
function contractsEnd(v: Valley, at: HousesWeek, stays: ReadonlySet<string>): void {
  for (const r of diceFor(at.seed, at.turn, 'house:contracts').shuffle(v.riders().filter((o) => v.until[o.id]! <= at.season))) {
    if (stays.has(r.id) || v.at(r.house).riders.length <= T.riders.least || keeps(v, r.house, r)) { v.until[r.id] = at.season + 1; continue; }
    findWork(v, r);
  }
}

/** A whole week for all seven, the poorest served no sooner than the richest: the order is the dice's. */
export function weekOfHouses(s: HousesState, at: HousesWeek): AfterWeek {
  const v = new Valley(s, at.turn, at.season), taken: string[] = [], pool = [...at.leaving], before = standings(s.houses), stays = new Set([...at.retiring, ...(at.stays ? [at.stays] : [])]);
  // Nobody's purse goes below nothing: a house that can't pay everybody pays what it has.
  for (const h of s.houses) v.pay(h.house, (v.books[h.house]!.purse < T.purse.full ? T.purse.income : 0) - billOf(h));
  if (at.turn >= T.starts) {
    for (const h of diceFor(at.seed, at.turn, 'house:order').shuffle(s.houses)) act(v, h.house, at, pool, taken, stays);
    if (at.lastOfSeason) contractsEnd(v, at, stays);
    for (const h of v.houses) while (v.at(h.house).riders.length < T.riders.least) volunteer(v, h.house, at);
  }
  // Their own armouries come last, once everybody knows who is riding for whom and what is left in the purse.
  for (const h of v.houses) {
    const b = v.books[h.house]!, { gear, crowns } = gearWeek(b.gear, h, { purse: b.purse, bill: billOf(h), plan: b.plan, seed: at.seed, turn: at.turn, lastOfSeason: at.lastOfSeason, buys: at.turn >= T.starts });
    v.books[h.house] = { ...b, purse: b.purse + crowns, gear };
  }
  const now = standings(v.houses), top = v.houses.find((h) => now[h.house] === 1)!.house, was = v.houses.find((h) => before[h.house] === 1)!.house;
  if (top !== was) v.tell('strongest', top, { from: was });
  return { state: v.after(s), taken, gone: v.gone };
}

/** The first morning of a season: last season's winnings are put away, and everybody decides what this one is for. */
export function newPlans(s: HousesState, turn: number): HousesState {
  const place = standings(s.houses), moves: Move[] = [];
  const books = Object.fromEntries(s.houses.map((h) => {
    const b = s.books[h.house]!, began = place[h.house]!, plan = planFor(h, b.purse, began);
    if (plan !== b.plan) moves.push({ turn, what: 'plan', house: h.house, plan });
    return [h.house, { ...b, plan, won: 0, lastWon: b.won, began }];
  }));
  return { ...s, books, moves: [...s.moves, ...moves].slice(-T.keeps) };
}

/** A share of what their riders have won goes to each house. */
export function payPrizes(s: HousesState, won: Readonly<Partial<Record<HouseId, number>>>): HousesState {
  const books = Object.fromEntries(s.houses.map(({ house }) => { const b = s.books[house]!, got = Math.round((won[house] ?? 0) * T.purse.prizes); return [house, got ? { ...b, purse: b.purse + got, won: b.won + got } : b]; }));
  return { ...s, books };
}

/** Which house would have somebody who has just left another: the one that would gain most and has a bed, or would make one for them. Null only if every bed is taken by somebody better. */
export function whoWants(s: HousesState, r: Rival): HouseId | null {
  const { most } = T.riders, wage = asks(r);
  const rows = s.houses.flatMap((h) => {
    const b = s.books[h.house]!, likes = fancies(r, h.style, b.plan), worst = Math.min(...h.riders.map((o) => fancies(o, h.style, b.plan)));
    if (h.riders.length >= most && likes < worst + T.better) return [];
    // A house with an empty place, and one that can pay them, come first.
    return [{ house: h.house, score: likes - worst + (h.riders.length < T.riders.usual ? 20 : -5 * (h.riders.length - T.riders.usual)) + (carries(b.purse, billOf(h) + wage) ? 25 : 0) }];
  });
  return rows.sort((a, b) => b.score - a.score)[0]?.house ?? null;
}

/** They ride for this house now, for no fee. If it has no bed left, whoever it would miss least goes. */
export function takeIn(s: HousesState, r: Rival, house: HouseId, turn: number, season: number, stays: ReadonlySet<string>, crowns = 0): { state: HousesState; gone: readonly Rival[] } {
  const v = new Valley(s, turn, season);
  if (crowns) v.pay(house, -crowns);
  v.add(house, { ...r, wage: asks(r) }, season + 1);
  v.tell('fromYours', house, { who: whoIs(r), ...(crowns ? { crowns } : {}) });
  while (v.at(house).riders.length > T.riders.most) { const out = v.spare(house, new Set([...stays, r.id])); if (!out) break; findWork(v, out); }
  return { state: v.after(s), gone: v.gone };
}
