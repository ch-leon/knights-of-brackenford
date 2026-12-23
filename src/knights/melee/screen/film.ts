// src/knights/melee/screen/film.ts — one beat as a film: where everybody is at any moment.
//
// The rules have already decided the beat. This turns it into positions and frames, all as plain
// functions of time, so a replay is the same film run again. World units are art pixels: x runs right
// from the middle of the field, and y is how near the front of the picture somebody stands.
import { CLIPS, FALL_FRAMES, type State } from '../../../art/knights';
import { MELEE_TUNING as T, standing, type Beat, type Blow, type Man, type Melee, type Side } from '..';
import { clipFrame } from '../../joust/script';

/** The two banner poles, either side of the middle. */
export const POLE = { x: 236, y: 16 } as const;
export const FIELD = { half: 284, back: -56, front: 66 } as const;
const GET_UP = 420, RUN = 720, GAP = 85, SETTLE = 260;
/** From the start of a slash to the blade arriving, and from an arrow leaving to it landing. */
const STRIKE = CLIPS.slash.hold.slice(0, 4).reduce((a, b) => a + b, 0), SLASH = CLIPS.slash.hold.reduce((a, b) => a + b, 0);
const LOOSE = 150, FLIGHT = 380, TOPPLE = 300, FLINCH = 220;

export const facing = (side: Side): 1 | -1 => (side === 'left' ? 1 : -1);
export interface Spot { x: number; y: number }

/** Where somebody stands. Each has their own place in the line, so nobody shuffles when a friend falls. */
export function spotFor(men: readonly Man[], man: Man): Spot {
  const i = men.filter((k) => k.side === man.side).indexOf(man), dir = facing(man.side), odd = i % 2;
  if (man.at === 'front') return { x: -dir * (25 + odd * 15), y: 14 + i * 16 };
  if (man.at === 'flank') return { x: -dir * (24 + i * 17), y: FIELD.back + i * 5 };
  if (man.at === man.side) return { x: -dir * (POLE.x - 32 - odd * 17), y: -20 + i * 23 };
  // Raiders stop at the guards, or go right up to the pole if there are none. One who fell to a guard lies where they fell.
  const guarded = man.wind <= 0 || standing(men).some((k) => k.side !== man.side && k.at === man.at);
  return { x: dir * (POLE.x - (guarded ? 82 + odd * 14 : 22 + odd * 16)), y: (guarded ? -20 : -14) + i * (guarded ? 23 : 18) };
}

export interface Hit { at: number; start: number; blow: Blow; /** Nobody was left standing to feel it. */ late: boolean }
export interface Film {
  before: Melee;
  after: Melee;
  beat: Beat;
  /** Everyone once they are up and have moved, but before anyone swings. */
  mid: readonly Man[];
  runFrom: number;
  swingFrom: number;
  hits: readonly Hit[];
  /** When those who get up on their own do it. */
  windsAt: number;
  /** When the crowd has seen enough for the caller to say what happened. */
  toldAt: number;
  length: number;
}

export function filmFor(before: Melee, after: Melee): Film {
  const beat = after.beats[after.beats.length - 1];
  if (!beat) throw new Error('No beat to film');
  const mid = before.men.map((k, i) => {
    const rise = beat.rises.find((r) => r.id === k.who.id), move = beat.moves.find((x) => x.id === k.who.id);
    const at = move ? move.to : rise ? k.side : k.at, wind = rise ? k.full * (rise.why === 'shout' ? T.shout.up.wind : T.cleric.wind) : k.wind;
    return { ...k, at, wind, wild: after.men[i]!.wild };
  });
  const runFrom = beat.rises.length ? GET_UP : 0, swingFrom = runFrom + (beat.moves.length || beat.rises.length || beat.number === 1 ? RUN : 120), gone = new Set<string>();
  const hits = beat.blows.map((blow, i): Hit => {
    const start = swingFrom + i * GAP, late = gone.has(blow.on);
    if (blow.floored) gone.add(blow.on);
    return { start, at: start + (blow.kind === 'arrow' ? LOOSE + FLIGHT : STRIKE), blow, late };
  });
  const windsAt = Math.max(swingFrom, ...hits.map((x) => x.at)) + TOPPLE + 160, end = Math.max(swingFrom + 300, ...hits.map((x) => x.start + SLASH));
  return { before, after, beat, mid, runFrom, swingFrom, hits, windsAt, toldAt: Math.max(swingFrom, ...hits.map((x) => x.at)) + 120, length: Math.max(end, beat.winds.length ? windsAt + GET_UP : 0) + SETTLE + (after.verdict ? 900 : 0) };
}

export interface ManAt extends Spot {
  man: Man;
  dir: 1 | -1;
  state: State;
  frame: number;
  /** On the floor, or on the way there: the frame of the fall, and how high the middle of them is. */
  down: { frame: number; height: number } | null;
  /** What is left in them, 0 to 1. */
  wind: number;
  running: boolean;
}

