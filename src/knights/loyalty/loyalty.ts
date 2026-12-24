// src/knights/loyalty/loyalty.ts — how loyal a knight is, why, and what they want most. Pure. Loyalty only ever moves because of
// a fact in the long memory, so there is always an answer to "why?".
import type { HouseId } from '../../art/knights/palette';
import { involving, knownTo, type Fact, type Memory, type Party } from '../memory';
import type { Order } from '../people';
import { branch, weighted } from '../people/roll';
import { LEANINGS, LEANS, LOYALTY, MOVES, NAMED_WANTS } from './tuning';
import { AMBITION_IDS, LOYALTY_WORDS, type AmbitionId, type Loyalty, type LoyaltyWord } from './types';

/** What loyalty needs to know about somebody. */
export interface Hopeful { id: string; order: Order; traits: readonly string[]; age?: number }

export const loyaltyWord = (now: number): LoyaltyWord => [...LOYALTY_WORDS].reverse().find((w) => now >= LOYALTY.from[w]) ?? 'leaving';
export const isRestless = ({ now }: Pick<Loyalty, 'now'>): boolean => now < LOYALTY.from.content;
/** What a week's training is multiplied by. */
export const loyaltyTraining = (l: Pick<Loyalty, 'now'>): number => (isRestless(l) ? LOYALTY.restlessTraining : 1);

// ── What they want ─────────────────────────────────────────────────────────

/** What this knight wants most, leaning on their traits, age and class. `not` is anything it can't be. The same seed always wants the same. */
export function wantOf(k: Hopeful, seed: number, not: readonly AmbitionId[] = []): AmbitionId {
  const fits = (id: AmbitionId): boolean => LEANINGS[id].ready && !LEANINGS[id].not?.some((t) => k.traits.includes(t));
  const odds = AMBITION_IDS.filter((id) => fits(id) && !not.includes(id)).map((id): [AmbitionId, number] => {
    const { likes, orders, ages } = LEANINGS[id], suits = ages && k.age !== undefined && k.age >= (ages.from ?? 0) && k.age <= (ages.to ?? Infinity);
    return [id, (likes.some((t) => k.traits.includes(t)) ? LEANS.trait : 1) * (orders.includes(k.order) ? LEANS.order : 1) * (suits ? LEANS.age : 1)];
  });
  // Anybody can always want to win the Grand Tourney, or to win it again.
  return odds.length ? weighted(branch(seed, `wants:${k.id}:${not.length}`), Object.fromEntries(odds) as Partial<Record<AmbitionId, number>>) : 'glory';
}

const NAMED: Readonly<Partial<Record<string, AmbitionId>>> = NAMED_WANTS;
/** For somebody new, or somebody in a save from before there was any loyalty. */
export function newLoyalty(k: Hopeful, how: keyof typeof LOYALTY.start, seed: number, since: number): Loyalty {
  const from = LOYALTY.start[how];
  return { now: from, from, since, wants: NAMED[k.id] ?? wantOf(k, seed), had: [] };
}

/** They got what they wanted, and want something else: something new while there is anything, and never what they have `already`. */
export function granted(k: Hopeful & { loyalty: Loyalty }, seed: number, turn: number, already: readonly AmbitionId[]): Loyalty {
  const l = k.loyalty, had = [...l.had, { id: l.wants, turn }], all = had.map((h) => h.id), open = AMBITION_IDS.filter((id) => LEANINGS[id].ready);
  const seen = open.every((id) => all.includes(id) || already.includes(id)) ? [l.wants] : all;
  return { ...l, had, wants: wantOf(k, seed + had.length, [...new Set([...seen, ...already])]) };
}

/** What they wanted that week, which is what counted double. */
const wantedOn = (l: Loyalty, turn: number): AmbitionId => l.had.find((h) => h.turn >= turn)?.id ?? l.wants;

// ── What moves it ──────────────────────────────────────────────────────────

export interface Moved { points: number; /** It was about what they wanted most. */ double: boolean }
/** What this fact does to how they feel about your house, or null if it does nothing. */
export function movedBy(f: Fact, id: string, l: Loyalty, yours: HouseId): Moved | null {
  const row = MOVES[f.what], side = (p: Party): boolean => p.house === yours && p.people.includes(id);
  if (!row || f.turn < l.since || !side(f[row.who]) || (row.about !== undefined && row.about !== f.about) || !knownTo(f, { person: id })) return null;
  // Getting what they wanted is worth the same whatever it was, and somebody else's broken promise isn't about them.
  const double = f.what !== 'wish' && f.what !== 'saw' && LEANINGS[wantedOn(l, f.turn)].cares(f);
  return { points: row.points * (row.given ? f.points ?? 0 : row.each ? Math.abs(f.weight) : 1) * (double ? LOYALTY.ambition : 1), double };
}

const within = (n: number): number => Math.max(0, Math.min(100, n));
export const afterFacts = (l: Loyalty, id: string, facts: readonly Fact[], yours: HouseId): Loyalty => {
  const now = facts.reduce((n, f) => within(n + (movedBy(f, id, l, yours)?.points ?? 0)), l.now);
  return now === l.now ? l : { ...l, now };
};

export interface Because extends Moved { fact: Fact }
/** Everything that has moved it and is still remembered, whatever moved it most first and then the newest. */
export const because = (m: Memory, id: string, l: Loyalty, yours: HouseId): Because[] => involving(m, { person: id })
  .flatMap((fact): Because[] => { const by = movedBy(fact, id, l, yours); return by ? [{ fact, ...by }] : []; })
  .sort((a, b) => Math.abs(b.points) - Math.abs(a.points) || b.fact.turn - a.fact.turn);

const isCount = (n: unknown): boolean => Number.isInteger(n) && (n as number) >= 0;
const isAmbition = (v: unknown): boolean => AMBITION_IDS.some((id) => id === v);
export function isLoyalty(v: unknown): boolean {
  if (v === null || typeof v !== 'object') return false;
  const l = v as Record<string, unknown>;
  return [l.now, l.from].every((n) => isCount(n) && (n as number) <= 100) && isCount(l.since) && isAmbition(l.wants) && Array.isArray(l.had) && l.had.every((h: unknown) => h !== null && typeof h === 'object' && isAmbition((h as Record<string, unknown>).id) && isCount((h as Record<string, unknown>).turn));
}
