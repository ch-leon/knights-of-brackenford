// src/knights/hosting/hosting.ts — a tourney at your own place, once a season: what you choose, who comes,
// and the count afterwards. The riding is an ordinary competition (src/knights/tourney/) on your calendar.
// Pure. src/knights/game/hosting.ts joins it to the house.
import type { Figure, HouseId } from '../../art/knights';
import { branch, chance } from '../people/roll';
import { COMPETITION_NUMBERS, sportOf, SPORTS, TOURNEY_TUNING, type Offer, type Prize } from '../tourney';
import { EVENTS, EXTRA_TEXT, FAME, GATE_TEXT, PURSE_TEXT, type EventId, type ExtraId, type GateId, type PurseId, type TwistChoice } from './content';
import { EXTRAS, GATES, HOSTING as H, PURSES } from './tuning';

/** What you choose. */
export interface Plan { event: EventId; /** Only a joust can have one. */ twist?: TwistChoice; purse: PurseId; gate: GateId; extra: ExtraId }
/** One you have paid for and are waiting to hold. */
export interface Booked extends Plan { offerId: string; season: number; week: number }

export interface Champion extends Figure { name: string; house: HouseId; mine: boolean }
/** One that has been held, with everything it came to. */
export interface Held extends Plan {
  season: number; week: number; title: string;
  crowd: number;
  /** Crowns: from the gate, from the stall, and lost to whatever went wrong. */
  gateMoney: number; stall: number; damage: number;
  /** What your own knights won back out of the purse, and all it cost to put on. */
  won: number; cost: number;
  mishap: boolean;
  /** Renown for holding it. What your knights won by riding is not in here. */
  renown: number;
  stars: number;
  /** The tourney's name before and after. */
  fame: readonly [from: number, to: number];
  champion: Champion;
}
export interface Hosting {
  /** What people think of your tourney, from 0 to 5. */
  fame: number;
  booked: Booked | null;
  /** Oldest first. */
  held: readonly Held[];
}
export const newHosting = (): Hosting => ({ fame: 0, booked: null, held: [] });

export const costOf = ({ purse, extra }: Pick<Plan, 'purse' | 'extra'>): number => PURSES[purse].crowns + EXTRAS[extra].cost;

/** The next week it could be held, or null if there is none left this season. */
export function nextDay(week: number): number | null {
  const { weeks, backbone } = TOURNEY_TUNING.season;
  for (let w = week + H.notice; w <= weeks; w++) if (!backbone[w]) return w;
  return null;
}

/** Heads before the weather has its say. */
export function crowdFor({ purse, gate, extra }: Plan, renown: number, fame: number): number {
  const { base, each, most } = H.crowd, known = base + each * Math.min(renown, most);
  return known * (1 + H.crowd.fame * fame) * PURSES[purse].draw * GATES[gate].come[purse] * EXTRAS[extra].draw;
}
export const starsFor = ({ purse, gate, extra }: Plan, mishap: boolean): number =>
  Math.max(1, Math.min(H.stars.most, PURSES[purse].stars + GATES[gate].stars + (mishap ? -1 : EXTRAS[extra].stars)));
/** A better show than its name lifts the name a step. A worse one drops it a step. */
export const fameAfter = (fame: number, stars: number): number => fame + Math.sign(stars - fame);

export interface Forecast { cost: number; crowd: number; takings: number; renown: number; stars: number; /** The chance the extra goes wrong. */ mishap: number }
/** What to expect if nothing goes wrong and one of theirs wins. */
export function forecast(plan: Plan, renown: number, fame: number, talked = 0): Forecast {
  const crowd = Math.round(crowdFor(plan, renown, fame)), { spend, renown: extra, mishap } = EXTRAS[plan.extra];
  return {
    cost: costOf(plan), crowd, takings: Math.round(crowd * GATES[plan.gate].each) + Math.round(crowd * spend), mishap, stars: starsFor(plan, false),
    renown: Math.round(crowd / H.headsPerRenown) + extra + Math.round(PURSES[plan.purse].renown * H.generous) + talked,
  };
}

