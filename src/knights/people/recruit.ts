// src/knights/people/recruit.ts — makes one knight for hire from a seed.
//
// A recruit is a pure function of (seed, tier, order): nothing else on the board or in the house
// changes who they are. Putting different people next to each other is board.ts's job.
import { STAT_IDS, type Figure, type StatId } from '../../art/knights/roster';
import type { Face } from '../../art/knights/people/face';
import type { Look } from '../../art/knights/roster';
import { HOUSE_IDS, type HouseId } from '../../art/knights/palette';
import type { Rng } from '../../utils/rng';
import { BACKGROUNDS } from './backgrounds';
import { learns } from './ageing';
import { dress, saddle, silhouette } from './looks';
import { BYNAMES, GIVEN, PLACES, SURNAMES } from './names';
import { between, branch, chance, weighted } from './roll';
import { trait, TRAITS } from './traits';
import {
  CLASSES, HEADROOM, HEADROOM_WOBBLE, HOUSE_SIZE, KEY_STATS, PAY, QUIRK, OWN_TALE_CHANCE, SECOND_TRAIT_CHANCE, STAT_LIMITS, STAT_WOBBLE, TIER_RULES,
  type Order, type Tier,
} from './tuning';

export type Stats = Readonly<Record<StatId, number>>;

export interface Recruit extends Figure {
  id: string;
  seed: number;
  tier: Tier;
  order: Order;
  /** What you'd shout across a yard: "Wenna". */
  name: string;
  surname: string;
  /** In full, as the eight named knights have it: "Dame Wenna Copplestone". */
  title: string;
  byname: string;
  age: number;
  /** All six, whichever class they are. */
  stats: Stats;
  /** How high each of the six could go. Kept per stat, so a change of class would keep its sense. */
  ceilings: Stats;
  /** The class's weighted average of `stats`, and of `ceilings`. */
  overall: number;
  potential: number;
  /** Ids into traits.ts, one or two. */
  traits: readonly string[];
  background: string;
  /** Which of backgrounds.ts that is: the same story about two villages is still the same story. */
  tale: number;
  /** Crowns, once. */
  fee: number;
  /** Crowns, every week. */
  wage: number;
  /** The colours they turn up in. Like any knight, they can wear any house's. */
  house: HouseId;
  look: Look & { face: Face };
}

const clamp = (n: number, low = STAT_LIMITS[0]): number => Math.max(low, Math.min(STAT_LIMITS[1], Math.round(n)));
const perStat = (of: (s: StatId) => number): Record<StatId, number> => Object.fromEntries(STAT_IDS.map((s) => [s, of(s)])) as Record<StatId, number>;

/** What these stats are worth in a class. Works for any class, so "what if they were an Archer?" has an answer. */
export function overallAs(stats: Stats, order: Order): number {
  return Math.round(STAT_IDS.reduce((sum, s) => sum + stats[s] * CLASSES[order].weight[s], 0));
}

/** The stats that count most for a class, strongest first. For a card that shows four, if Leon wants one. */
export function keyStats(order: Order): StatId[] {
  const { weight } = CLASSES[order];
  return [...STAT_IDS].sort((a, b) => weight[b] - weight[a]).slice(0, KEY_STATS);
}

function rollStats(rng: Rng, order: Order, target: number): Stats {
  const { shape } = CLASSES[order];
  const raw = perStat((s) => target + shape[s] + between(rng, [-STAT_WOBBLE, STAT_WOBBLE]));
  const [gift, gap] = rng.shuffle(STAT_IDS), up = between(rng, QUIRK.points), down = between(rng, QUIRK.points);
  if (chance(rng, QUIRK.chance)) { raw[gift!] += up; raw[gap!] -= down; }
  // Slide the lot until the class's own sums come to the target. The limits can push back, so more than once.
  let stats = perStat((s) => clamp(raw[s])), slide = 0;
  for (let i = 0; i < 8 && overallAs(stats, order) !== target; i++) {
    slide += target - overallAs(stats, order);
    stats = perStat((s) => clamp(raw[s] + slide));
  }
  return stats;
}

