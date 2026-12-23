// src/knights/liege/rules.ts — what the decree in force changes. The competitions and the house know nothing
// about him: these stand between the two, so without a decree everything passes through untouched.
import { STAT_NAMES, type StatId } from '../../art/knights/roster';
import type { CompetitionResult } from '../house';
import { COMPETITION_NUMBERS, enter, refusal, type Applicant, type Entrant, type Entry, type Offer, type RivalHouse } from '../tourney';
import { WORDS, type DecreeId } from './content';
import { DECREE_RULES, PLAIN, type Rules } from './tuning';
import type { LiegeState } from './types';

export const rulesFor = (id: DecreeId): Rules => ({ ...PLAIN, ...DECREE_RULES[id] });
/** The rules this season. Plain, unless you said you would obey. */
export const rulesNow = ({ decree }: Pick<LiegeState, 'decree'>): Rules => (decree.answer === 'obey' ? rulesFor(decree.id) : PLAIN);

export interface RuleLine { text: string; /** Whether it helps you. */ good: boolean }
/** What obeying does, in plain words, straight from the numbers. */
export function ruleLines(id: DecreeId): RuleLine[] {
  const r = rulesFor(id), out: RuleLine[] = [], say = (when: unknown, good: boolean, text: string): void => { if (when) out.push({ good, text }); };
  const share = (n: number): string => `${Math.round(Math.abs(n - 1) * 100)}% ${n > 1 ? 'more' : 'less'}`, weeks = (n: number): string => (n === 1 ? '1 week' : `${n} weeks`);
  say(r.once, false, `Costs ${r.once} crowns, once`);
  say(r.perKnight, false, `Costs ${r.perKnight} crowns a week for each knight`);
  say(r.fee, false, `Each entry in a competition costs ${r.fee} crowns more`);
  say(r.most, false, `${r.most === 1 ? 'Only one knight' : `No more than ${r.most} knights`} in each competition, so no team events`);
  say(r.duty, false, `${r.duty === 1 ? 'One knight' : `${r.duty} knights`} at home learns nothing each week`);
  say(r.crowns !== 1, r.crowns > 1, `Competitions pay ${share(r.crowns)} in crowns`);
  say(r.renown !== 1, r.renown > 1, `Competitions pay ${share(r.renown)} in renown`);
  for (const [s, n] of Object.entries(r.stats) as [StatId, number][]) say(n, n > 0, `${STAT_NAMES[s]} ${n < 0 ? '−' : '+'}${Math.abs(n)} in every competition`);
  say(r.xp !== 1, r.xp > 1, `Competitions teach ${share(r.xp)}`);
  say(r.hurt > 0, false, `Hurts from competitions last ${weeks(r.hurt)} longer`);
  say(r.hurt < 0, true, `Hurts from competitions are ${weeks(-r.hurt)} shorter`);
  say(r.wages !== 1, r.wages < 1, `Wages cost ${share(r.wages)}`);
  say(r.grumble, false, `Lose ${r.grumble} renown a week`);
  say(r.lesson, true, `Knights at home learn ${r.lesson} more experience a week`);
  return out;
}

// ── Competitions under a decree ────────────────────────────────────────────

type Hopeful = Pick<Entrant, 'id' | 'name' | 'order' | 'stats'>;
/** tourney's refusal(), with the decree on top. */
export function refusalUnder(liege: LiegeState, offer: Offer, who: Applicant, knights: readonly Hopeful[]): string | null {
  const { most, fee } = rulesNow(liege), numbers = COMPETITION_NUMBERS[offer.competition], cost = knights.length * (numbers.fee + fee);
  if (most && numbers.enter[0] > most) return WORDS.no.team;
  if (most && knights.length > most) return WORDS.no.solo;
  return refusal(offer, who, knights) ?? (cost > who.crowns ? WORDS.no.fee(cost) : null);
}

/** tourney's enter(), with the decree on top. The fee it gives back is the whole of it. */
export function enterUnder(liege: LiegeState, offer: Offer, who: Applicant, knights: readonly Entrant[], rivals: readonly RivalHouse[]): Entry {
  const message = refusalUnder(liege, offer, who, knights), r = rulesNow(liege);
  if (message) return { ok: false, message };
  const riding = knights.map((k) => ({ ...k, stats: Object.fromEntries(Object.entries(k.stats).map(([s, n]) => [s, Math.max(1, n + (r.stats[s as StatId] ?? 0))])) as Entrant['stats'] }));
  const entry = enter(offer, who, riding, rivals);
  return entry.ok ? { ...entry, fee: entry.fee + r.fee * knights.length } : entry;
}

/** What a finished competition really comes to. Put it between settle() and applyResult(). */
export function resultUnder<R extends CompetitionResult>(liege: LiegeState, result: R): R {
  const r = rulesNow(liege);
  return {
    ...result, crowns: Math.round(result.crowns * r.crowns), renown: Math.round(result.renown * r.renown),
    xp: Object.fromEntries(Object.entries(result.xp).map(([id, n]) => [id, Math.round(n * r.xp)])),
    hurts: result.hurts.map((h) => ({ ...h, weeks: Math.max(0, h.weeks + r.hurt) })).filter((h) => h.weeks > 0),
  };
}