/** Whether a twist would do anything. They only bend jousts. */
export const canTwist = (event: EventId): boolean => sportOf(COMPETITION_NUMBERS[event]) === SPORTS.joust;

/** What each place pays, in the words of the competition it borrows. */
export function prizesFor(event: EventId, purse: PurseId): Prize[] {
  const { shape, prizes } = COMPETITION_NUMBERS[event], { crowns, renown } = PURSES[purse], shares = H.shares[shape === 'knockout' || shape === 'bridge' ? shape : 'other'];
  return prizes.map(({ place, for: what }, i) => ({ place, for: what, crowns: Math.floor(crowns * shares[i]!), renown: Math.round((renown * shares[i]!) / shares[0]!) }));
}

/** The competition to put on the calendar. */
export function offerFor(plan: Plan, house: { seed: number; name: string; season: number }, week: number): Offer {
  const { title, pitch } = EVENTS[plan.event], { twist = 'none' } = plan, id = `s${house.season}-w${week}-hosted-${plan.event}`;
  return {
    id, competition: plan.event, season: house.season, week, seed: branch(house.seed, id).int(0, 0x7fffffff), ...(twist !== 'none' && canTwist(plan.event) ? { twist } : {}),
    hosted: { title: title.replace('{house}', house.name), pitch, level: PURSES[plan.purse].level, prizes: prizesFor(plan.event, plan.purse) },
  };
}

/** The count, once the last rider has gone home. The same day always comes to the same. `won` is what your own knights took out of the purse. */
export function countUp(plan: Booked, offer: Pick<Offer, 'seed' | 'hosted'>, renown: number, fame: number, champion: Champion, won: number, /** Renown from whoever talks about it afterwards. */ talked = 0): Held {
  const { spend, renown: extra, mishap: risk, bad } = EXTRAS[plan.extra], { weather } = H.crowd, day = branch(offer.seed, 'the day');
  const mishap = chance(branch(offer.seed, 'mishap at the show'), risk), crowd = Math.round(crowdFor(plan, renown, fame) * (1 - weather + day.next() * 2 * weather));
  const gate = Math.round(crowd * GATES[plan.gate].each), stars = starsFor(plan, mishap);
  const { event, purse, gate: price, extra: attraction, season, week } = plan;
  return {
    event, purse, gate: price, extra: attraction, season, week, title: offer.hosted?.title ?? '', crowd, mishap, stars, won, cost: costOf(plan), champion, fame: [fame, fameAfter(fame, stars)],
    gateMoney: gate - (mishap ? Math.round(gate * (bad.refund ?? 0)) : 0), stall: mishap ? 0 : Math.round(crowd * spend), damage: mishap ? bad.crowns ?? 0 : 0,
    renown: Math.max(0, Math.round(crowd / H.headsPerRenown) + (mishap ? -(bad.renown ?? 0) : extra) + (champion.mine ? 0 : Math.round(PURSES[plan.purse].renown * H.generous))) + talked,
  };
}

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
/** What is wrong with a saved one, or null. */
export function checkHosting(v: unknown): string | null {
  const isPlan = (p: unknown): boolean => isRecord(p) && String(p.event) in EVENTS && String(p.purse) in PURSE_TEXT && String(p.gate) in GATE_TEXT && String(p.extra) in EXTRA_TEXT && Number.isInteger(p.season) && Number.isInteger(p.week);
  if (!isRecord(v)) return 'not an object';
  if (!Number.isInteger(v.fame) || (v.fame as number) < 0 || (v.fame as number) >= FAME.length) return 'no name for it';
  if (v.booked !== null && !(isPlan(v.booked) && typeof (v.booked as Record<string, unknown>).offerId === 'string')) return 'the one that is booked makes no sense';
  const numbers = ['crowd', 'gateMoney', 'stall', 'damage', 'won', 'cost', 'renown', 'stars'];
  const good = (h: unknown): boolean => isPlan(h) && isRecord(h) && numbers.every((n) => Number.isFinite(h[n])) && Array.isArray(h.fame) && isRecord(h.champion) && isRecord(h.champion.look) && typeof h.champion.name === 'string';
  return Array.isArray(v.held) && v.held.every(good) ? null : 'a past one makes no sense';
}
