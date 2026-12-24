// src/knights/house/knight.ts — turning somebody into a member of the house, and how they get better.
import { KNIGHTS, STAT_IDS, type KnightId, type StatId } from '../../art/knights/roster';
import { CONTRACTS, NAMED_SEASONS, newContract, spread, type Length } from '../contracts';
import { newLoyalty } from '../loyalty';
import type { Rng } from '../../utils/rng';
import { overallAs, weeklyWage, type Order, type Recruit, type Stats } from '../people';
import { AGEING, CLASSES, STAT_LIMITS } from '../people/tuning';
import { NAMED_AGE, NAMED_ROOM, NAMED_TRAITS, TRAINING } from './tuning';
import type { HouseKnight } from './types';

const fresh = { xp: 0, record: { ridden: 0, won: 0, unhorsings: 0 } } as const;
const perStat = (of: (s: StatId) => number): Stats => Object.fromEntries(STAT_IDS.map((s) => [s, of(s)])) as Record<StatId, number>;

export function namedKnight(id: KnightId, joined: number): HouseKnight {
  const k = KNIGHTS[id], order = k.order as Order, room = NAMED_ROOM[id], traits = NAMED_TRAITS[id];
  return {
    id, name: k.name, title: k.title, order, look: k.look, mount: k.mount, stats: k.stats,
    ceilings: perStat((s) => Math.min(STAT_LIMITS[1], k.stats[s] + room)),
    traits, wage: weeklyWage(overallAs(k.stats, order), traits), ...fresh, joined, age: NAMED_AGE[id],
    contract: newContract(joined, NAMED_SEASONS[id]), loyalty: newLoyalty({ id, order, traits, age: NAMED_AGE[id] }, 'named', 0, joined),
  };
}

export function hiredKnight(r: Recruit, joined: number, seasons: Length = CONTRACTS.usual): HouseKnight {
  const { id, name, title, order, look, mount, stats, ceilings, traits, wage, age, byname, background } = r;
  return { id, name, title, order, look, mount, stats, ceilings, traits, wage, ...fresh, joined, age, byname, background, contract: newContract(joined, seasons), loyalty: newLoyalty(r, 'hired', r.seed, joined) };
}

/** Everybody with an age. The first saves only had one for some of them. */
export const aged = <H extends { knights: readonly HouseKnight[] }>(h: H): H => (h.knights.every((k) => k.age !== undefined) ? h
  : { ...h, knights: h.knights.map((k) => ({ ...k, age: k.age ?? NAMED_AGE[k.id as KnightId] ?? AGEING.unknown })) });

/** Everybody with a contract. The first saves had none. */
export const contracted = <H extends { knights: readonly HouseKnight[] }>(h: H, turn: number): H => (h.knights.every((k) => k.contract as unknown) ? h : { ...h, knights: spread(h.knights, turn) });

export const overallOf = (k: Pick<HouseKnight, 'stats' | 'order'>): number => overallAs(k.stats, k.order);
/** What they would ask for if they were hired today. */
export const askingWage = (k: Pick<HouseKnight, 'stats' | 'order' | 'traits'>): number => weeklyWage(overallOf(k), k.traits);

/** Add points to one stat, up to its ceiling. Says how many went in. */
export function raiseStat(k: HouseKnight, stat: StatId, points: number): { knight: HouseKnight; points: number } {
  const got = Math.max(0, Math.min(points, k.ceilings[stat] - k.stats[stat]));
  return { knight: got ? { ...k, stats: { ...k.stats, [stat]: k.stats[stat] + got } } : k, points: got };
}

/** Turn experience into points. Each goes to a stat with room left, and the ones their class needs come up more. */
export function learn(k: HouseKnight, xp: number, dice: Rng): { knight: HouseKnight; gained: Partial<Record<StatId, number>> } {
  const gained: Partial<Record<StatId, number>> = {}, weight = CLASSES[k.order].weight;
  let knight: HouseKnight = { ...k, xp: k.xp + Math.max(0, xp) };
  while (knight.xp >= TRAINING.perPoint) {
    const room = STAT_IDS.filter((s) => knight.stats[s] < knight.ceilings[s]);
    // Nothing left to teach them.
    if (!room.length) return { knight: { ...knight, xp: 0 }, gained };
    let at = dice.next() * room.reduce((n, s) => n + weight[s], 0);
    const stat = room.find((s) => (at -= weight[s]) < 0) ?? room[room.length - 1]!;
    knight = { ...raiseStat(knight, stat, 1).knight, xp: knight.xp - TRAINING.perPoint };
    gained[stat] = (gained[stat] ?? 0) + 1;
  }
  return { knight, gained };
}
