// src/knights/liege/rules.ts — what the decree in force changes. The competitions and the house know nothing
// about him: these stand between the two, so without a decree everything passes through untouched.
import { STAT_NAMES, type StatId } from '../../art/knights/roster';
import type { CompetitionResult } from '../house';
import { COMPETITION_NUMBERS, enter, outlook, refusal, type Applicant, type Competition, type Entrant, type Entry, type Offer, type Outlook, type RivalHouse } from '../tourney';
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

/** What each knight costs to enter. */
export const feeUnder = (liege: LiegeState, offer: Offer): number => COMPETITION_NUMBERS[offer.competition].fee + rulesNow(liege).fee;
/** The fewest knights it takes, or null if the decree rules it out altogether. */
export function fewestUnder(liege: LiegeState, offer: Offer): number | null {
  const { most } = rulesNow(liege), [fewest] = COMPETITION_NUMBERS[offer.competition].enter;
  return most && fewest > most ? null : fewest;
}
/** The fewest and most knights to show on the way in. A team event keeps its own numbers, as he has closed it anyway. */
export function seatsUnder(liege: LiegeState, offer: Offer): readonly [fewest: number, most: number] {
  const { most } = rulesNow(liege), [few, many] = COMPETITION_NUMBERS[offer.competition].enter;
  return most && few <= most ? [few, Math.min(many, most)] : [few, many];
}
/** The prizes as they will be paid. */
export function prizesUnder(liege: LiegeState, offer: Offer): (typeof COMPETITION_NUMBERS)[Offer['competition']]['prizes'][number][] {
  const r = rulesNow(liege);
  return COMPETITION_NUMBERS[offer.competition].prizes.map((p) => ({ ...p, crowns: Math.round(p.crowns * r.crowns), renown: Math.round(p.renown * r.renown) }));
}

type Hopeful = Pick<Entrant, 'id' | 'name' | 'order' | 'stats'>;
/** tourney's refusal(), with the decree on top. */
export function refusalUnder(liege: LiegeState, offer: Offer, who: Applicant, knights: readonly Hopeful[]): string | null {
  const { most } = rulesNow(liege), cost = knights.length * feeUnder(liege, offer);
  if (fewestUnder(liege, offer) === null) return WORDS.no.team;
  if (most && knights.length > most) return WORDS.no.solo;
  return refusal(offer, who, knights) ?? (cost > who.crowns ? WORDS.no.fee(cost) : null);
}

/** tourney's enter(), with the decree on top. The fee it gives back is the whole of it. */
export function enterUnder(liege: LiegeState, offer: Offer, who: Applicant, knights: readonly Entrant[], rivals: readonly RivalHouse[]): Entry {
  const message = refusalUnder(liege, offer, who, knights), r = rulesNow(liege);
  if (message) return { ok: false, message };
  const riding = knights.map((k) => ({ ...k, stats: Object.fromEntries(Object.entries(k.stats).map(([s, n]) => [s, Math.max(1, n + (r.stats[s as StatId] ?? 0))])) as Entrant['stats'] }));
  const entry = enter(offer, who, riding, rivals);
  return entry.ok ? { ...entry, fee: feeUnder(liege, offer) * knights.length } : entry;
}

/** tourney's outlook(), with the decree on top. Give it the competition from enterUnder(), so they already ride as they will. */
export function outlookUnder(liege: LiegeState, c: Competition, tries?: number): Outlook {
  const r = rulesNow(liege), plain = outlook(c, tries), knights = c.mine.length, { fee } = COMPETITION_NUMBERS[c.offer.competition];
  return { ...plain, crowns: (plain.crowns + fee * knights) * r.crowns - feeUnder(liege, c.offer) * knights, renown: plain.renown * r.renown };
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
