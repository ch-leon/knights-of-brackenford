// src/knights/bonds/bonds.ts — who gets on with whom, and what changes it. Pure: each function takes the
// knights and gives back new ones, with a line for the diary about anything that changed.
import type { Rng } from '../../utils/rng';
import type { QuestKind } from '../quests/types';
import { BONDS } from './tuning';
import type { Bond, Bonded, Cause, Feeling } from './types';
import { NEWS, ON_QUEST, OVER, TOWARDS } from './words';

const fill = (text: string, a: Bonded, b: Bonded): string => text.split('{a}').join(a.name).split('{b}').join(b.name);

// ── Reading them ───────────────────────────────────────────────────────────

/** How these two feel about each other, or null for nothing much. */
export const feelingBetween = (a: Bonded, b: Bonded): Feeling | null => (a.bond?.with === b.id && b.bond?.with === a.id ? a.bond.feeling : null);

export interface Tie<K extends Bonded = Bonded> { a: K; b: K; feeling: Feeling }
/** Every tie with both of its knights in this list, once each. */
export const tiesAmong = <K extends Bonded>(knights: readonly K[]): Tie<K>[] => knights.flatMap((a, i) => knights.slice(i + 1).flatMap((b) => {
  const feeling = feelingBetween(a, b);
  return feeling ? [{ a, b, feeling }] : [];
}));

/** A tie that changes this quest, and why. */
export interface BondReason { between: readonly [string, string]; feeling: Feeling; helps: boolean; points: number; text: string }
export const bondReasons = (kind: QuestKind, party: readonly Bonded[]): BondReason[] => tiesAmong(party).map(({ a, b, feeling }) => {
  const points = BONDS.quest[feeling][kind], helps = points > 0;
  return { between: [a.id, b.id], feeling, helps, points, text: fill(ON_QUEST[feeling][helps ? 'helps' : 'hinders'], a, b) };
});
/** Points of suitability this party gains or loses by who is in it. */
export const bondPoints = (kind: QuestKind, party: readonly Bonded[]): number => bondReasons(kind, party).reduce((n, r) => n + r.points, 0);

/** For a knight's card, or null: "Not Speaking to Bram, over a pie." */
export function bondText(k: Bonded, knights: readonly Bonded[]): string | null {
  const other = knights.find((o) => feelingBetween(k, o));
  return other ? `${TOWARDS[k.bond!.feeling]} ${other.name}, ${OVER[k.bond!.over]}.` : null;
}

// ── Changing them ──────────────────────────────────────────────────────────

export interface Changed<K extends Bonded> { knights: readonly K[]; lines: readonly { knightId: string; text: string }[] }
type Pair<K> = readonly [K, K];

function untied<K extends Bonded>(k: K): K { const { bond: _, ...rest } = k; return rest as K; }
function tie<K extends Bonded>(knights: readonly K[], [a, b]: Pair<K>, bond: Omit<Bond, 'with'>): readonly K[] {
  return knights.map((k) => (k.id === a.id ? { ...k, bond: { ...bond, with: b.id } } : k.id === b.id ? { ...k, bond: { ...bond, with: a.id } } : k));
}
const lasting = (feeling: Feeling, turn: number): { until?: number } => (feeling === 'friends' ? {} : { until: turn + BONDS.weeks[feeling] });
const told = <K extends Bonded>([a, b]: Pair<K>, what: keyof typeof NEWS, dice: Rng): { knightId: string; text: string } => ({ knightId: a.id, text: fill(dice.pick(NEWS[what]), a, b) });
const starts = <K extends Bonded>(knights: readonly K[], pair: Pair<K>, feeling: Feeling, over: Cause, turn: number, dice: Rng): Changed<K> =>
  ({ knights: tie(knights, pair, { feeling, over, since: turn, ...lasting(feeling, turn) }), lines: [told(pair, over, dice)] });

const pairsOf = <K>(list: readonly K[]): Pair<K>[] => list.flatMap((a, i) => list.slice(i + 1).map((b): Pair<K> => [a, b]));
/** Free to start something: neither has anybody yet. */
const free = ([a, b]: Pair<Bonded>): boolean => !a.bond && !b.bond;
const nothing = <K extends Bonded>(knights: readonly K[]): Changed<K> => ({ knights, lines: [] });

/** One of these pairs, if the dice say anything happens at all. Rolls the same dice whether or not there is a pair. */
function happens<K>(pairs: readonly Pair<K>[], chance: number, dice: Rng): Pair<K> | null {
  const does = dice.next() < chance, which = dice.next();
  return does ? pairs[Math.floor(which * pairs.length)] ?? null : null;
}

/** Quarrels and rivalries start their weeks again when there is fresh cause for them. */
const renew = <K extends Bonded>(knights: readonly K[], pairs: readonly Pair<K>[], feeling: 'rivals' | 'notSpeaking', turn: number): readonly K[] =>
  pairs.filter(([a, b]) => feelingBetween(a, b) === feeling).reduce((all, pair) => tie(all, pair, { ...pair[0].bond!, ...lasting(feeling, turn) }), knights);

