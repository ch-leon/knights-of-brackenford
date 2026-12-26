// src/knights/homecoming/homecoming.ts — who rides out, who comes home from a competition or a quest, in what mood
// and with what, and the order they do it in. Pure: the drawing is in src/knights/ui/homecoming.ts.
import { inTown } from '../../art/knights/village/layout';
import { COMPETITION_NUMBERS, type CompetitionId, type CompetitionResult } from '../tourney';
import type { Expedition, News, RewardItem } from '../quests';
import { ANY_WIN, LOSSES, OFF_QUESTING, OFF_TO, PRIZE_OF, QUEST_CARGO, QUEST_LOSSES, QUEST_WINS, WINS, type Cargo } from './content';

export interface Homecoming {
  mood: 'won' | 'lost' | 'out';
  /** Your knights, best first. */
  knights: readonly string[];
  /** What is on the cart, if there is a cart. */
  cargo: Cargo | null;
  /** Goes after their names. */
  words: string;
}

/** Null for the middling results: they just slip in by the back door. */
export function homecomingOf(id: CompetitionId, r: Pick<CompetitionResult, 'week' | 'crowns' | 'renown' | 'finishes'>): Homecoming | null {
  const best = r.finishes[0], { shape, asHouse } = COMPETITION_NUMBERS[id];
  if (!best) return null;
  if (best.place === 1) {
    // In a knockout only the winner parades. A house that won together comes home together.
    return { mood: 'won', knights: r.finishes.filter((f) => f.place === 1).map((f) => f.knightId), cargo: PRIZE_OF[id] ?? (r.crowns > 0 ? 'chest' : null), words: WINS[id] ?? ANY_WIN };
  }
  const beaten = shape === 'duel' || shape === 'house' || asHouse === true || (r.crowns === 0 && r.renown === 0);
  return beaten ? { mood: 'lost', knights: r.finishes.map((f) => f.knightId), cargo: null, words: LOSSES[r.week % LOSSES.length]! } : null;
}

const CARGO_FOR: Partial<Readonly<Record<RewardItem['kind'], (typeof QUEST_CARGO)[number]>>> = { knight: 'luggage', land: 'turf', patron: 'scroll', gear: 'gear', coins: 'chest' };

/** Coming home from a quest. The cart carries the best of what it paid. */
export function questHomecoming(n: Pick<Extract<News, { kind: 'returned' }>, 'party' | 'success' | 'reward'>, week: number): Homecoming {
  const knights = n.party.map((k) => k.id);
  if (!n.success) return { mood: 'lost', knights, cargo: null, words: QUEST_LOSSES[week % QUEST_LOSSES.length]! };
  const got = n.reward.map((r) => CARGO_FOR[r.kind]), cargo = QUEST_CARGO.find((c) => got.includes(c)) ?? null;
  return { mood: 'won', knights, cargo, words: QUEST_WINS[cargo ?? 'nothing'] };
}

/** Riding out for a competition by this name. */
export const offTo = (title: string, knights: readonly string[]): Homecoming => ({ mood: 'out', knights, cargo: null, words: OFF_TO.replace('{title}', title.replace(/^The /, 'the ')) });
/** Riding out on a quest. */
export function offQuesting({ party, leftWeek, backWeek }: Pick<Expedition, 'party' | 'leftWeek' | 'backWeek'>): Homecoming {
  const n = backWeek - leftWeek;
  return { mood: 'out', knights: party.map((k) => k.id), cargo: null, words: OFF_QUESTING[leftWeek % OFF_QUESTING.length]!.replace('{weeks}', n === 1 ? '1 week' : `${n} weeks`) };
}

// ── The procession ─────────────────────────────────────────────────────────

export interface Marcher {
  kind: 'rider' | 'walker' | 'horse' | 'cart' | 'hen';
  /** Which knight they are, or belong to. */
  n: number;
  gx: number; gy: number; right: boolean;
  moving: boolean;
  /** Milliseconds they have been cheering in the square, or null. */
  cheering: number | null;
}
export interface Procession { marchers: Marcher[]; /** Everybody is in the square. */ gathered: boolean; done: boolean }

type Point = readonly [number, number];
/** A spot in the town, counted from the town's own corner. */
const town = (x: number, y: number): Point => { const { gx, gy } = inTown({ gx: x, gy: y }); return [gx, gy]; };
/** Up the south road from off the map, to the square. */
export const ROAD_HOME: readonly Point[] = [town(8.5, 25.8), town(8.5, 6.4)];
/** Tiles of that road beyond the town. A phone can't see down there, so on one the ride starts from the town's end of it. */
export const BEYOND = 9;
/** Where riders pull up, the winner in the middle, and where the cart does. */
export const SQUARE: readonly Point[] = [town(8.9, 5.1), town(10.2, 5.1), town(7.6, 5.1), town(9.55, 4.4)];
export const CART_STOP: Point = town(8.6, 6.3);
/** The keep's door. */
export const GATE: Point = town(9, 4.1);

/** From the keep's door, across the square and away down the south road. */
export const ROAD_OUT: readonly Point[] = [GATE, town(8.9, 5.1), town(8.5, 6.4), town(8.5, 25.8)];

export const MARCH = {
  /** Tiles a second. */
  won: 3, lost: 2.1, out: 4,
  /** Tiles between one and the next. */
  gap: 1.5,
  /** The most who are shown walking home. Four with four horses would take all evening. */
  walkers: 3,
  cheerMs: 2400,
  /** Between one rider and the next going in. */
  inMs: 260,
  /** How long they stand in the square when the phone asks for less motion. */
  stillMs: 3600,
} as const;