const smooth = (p: number): number => { const t = Math.min(1, Math.max(0, p)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, p: number): number => a + (b - a) * p;
const LYING = 12;
/** Flat out, with stars going round. */
const flat = (ms: number): NonNullable<ManAt['down']> => ({ frame: 6 + (Math.floor(Math.max(0, ms) / 130) % (FALL_FRAMES - 6)), height: LYING });

/** Everybody waiting: for the horn, or for a fight picked up part way. */
export function waitingAt(m: Melee, i: number, ms: number, spot: Spot = spotFor(m.men, m.men[i]!)): ManAt {
  const man = m.men[i]!;
  return { ...spot, man, dir: facing(man.side), state: 'idle', frame: clipFrame('idle', ms + i * 210), down: man.wind <= 0 ? flat(ms) : null, wind: man.wind / man.full, running: false };
}

export function manAt(f: Film, i: number, t: number): ManAt {
  const was = f.before.men[i]!, mid = f.mid[i]!, end = f.after.men[i]!, id = was.who.id, home = facing(was.side);
  const from = spotFor(f.before.men, was), to = spotFor(f.mid, mid), p = smooth((t - f.runFrom) / (f.swingFrom - f.runFrom));
  const at = { x: mix(from.x, to.x, p), y: mix(from.y, to.y, p) }, far = Math.hypot(to.x - from.x, to.y - from.y), running = far > 4 && t > f.runFrom && t < f.swingFrom;
  const idle = { state: 'idle' as State, frame: clipFrame('idle', t + i * 210) }, share = (wind: number): number => Math.max(0, wind) / was.full;
  const base = { ...at, man: end, dir: home, ...idle, down: null, wind: share(mid.wind), running: false };

  if (was.wind <= 0) {
    // Down at the start: they stay down, or somebody gets them up.
    if (mid.wind <= 0) return { ...base, ...from, down: flat(t), wind: 0 };
    if (t < f.runFrom) return t < GET_UP * 0.6 ? { ...base, ...from, down: { frame: t < GET_UP * 0.3 ? 6 : 3, height: LYING + (t / GET_UP) * 12 }, wind: 0 } : { ...base, ...from };
  }
  if (running) return { ...base, dir: Math.abs(to.x - from.x) < 3 ? home : to.x > from.x ? 1 : -1, state: 'walk', frame: clipFrame('walk', t * 1.7), running: true };

  const taken = f.hits.filter((x) => x.blow.on === id && x.blow.landed && !x.late && t >= x.at), last = taken[taken.length - 1], floored = taken.find((x) => x.blow.floored);
  const wind = share(mid.wind - taken.reduce((n, x) => n + x.blow.hurt, 0));
  if (floored) {
    const since = t - floored.at;
    if (end.wind > 0 && t >= f.windsAt + GET_UP * 0.6) return { ...base, wind: share(end.wind) };
    if (end.wind > 0 && t >= f.windsAt) return { ...base, down: { frame: 3, height: LYING + 8 }, wind: 0 };
    if (since < TOPPLE) { const q = since / TOPPLE; return { ...base, x: at.x - home * 14 * q, down: { frame: Math.min(3, 1 + Math.floor(q * 3)), height: mix(30, LYING, q * q) }, wind: 0 }; }
    // They slide back to their own spot over the rest of the beat, so the next one starts where this ends.
    return { ...base, x: at.x - home * 14 * (1 - smooth((since - TOPPLE) / 300)), down: flat(since - TOPPLE), wind: 0 };
  }
  const flinch = last && t - last.at < FLINCH ? -home * 5 * Math.sin((Math.PI * (t - last.at)) / FLINCH) : 0;
  const mine = f.hits.find((x) => x.blow.by === id);
  if (f.after.verdict?.winner === was.side && t > f.length - 900) return { ...base, state: 'cheer', frame: clipFrame('cheer', t - f.length + 900 + i * 90), wind };
  if (mine && mine.blow.kind === 'blow' && t >= mine.start && t < mine.start + SLASH) return { ...base, x: at.x + flinch, state: 'slash', frame: clipFrame('slash', t - mine.start), wind };
  return { ...base, x: at.x + flinch, wind };
}

/** Arrows in the air: how far each has got, 0 to 1. */
export function arrowsAt(f: Film, t: number): { blow: Blow; p: number }[] {
  return f.hits.filter((x) => x.blow.kind === 'arrow' && t >= x.at - FLIGHT && t < x.at).map((x) => ({ blow: x.blow, p: 1 - (x.at - t) / FLIGHT }));
}

/** How far out of the ground a side has got the other's banner by now. */
export function pullAt(f: Film, side: Side, t: number): number {
  return mix(f.before.pull[side], f.after.pull[side], smooth((t - f.swingFrom) / Math.min(700, f.length - f.swingFrom)));
}

export interface Shoutout extends Spot { text: string; age: number; loud: boolean; side: Side }
/** The words over people's heads. */
export function shoutoutsAt(f: Film, t: number): Shoutout[] {
  const out: Shoutout[] = [], say = (id: string, at: number, text: string, loud = false): void => {
    const age = (t - at) / 800, i = f.mid.findIndex((k) => k.who.id === id);
    if (age >= 0 && age < 1) out.push({ ...spotFor(f.mid, f.mid[i]!), text, age, loud, side: f.mid[i]!.side });
  };
  for (const x of f.hits) if (!x.late) { if (x.blow.floored) say(x.blow.on, x.at, 'Down!', true); else if (!x.blow.landed) say(x.blow.on, x.at, 'Miss'); }
  for (const r of f.beat.rises) say(r.id, GET_UP * 0.6, r.why === 'cleric' ? 'Blessed' : 'Up!', true);
  for (const r of f.beat.winds) say(r.id, f.windsAt + GET_UP * 0.6, 'Not done yet!', true);
  for (const id of f.beat.wild) say(id, f.windsAt, 'RAAAGH!', true);
  return out;
}
