// src/knights/homecoming/homecoming.ts — who comes home from a finished competition, in what mood and with what,
// and the order they do it in. Pure: the drawing is in src/knights/ui/homecoming.ts.
import { COMPETITION_NUMBERS, type CompetitionId, type CompetitionResult } from '../tourney';
import { ANY_WIN, LOSSES, PRIZE_OF, WINS, type KeepsakeId } from './content';

export interface Homecoming {
  mood: 'won' | 'lost';
  /** Your knights, best first. */
  knights: readonly string[];
  /** What is on the cart, if there is a cart. */
  cargo: KeepsakeId | 'chest' | null;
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
/** Up the south road from off the map, to the square. */
export const ROAD_HOME: readonly Point[] = [[8.5, 16.8], [8.5, 6.4]];
/** Where riders pull up, the winner in the middle, and where the cart does. */
export const SQUARE: readonly Point[] = [[8.9, 5.1], [10.2, 5.1], [7.6, 5.1], [9.55, 4.4]];
export const CART_STOP: Point = [8.6, 6.3];
/** The keep's door. */
export const GATE: Point = [9, 4.1];

export const MARCH = {
  /** Tiles a second. */
  won: 3, lost: 2.1,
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

/** Everyone in the procession `ms` after it set off. `still` skips the marching and has them stand in the square. */
export function processionAt(h: Pick<Homecoming, 'mood' | 'cargo'> & { knights: { length: number } }, ms: number, still = false): Procession {
  const n = Math.min(h.knights.length, h.mood === 'lost' ? MARCH.walkers : SQUARE.length), marchers: Marcher[] = [];
  if (h.mood === 'lost') {
    const order = [...Array.from({ length: n }, (_, i) => [['walker', i], ['horse', i]] as const).flat(), ['hen', 0] as const];
    if (still) return { marchers: order.map(([kind, i], k) => ({ kind, n: i, gx: 9.9 - k * 0.8, gy: 5.1, right: true, moving: false, cheering: null })), gathered: true, done: ms >= MARCH.stillMs };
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
