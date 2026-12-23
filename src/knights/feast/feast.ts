// src/knights/feast/feast.ts — one long table: how everybody's evening goes, and the story of it afterwards.
// Nothing here is left to chance. What the table shows as you lay it is what happens. Pure.
// src/knights/game/feast.ts asks the guests in and pays for the damage.
import type { Feeling } from '../bonds';
import {
  CHANGED, KNIGHT_LINES, LIEGE_GUEST, LODGER_GUESTS, LORDS, ORDER_TASTES, PEACE_ORDERS, PEACE_TRAITS, SPREAD_TEXT, TIE_LINES, TRAIT_MANNERS, WORDS,
  type GuestText, type SpreadId,
} from './content';
import { FEAST, SPREADS } from './tuning';
import type { Beat, FeastState, Guest, Reason, Report, Seats, Sitting } from './types';

export const newFeast = (): FeastState => ({ spread: null, seats: Array.from({ length: FEAST.chairs }, () => null), last: null });

/** One of your knights as a guest. A trait that shows at the table comes before their class. */
export function knightGuest(k: { id: string; name: string; order: keyof typeof ORDER_TASTES; traits: readonly string[] }): Guest {
  const taste = ORDER_TASTES[k.order], shows = k.traits.map((t) => TRAIT_MANNERS[t]).find((m) => m !== undefined);
  const peace = PEACE_ORDERS.includes(k.order) || k.traits.some((t) => PEACE_TRAITS.includes(t));
  return { id: `knight:${k.id}`, name: k.name, ...taste, ...(shows ? { manner: shows } : {}), ...(peace ? { peace: true as const } : {}), knightId: k.id };
}
export function otherGuest(id: string, name: string, { manner, likes, dislikes, peace }: GuestText): Guest {
  return { id, name, manner, likes, dislikes, ...(peace ? { peace } : {}) };
}

/** How two of your own feel about each other, by knight id. */
export type Ties = (a: string, b: string) => Feeling | null;

/** How everybody's evening is going, in chair order. An empty chair is nobody to like or mind. */
export function sittings(seats: Seats, ties: Ties, spread: SpreadId | null = null): Sitting[] {
  return seats.flatMap((guest, i): Sitting[] => {
    if (!guest) return [];
    const reasons = [seats[i - 1], seats[i + 1]].flatMap((other): Reason[] => {
      if (!other) return [];
      const tie = guest.knightId && other.knightId ? ties(guest.knightId, other.knightId) : null;
      return [
        ...(tie ? [{ other, why: tie, points: FEAST.ties[tie] }] : []),
        ...(other.manner === guest.likes ? [{ other, why: 'likes' as const, points: 1 }] : other.manner === guest.dislikes ? [{ other, why: 'dislikes' as const, points: -1 }] : []),
      ];
    });
    const sum = reasons.reduce((n, r) => n + r.points, 0);
    return [{ guest, reasons, points: sum < 0 && spread ? Math.min(0, sum + SPREADS[spread].sweetens) : sum }];
  });
}

/** What changes between your own knights: one quarrel mended for each peacemaker in the right chair, and at most one new friendship and one new quarrel. `single` is whether a knight has no tie to anybody yet. */
export interface Changes { mended: { a: Guest; b: Guest; by: Guest }[]; friends: [Guest, Guest] | null; quarrel: [Guest, Guest] | null }
export function changesAt(seats: Seats, ties: Ties, spread: SpreadId | null = null, single: (knightId: string) => boolean = () => true): Changes {
  const mended = seats.flatMap((by, i) => {
    const a = seats[i - 1], b = seats[i + 1];
    return by?.peace && a?.knightId && b?.knightId && ties(a.knightId, b.knightId) === 'notSpeaking' ? [{ a, b, by }] : [];
  });
  const how = new Map(sittings(seats, ties, spread).map((s) => [s.guest.id, s.points])), beside = seats.flatMap((a, i): [Guest, Guest][] => { const b = seats[i + 1]; return a?.knightId && b?.knightId && single(a.knightId) && single(b.knightId) ? [[a, b]] : []; });
  return { mended, friends: beside.find(([a, b]) => how.get(a.id)! > 0 && how.get(b.id)! > 0) ?? null, quarrel: beside.find(([a, b]) => how.get(a.id)! < 0 && how.get(b.id)! < 0) ?? null };
}

/** One of a pair of numbers from the tuning, by how strongly they felt, with the sign of it. */
export const worth = ([some, lots]: readonly [number, number], points: number): number => (points === 0 ? 0 : Math.sign(points) * (Math.abs(points) > 1 ? lots : some));