function rollCeilings(rng: Rng, stats: Stats, age: number): Stats {
  const room = between(rng, HEADROOM.find((b) => age <= b.to)!.points);
  return perStat((s) => clamp(stats[s] + Math.max(0, room + between(rng, [-HEADROOM_WOBBLE, HEADROOM_WOBBLE])), stats[s]));
}

type Style = 'sir' | 'dame' | 'any';
/** Sir and Dame for those who have been knighted; clergy and the rest go by other things, or nothing. */
const STYLES: Readonly<Record<Order, Readonly<Record<Style, string>>>> = {
  Paladin: { sir: 'Sir', dame: 'Dame', any: '' }, Templar: { sir: 'Sir', dame: 'Dame', any: '' }, Crusader: { sir: 'Sir', dame: 'Dame', any: '' },
  Commander: { sir: 'Sir', dame: 'Dame', any: 'Captain' }, Cleric: { sir: 'Brother', dame: 'Sister', any: 'Prior' }, Archer: { sir: 'Sir', dame: 'Dame', any: '' },
  Squire: { sir: '', dame: '', any: '' }, Berserker: { sir: '', dame: '', any: '' },
};

function rollTraits(rng: Rng, r: Pick<Recruit, 'stats' | 'age' | 'order' | 'tier'>): string[] {
  const fits = TRAITS.filter(({ needs: n }) => !n || (
    (!n.stat || r.stats[n.stat[0]] >= n.stat[1]) && (!n.under || r.stats[n.under[0]] < n.under[1])
    && r.age >= (n.from ?? 0) && r.age <= (n.to ?? 999) && (!n.orders || n.orders.includes(r.order))));
  // A star's first trait is never a bad one, and nobody has two bad ones.
  const first = rng.pick(r.tier === 'star' ? fits.filter((t) => t.kind !== 'bad') : fits);
  const second = rng.pick(fits.filter((t) => t.about !== first.about && !(t.kind === 'bad' && first.kind === 'bad')));
  return chance(rng, SECOND_TRAIT_CHANCE) ? [first.id, second.id] : [first.id];
}

export function weeklyWage(overall: number, traits: readonly string[] = []): number {
  const above = Math.max(0, overall - PAY.premiumFrom);
  const ask = traits.reduce((n, id) => n * (trait(id).wage ?? 1), PAY.base + PAY.perPoint * overall + PAY.premium * above * above);
  return Math.max(PAY.least, Math.round(ask));
}

export function hiringFee(r: Pick<Recruit, 'overall' | 'potential' | 'age' | 'traits'>): number {
  // On their worth, not on what they ask: somebody who works for pie is a bargain, not a cheap knight.
  const worth = weeklyWage(r.overall) * PAY.feeWeeks + (learns(r.age) ? r.potential - r.overall : 0) * PAY.perPotentialPoint;
  const liked = 1 + r.traits.reduce((n, id) => n + PAY.traitFee[trait(id).kind], 0);
  const years = Math.max(PAY.fadeFloor, 1 - Math.max(0, r.age - PAY.fadeFrom + 1) * PAY.fadePerYear);
  return Math.max(PAY.feeStep, Math.round((worth * liked * years) / PAY.feeStep) * PAY.feeStep);
}

export interface RecruitOptions { tier?: Tier; order?: Order }