/** Knights home from a quest. Winning together ends any quarrel. Losing together may start one, but never between friends. */
export function afterQuest<K extends Bonded>(knights: readonly K[], ids: readonly string[], success: boolean, turn: number, dice: Rng): Changed<K> {
  const pairs = pairsOf(knights.filter((k) => ids.includes(k.id)));
  if (!success) {
    const now = renew(knights, pairs, 'notSpeaking', turn);
    const pair = happens(pairs.filter((p) => free(p) || feelingBetween(...p) === 'rivals'), BONDS.chance.questLost, dice);
    return pair ? starts(now, pair, 'notSpeaking', 'questLost', turn, dice) : nothing(now);
  }
  const made = pairs.filter((p) => feelingBetween(...p) === 'notSpeaking').reduce<Changed<K>>((c, pair) => {
    const next = starts(c.knights, pair, 'friends', 'madeUp', turn, dice);
    return { ...next, lines: [...c.lines, ...next.lines] };
  }, nothing(knights));
  const pair = happens(pairs.filter((p) => free(p) || feelingBetween(...p) === 'rivals'), BONDS.chance.questWon, dice);
  if (!pair) return made;
  const next = starts(made.knights, pair, 'friends', 'questWon', turn, dice);
  return { ...next, lines: [...made.lines, ...next.lines] };
}

/** Two or more of yours at the same competition. Friends stay friends whoever wins. */
export function afterCompetition<K extends Bonded>(knights: readonly K[], record: Readonly<Record<string, { ridden: number; won: number }>>, turn: number, dice: Rng): Changed<K> {
  const rode = knights.filter((k) => record[k.id]?.ridden), won = (k: K): number => record[k.id]!.won;
  // The better one first, so that the line gets it the right way round.
  const pairs = pairsOf([...rode].sort((a, b) => won(b) - won(a))), apart = pairs.filter(([a, b]) => won(a) > won(b)), low = pairs.filter(([a, b]) => !won(a) && !won(b));
  const now = renew(knights, apart, 'rivals', turn);
  const beaten = happens(apart.filter(free), BONDS.chance.beaten, dice);
  if (beaten) return starts(now, beaten, 'rivals', 'beaten', turn, dice);
  const bothLost = happens(low.filter(free), BONDS.chance.bothLost, dice);
  return bothLost ? starts(now, bothLost, 'friends', 'bothLost', turn, dice) : nothing(now);
}

/** A week under one roof: old quarrels wear off, and now and then there is a pie. `home` is whoever was in to eat it. */
export function afterWeek<K extends Bonded>(before: readonly K[], home: readonly string[], turn: number, dice: Rng): Changed<K> {
  const known = new Set(before.map((k) => k.id)), lines: { knightId: string; text: string }[] = [];
  const over = tiesAmong(before).filter(({ a }) => (a.bond!.until ?? Infinity) <= turn + 1);
  for (const { a, b, feeling } of over) lines.push(told([a, b], feeling === 'rivals' ? 'cooled' : 'thawed', dice));
  const done = new Set(over.flatMap(({ a, b }) => [a.id, b.id]));
  const knights = done.size || before.some((k) => k.bond && !known.has(k.bond.with)) ? before.map((k) => (k.bond && (done.has(k.id) || !known.has(k.bond.with)) ? untied(k) : k)) : before;
  // Not in the week they made it up.
  const pairs = pairsOf(knights.filter((k) => home.includes(k.id) && !done.has(k.id))).filter((p) => free(p) || ['friends', 'rivals'].includes(feelingBetween(...p) ?? ''));
  const pair = happens(pairs, BONDS.chance.pie, dice), taker = dice.next() < 0.5;
  if (!pair) return { knights, lines };
  const next = starts(knights, taker ? pair : [pair[1], pair[0]], 'notSpeaking', 'pie', turn, dice);
  return { ...next, lines: [...lines, ...next.lines] };
}
/** What a feast did, by knight id. Who sat where, and what comes of it, is src/knights/feast/'s business. */
export interface AtTable { mended: readonly (readonly [string, string])[]; friends: readonly [string, string] | null; quarrel: readonly [string, string] | null }
export function atTheTable<K extends Bonded>(knights: readonly K[], { mended, friends, quarrel }: AtTable, turn: number, dice: Rng): Changed<K> {
  const all: [readonly [string, string], Feeling, Cause][] = [...mended.map((p): [typeof p, Feeling, Cause] => [p, 'friends', 'pudding']), ...(friends ? [[friends, 'friends', 'feast'] as [typeof friends, Feeling, Cause]] : []), ...(quarrel ? [[quarrel, 'notSpeaking', 'bun'] as [typeof quarrel, Feeling, Cause]] : [])];
  return all.reduce<Changed<K>>((c, [[one, two], feeling, over]) => {
    const a = c.knights.find((k) => k.id === one), b = c.knights.find((k) => k.id === two);
    if (!a || !b) return c;
    const next = starts(c.knights, [a, b], feeling, over, turn, dice);
    return { ...next, lines: [...c.lines, ...next.lines] };
  }, nothing(knights));
}
/** An oath has been broken, and it was about somebody. Nothing new starts if either already has a tie. */
export function overAnOath<K extends Bonded>(knights: readonly K[], sworn: string, other: string, turn: number, dice: Rng): Changed<K> {
  const a = knights.find((k) => k.id === sworn), b = knights.find((k) => k.id === other);
  return a && b && free([a, b]) ? starts(knights, [a, b], 'notSpeaking', 'oath', turn, dice) : nothing(knights);
}
/** These two have been made to settle it. Whatever was between them is over. */
export const settled = <K extends Bonded>(knights: readonly K[], a: string, b: string): K[] => knights.map((k) => ((k.id === a && k.bond?.with === b) || (k.id === b && k.bond?.with === a) ? untied(k) : k));
/** Somebody has left the house, and takes their half of it with them. */
export const forget = <K extends Bonded>(knights: readonly K[], id: string): K[] => knights.map((k) => (k.bond?.with === id ? untied(k) : k));