export function renownFor(sat: readonly Sitting[], spread: SpreadId): number {
  const happy = sat.filter((s) => s.points > 0).length, cross = sat.filter((s) => s.points < 0).length;
  return Math.max(0, Math.round((SPREADS[spread].renown * (happy - cross * FEAST.grumble)) / FEAST.chairs));
}

// ── The story ──────────────────────────────────────────────────────────────

/** Names go in, and a sentence that now starts with "the dragon" gets its capital back. */
export const fill = (text: string, words: Readonly<Record<string, string>>): string =>
  text.replace(/\{(\w+)\}/g, (all, w: string) => words[w] ?? all).replace(/(^|[.!?] )([a-z])/g, (_, before: string, letter: string) => before + letter.toUpperCase());
const turnAbout = (lines: readonly string[], season: number): string => lines[(season - 1) % lines.length]!;

const textOf = (id: string): GuestText | undefined => {
  const [kind, who] = id.split(':');
  return id === 'liege' ? LIEGE_GUEST : kind === 'lord' ? LORDS[who as keyof typeof LORDS] : kind === 'lodger' ? LODGER_GUESTS[who as keyof typeof LODGER_GUESTS] : undefined;
};
/** The line for somebody who had a good or a bad evening, about whoever had most to do with it. */
function lineFor({ guest, points, reasons }: Sitting, season: number): string {
  const { other, why } = [...reasons].sort((a, b) => (points > 0 ? b.points - a.points : a.points - b.points))[0]!, text = textOf(guest.id);
  const lines = text ? (points > 0 ? text.happy : text.cross) : why === 'likes' || why === 'dislikes' ? KNIGHT_LINES[why][other.manner] : TIE_LINES[why];
  return fill(turnAbout(lines, season), { name: guest.name, other: other.name });
}

/** What was said about it afterwards. `came` says what each guest's evening was worth. `happened` is whatever really changed between your knights. */
export function tell(sat: readonly Sitting[], happened: Changes, spread: SpreadId, season: number, week: number, came: (s: Sitting) => string | undefined): Report {
  const beat = (s: Sitting): Beat => { const c = came(s); return { guest: s.guest.id, text: lineFor(s, season), tone: s.points > 0 ? 'good' : 'bad', ...(c ? { came: c } : {}) }; };
  const pair = (what: keyof typeof CHANGED, a: Guest, b: Guest, peace?: Guest): Beat => ({ guest: a.id, tone: what === 'quarrel' ? 'bad' : 'good', text: fill(turnAbout(CHANGED[what], season), { name: a.name, other: b.name, ...(peace ? { peace: peace.name } : {}) }) });
  // Two who were happy or cross about each other would tell the same story twice.
  const told = new Set<string>(), once = sat.filter((s) => s.points !== 0).filter((s) => { const l = lineFor(s, season), mirror = [...told].some((t) => s.guest.knightId && t.includes(s.guest.name) && s.reasons.some((r) => r.why !== 'likes' && r.why !== 'dislikes' && t.includes(r.other.name))); told.add(l); return !mirror; });
  return {
    season, week, spread, seated: sat.length, happy: sat.filter((s) => s.points > 0).length, cross: sat.filter((s) => s.points < 0).length, renown: renownFor(sat, spread),
    beats: [
      { guest: null, tone: null, text: SPREAD_TEXT[spread].opens }, ...once.map(beat),
      ...happened.mended.map(({ a, b, by }) => pair('mended', a, b, by)), ...(happened.friends ? [pair('friends', ...happened.friends)] : []), ...(happened.quarrel ? [pair('quarrel', ...happened.quarrel)] : []),
      { guest: null, tone: null, text: turnAbout(WORDS.close, season) },
    ],
  };
}

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
/** What is wrong with a saved one, or null. */
export function checkFeast(v: unknown): string | null {
  if (!isRecord(v)) return 'not an object';
  const food = (s: unknown): boolean => typeof s === 'string' && Object.keys(SPREADS).includes(s);
  if (v.spread !== null && !food(v.spread)) return 'no such food';
  if (!Array.isArray(v.seats) || v.seats.length !== FEAST.chairs || !v.seats.every((s) => s === null || typeof s === 'string')) return 'the chairs are wrong';
  const l = v.last;
  return l === null || (isRecord(l) && food(l.spread) && ['season', 'week', 'seated', 'happy', 'cross', 'renown'].every((k) => Number.isInteger(l[k])) && Array.isArray(l.beats) && l.beats.every((b) => isRecord(b) && typeof b.text === 'string')) ? null : 'the last one makes no sense';
}