const far = (a: Point, b: Point): number => Math.hypot(b[0] - a[0], b[1] - a[1]);
const long = (route: readonly Point[]): number => route.slice(1).reduce((n, p, i) => n + far(route[i]!, p), 0);
/** A place so many tiles along, and which way that leg faces on screen. */
function along(route: readonly Point[], tiles: number): { gx: number; gy: number; right: boolean } {
  let left = Math.max(0, tiles);
  for (let i = 1; ; i++) {
    const a = route[i - 1]!, b = route[i]!, leg = far(a, b), last = i === route.length - 1;
    if (left <= leg || last) { const k = Math.min(1, left / leg); return { gx: a[0] + (b[0] - a[0]) * k, gy: a[1] + (b[1] - a[1]) * k, right: b[0] - a[0] > b[1] - a[1] }; }
    left -= leg;
  }
}

/** The beaten, stood in a row across the square. */
const lineUp = (k: number): { gx: number; gy: number } => inTown({ gx: 9.9 - k * 0.8, gy: 5.1 });
/** How long the part of the road beyond the town takes, for a ride that starts at the town's end of it. */
export const headStart = (mood: Homecoming['mood']): number => (mood === 'out' ? 0 : (BEYOND / MARCH[mood]) * 1000);

/** Everyone in the procession `ms` after it set off. `still` skips the marching and has them stand in the square. */
export function processionAt(h: Pick<Homecoming, 'mood' | 'cargo'> & { knights: { length: number } }, ms: number, still = false): Procession {
  const n = Math.min(h.knights.length, h.mood === 'lost' ? MARCH.walkers : SQUARE.length), marchers: Marcher[] = [];
  if (h.mood === 'out') {
    if (still) return { marchers, gathered: false, done: true };
    const end = long(ROAD_OUT);
    let done = true;
    for (let i = 0; i < n; i++) {
      const at = (ms / 1000) * MARCH.out - i * MARCH.gap;
      if (at < end) { done = false; if (at > 0) marchers.push({ kind: 'rider', n: i, ...along(ROAD_OUT, at), moving: true, cheering: null }); }
    }
    return { marchers, gathered: false, done };
  }
  if (h.mood === 'lost') {
    const order = [...Array.from({ length: n }, (_, i) => [['walker', i], ['horse', i]] as const).flat(), ['hen', 0] as const];
    if (still) return { marchers: order.map(([kind, i], k) => ({ kind, n: i, ...lineUp(k), right: true, moving: false, cheering: null })), gathered: true, done: ms >= MARCH.stillMs };
    const route = [...ROAD_HOME, GATE], end = long(route);
    let back = 0, done = true;
    for (const [kind, i] of order) {
      const at = (ms / 1000) * MARCH.lost - back;
      back += kind === 'walker' ? 0.85 : MARCH.gap;
      if (at < end) { done = false; if (at > 0) marchers.push({ kind, n: i, ...along(route, at), moving: true, cheering: null }); }
    }
    return { marchers, gathered: false, done };
  }
  const order: { kind: 'rider' | 'cart'; n: number; stop: Point }[] = [...Array.from({ length: n }, (_, i) => ({ kind: 'rider' as const, n: i, stop: SQUARE[i]! })), ...(h.cargo ? [{ kind: 'cart' as const, n: 0, stop: CART_STOP }] : [])];
  if (still) return { marchers: order.map(({ kind, n: i, stop }) => ({ kind, n: i, gx: stop[0], gy: stop[1], right: true, moving: false, cheering: null })), gathered: true, done: ms >= MARCH.stillMs };
  const there = order.map((o, i) => ((long([...ROAD_HOME, o.stop]) + i * MARCH.gap) / MARCH.won) * 1000), all = Math.max(...there);
  let done = true;
  order.forEach((o, i) => {
    const leaves = all + MARCH.cheerMs + i * MARCH.inMs, who = { kind: o.kind, n: o.n };
    if (ms < there[i]!) {
      done = false;
      const at = (ms / 1000) * MARCH.won - i * MARCH.gap;
      if (at > 0) marchers.push({ ...who, ...along([...ROAD_HOME, o.stop], at), moving: true, cheering: null });
    } else if (ms < leaves) {
      done = false; marchers.push({ ...who, gx: o.stop[0], gy: o.stop[1], right: true, moving: false, cheering: ms - there[i]! });
    } else {
      const at = ((ms - leaves) / 1000) * MARCH.won, route = [o.stop, GATE];
      if (at < long(route)) { done = false; marchers.push({ ...who, ...along(route, at), moving: true, cheering: null }); }
    }
  });
  return { marchers, gathered: ms >= all && ms < all + MARCH.cheerMs, done };
}

/** Only people close to the head of the procession notice it. The approach,
 * response and recovery follow the distance travelled, even at a slow frame rate. */
export function reactionAt(mood: Homecoming['mood'], lead: Marcher | undefined, gx: number, gy: number) {
  if (!lead || mood === 'out' || lead.gy < SQUARE[0]![1]) return null;
  const dx = lead.gx - gx, dy = lead.gy - gy;
  if (Math.hypot(dx, dy) > 2.4 || dy < -1.6) return null;
  const right = dx > dy;
  if (lead.moving && (dy > 1.15 || dy < -1.05)) return { right, act: 'idle' as const, frame: 0 };
  const act = mood === 'won' ? 'cheer' as const : 'wince' as const;
  const frame = lead.moving ? Math.min(3, Math.floor((1.15 - dy) / 0.55)) : Math.floor((lead.cheering ?? 0) / 130) % 4;
  return { right, act, frame };
}