export function makeRecruit(seed: number, opts: RecruitOptions = {}): Recruit {
  const s = seed >>> 0, who = branch(s, 'who');
  // Rolled even when asked for, so the rest of the person is the same either way.
  const anyTier = weighted(who, { prospect: 4, solid: 5, star: 1 }), tier = opts.tier ?? anyTier;
  const rules = TIER_RULES[tier], anyOrder = weighted(who, rules.orders), order = opts.order ?? anyOrder;
  const target = Math.round((between(who, rules.overall) + between(who, rules.overall)) / 2), age = between(who, rules.age);

  const stats = rollStats(branch(s, 'stats'), order, target), ceilings = rollCeilings(branch(s, 'ceilings'), stats, age);
  const overall = overallAs(stats, order), potential = overallAs(ceilings, order);
  const traits = rollTraits(branch(s, 'traits'), { stats, age, order, tier });

  const naming = branch(s, 'name'), list = weighted(naming, { sir: 4, dame: 4, any: 3 }), style = STYLES[order][list];
  const name = naming.pick(GIVEN[list]), surname = naming.pick(SURNAMES), byname = naming.pick(BYNAMES);

  const past = branch(s, 'background');
  const own = BACKGROUNDS.filter((b) => b.orders?.includes(order)), shared = BACKGROUNDS.filter((b) => !b.orders && age >= (b.from ?? 0) && age <= (b.to ?? 999));
  const place = past.pick(PLACES), told = past.pick(chance(past, OWN_TALE_CHANCE) ? own : shared), background = told.text.split('{place}').join(place);

  const looks = branch(s, 'look');
  return {
    id: `r${s.toString(36)}`, seed: s, tier, order, name, surname, title: [style, name, surname].filter(Boolean).join(' '), byname, age,
    stats, ceilings, overall, potential, traits, background, tale: BACKGROUNDS.indexOf(told),
    fee: hiringFee({ overall, potential, age, traits }), wage: weeklyWage(overall, traits),
    house: looks.pick(HOUSE_IDS), look: dress(looks, { order, age, beardless: list === 'dame' }), mount: saddle(looks),
  };
}

/** Somebody to tell apart from others. The eight named knights have no face of their own. */
export type Someone = Pick<Recruit, 'name' | 'surname' | 'byname' | 'mount'> & { look: Look };
/** Would you mix these two up in a list, or across a yard? For people in the same house. */
export function confusable(a: Someone, b: Someone): boolean {
  const f = a.look.face, g = b.look.face;
  return a.name === b.name || a.surname === b.surname || (a.byname !== '' && a.byname === b.byname)
    || (a.mount.name !== undefined && a.mount.name === b.mount.name)
    || (!!f && !!g && silhouette(f) === silhouette(g) && (f.hairColour === g.hairColour || f.skin === g.skin));
}

/** The stricter test for a hiring board, where five people are read side by side. */
export function alike(a: Recruit, b: Recruit): boolean {
  return confusable(a, b) || a.tale === b.tale || a.order === b.order || a.name[0] === b.name[0] || a.surname[0] === b.surname[0] || a.house === b.house
    || a.traits.some((t) => b.traits.includes(t)) || silhouette(a.look.face) === silhouette(b.look.face);
}

/** Draw seeds until somebody turns up who isn't a double of anyone in `others`. `back` counts from the latest arrival, 1. */
export function makeUnlike<S>(rng: Rng, others: readonly S[], double: (a: S, b: Recruit, back: number) => boolean, opts: RecruitOptions = {}): Recruit {
  for (let i = 0; i < 4000; i++) {
    const r = makeRecruit(Math.floor(rng.next() * 4294967296), opts);
    if (!others.some((o, at) => double(o, r, others.length - at))) return r;
  }
  throw new Error(`Nobody new to be found among ${others.length} others`);
}

/** A crowd with no doubles in it, and no story told twice in any `HOUSE_SIZE` in a row: a full house, or a gallery. */
export function makeHousehold(rng: Rng, size: number, opts: RecruitOptions = {}): Recruit[] {
  const all: Recruit[] = [];
  while (all.length < size) all.push(makeUnlike(rng, all, (a, b, back) => confusable(a, b) || (back < HOUSE_SIZE && a.tale === b.tale), opts));
  return all;
}
