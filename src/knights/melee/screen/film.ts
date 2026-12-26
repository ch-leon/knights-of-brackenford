// src/knights/melee/screen/film.ts — one beat as a film: where everybody is at any moment.
//
// The rules have already decided the beat. This turns it into positions and frames, all as plain
// functions of time, so a replay is the same film run again. World units are art pixels: x runs right
// from the middle of the field, and y is how near the front of the picture somebody stands.
import { CLIPS, DRAWN, FALL_FRAMES, type ArcherSpec, type State } from '../../../art/knights';
import { PULL } from '../../../art/knights/archer';
import type { Vec } from '../../../art/knights/brush';
import { MELEE_TUNING as T, standing, type Beat, type Blow, type Man, type Melee, type Side } from '..';
import { clipFrame } from '../../joust/script';

/** The two banner poles, either side of the middle. */
export const POLE = { x: 236, y: 16 } as const;
export const FIELD = { half: 284, back: -56, front: 66 } as const;
const GET_UP = 420, RUN = 720, GAP = 85, SETTLE = 260;
/** From the start of a slash to the blade arriving, and from an arrow leaving to it landing. */
const STRIKE = CLIPS.slash.hold.slice(0, 4).reduce((a, b) => a + b, 0), SLASH = CLIPS.slash.hold.reduce((a, b) => a + b, 0);
export const FLIGHT = 380;
const LOOSE = 150, TOPPLE = 300, FLINCH = 220;

export const facing = (side: Side): 1 | -1 => (side === 'left' ? 1 : -1);
export interface Spot { x: number; y: number }

/** Where somebody stands. Each has their own place in the line, so nobody shuffles when a friend falls. */
export function spotFor(men: readonly Man[], man: Man): Spot {
  const i = men.filter((k) => k.side === man.side).indexOf(man), dir = facing(man.side), odd = i % 2;
  // Leave a full head between neighbours. Count the original posts so a gap stays open if
  // someone runs off or falls. At a banner both ranks face in towards the fight.
  if (man.at === 'front' || man.at === 'flank') {
    const rank = men.filter((k) => k.side === man.side && k.post === man.post).indexOf(man);
    return { x: -dir * (31 + rank * 37), y: (man.at === 'front' ? 35 : -37) + rank * 8 };
  }
  const y = (i < 2 ? -23 : 46) + 8 * odd;
  if (man.at === man.side) return { x: -dir * (184 + odd * 37), y };
  const guarded = man.wind <= 0 || standing(men).some((k) => k.side !== man.side && k.at === man.at);
  return { x: dir * ((guarded ? 140 : POLE.x - 23) - odd * 37), y };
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
  steps: ReadonlyMap<string, readonly Step[]>;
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
  return { before, after, beat, mid, runFrom, swingFrom, hits, steps: exchanges(mid, hits), windsAt, toldAt: Math.max(swingFrom, ...hits.map((x) => x.at)) + 120, length: Math.max(end, beat.winds.length ? windsAt + GET_UP : 0) + SETTLE + (after.verdict ? 900 : 0) };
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
  bow?: Omit<ArcherSpec, 'house'>;
  jolted?: boolean;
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

interface Step extends Spot { at: number }

/** At a given line the next pair steps in, with the others a shoulder-width apart behind.
 * Do this once per beat. Four raiders striking the same guard mustn't all occupy one spot. */
function exchanges(mid: readonly Man[], hits: readonly Hit[]): Map<string, Step[]> {
  const paths = new Map<string, Step[]>();
  for (const man of mid) {
    const line = mid.filter((k) => k.at === man.at && k.side === man.side && k.wind > 0);
    if (line[0] !== man) continue;
    const pathsHere = line.map((k) => {
      const steps: Step[] = [];
      paths.set(k.who.id, steps);
      return steps;
    });
    const dir = facing(man.side);
    for (const { blow, at, late } of hits) {
      if (blow.kind !== 'blow') continue;
      const leader = line.findIndex((k) => k.who.id === blow.by || (!late && k.who.id === blow.on));
      if (leader < 0) continue;
      pathsHere.forEach((path, i) => {
        const rank = i === leader ? 0 : i < leader ? i + 1 : i;
        if (man.at === 'front' || man.at === 'flank') {
          const y = (man.at === 'front' ? 42 : -30) + (rank % 2) * 9;
          path.push({ at, x: -dir * (21 + rank * 36), y });
        } else {
          const pole = man.at === 'left' ? -162 : 162;
          path.push({ at, x: pole - dir * (21 + Math.ceil(rank / 2) * 36), y: rank === 1 ? -28 : rank === 2 ? 51 : 12 });
        }
      });
    }
  }
  return paths;
}

/** Plant before the blade arrives, then release the stance after the follow-through. */
function exchange(path: readonly Step[], spot: Spot, t: number): Spot {
  if (!path.length) return spot;
  const last = path[path.length - 1]!;
  if (t >= last.at) {
    const p = smooth((t - last.at - 55) / 265);
    return { x: mix(last.x, spot.x, p), y: mix(last.y, spot.y, p) };
  }
  const i = path.findIndex((s) => s.at > t), to = path[i]!, from = path[i - 1];
  const start = Math.max(from?.at ?? 0, to.at - 305), ms = to.at - start;
  const p = ms <= 2 * GAP ? Math.max(0, (t - start) / ms) : smooth((t - start) / (ms - 45));
  const x = from?.x ?? spot.x, y = from?.y ?? spot.y;
  // When changing places, one passes in front and the other behind.
  const pass = from && from.x !== to.x ? Math.sin(Math.PI * p) * 13 * Math.sign(to.x - x) : 0;
  return { x: mix(x, to.x, p), y: mix(y, to.y, p) + pass };
}
/** A guard only takes up a bow when their recorded blow is an arrow. */
function guardBow(f: Film, hit: Hit, from: Spot, t: number): NonNullable<ManAt['bow']> {
  const to = spotFor(f.mid, f.mid.find((k) => k.who.id === hit.blow.on)!);
  const aim = Math.round(Math.atan2(from.y - to.y + 66, Math.abs(to.x - from.x)) * 180 / Math.PI);
  const since = t - hit.start - LOOSE;
  if (since < 0) return { aim, action: 'draw', draw: Math.round(DRAWN * Math.min(1, Math.max(0, since + LOOSE) / 105)), nocked: true };
  if (since < 80) return { aim, action: 'loose', draw: DRAWN - snapAt(since), nocked: false };
  return { aim, action: 'follow', draw: 0, nocked: false };
}
const SNAP = 48;
const snapAt = (ms: number): number => Math.round(DRAWN * Math.min(1, ms / SNAP));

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
  const feet = exchange(f.steps.get(id) ?? [], at, floored?.at ?? t);
  const wind = share(mid.wind - taken.reduce((n, x) => n + x.blow.hurt, 0));
  if (floored) {
    const since = t - floored.at;
    if (end.wind > 0 && t >= f.windsAt + GET_UP * 0.6) return { ...base, wind: share(end.wind) };
    if (end.wind > 0 && t >= f.windsAt) return { ...base, down: { frame: 3, height: LYING + 8 }, wind: 0 };
    if (since < TOPPLE) { const q = since / TOPPLE; return { ...base, ...feet, x: feet.x - home * 14 * q, down: { frame: Math.min(3, 1 + Math.floor(q * 3)), height: mix(30, LYING, q * q) }, wind: 0 }; }
    // They slide back to their own spot over the rest of the beat, so the next one starts where this ends.
    const slide = smooth((since - TOPPLE) / 160);
    return { ...base, x: mix(feet.x - home * 14, at.x, slide), y: mix(feet.y, at.y, slide), down: flat(since - TOPPLE), wind: 0 };
  }
  const since = last ? t - last.at : Infinity;
  const force = last ? Math.min(12, 4 + 16 * last.blow.hurt / was.full) : 0;
  const kick = since < FLINCH ? force * Math.sin(Math.PI * Math.sqrt(since / FLINCH)) : 0;
  const mine = f.hits.find((x) => x.blow.by === id);
  if (f.after.verdict?.winner === was.side && t > f.length - 900) return { ...base, state: 'cheer', frame: clipFrame('cheer', t - f.length + 900 + i * 90), wind };
  const fighter = { ...base, ...feet, x: feet.x - home * kick, jolted: since < 90, wind };
  if (mine?.blow.kind === 'arrow' && t >= f.swingFrom && t < mine.at + 100) return { ...fighter, bow: guardBow(f, mine, feet, t) };
  if (mine?.blow.kind === 'blow' && t >= mine.start && t < mine.start + SLASH) {
    const frame = clipFrame('slash', t - mine.start);
    // A blade that meets resistance holds for one more instant. Recover on the original clock.
    const caught = mine.blow.landed && !mine.late && frame === 5 && t < mine.at + 80;
    return { ...fighter, state: 'slash', frame: caught ? 4 : frame, jolted: fighter.jolted && !(frame === 3 || frame === 4 || caught) };
  }
  return fighter;
}

/** A fixed start and end keep a shot in flight independent of subsequent recoil. */
export function arrowAt(f: Film, hit: Hit, t: number, tip: Vec) {
  const since = t - (hit.at - FLIGHT);
  if (hit.blow.kind !== 'arrow' || since < 0 || t >= hit.at) return null;
  const from = manAt(f, f.mid.findIndex((k) => k.who.id === hit.blow.by), hit.at - FLIGHT);
  const angle = -from.bow!.aim * Math.PI / 180, reach = PULL * snapAt(since) / DRAWN;
  const x = from.x + from.dir * (tip[0] + reach * Math.cos(angle)), y = from.y + tip[1] + reach * Math.sin(angle);
  if (since <= SNAP) return { x, y, angle, dir: from.dir };
  const to = manAt(f, f.mid.findIndex((k) => k.who.id === hit.blow.on), hit.at);
  const miss = !hit.blow.landed || hit.late, p = (since - SNAP) / (FLIGHT - SNAP);
  const dx = (to.x - x) * from.dir + (miss ? 32 : -10), dy = to.y - y - (miss ? 77 : 30);
  const lift = 64, tangent = Math.atan2(dy - lift * (1 - 2 * p), dx);
  return { x: x + dx * from.dir * p, y: y + dy * p - lift * p * (1 - p), angle: mix(angle, tangent, Math.min(1, p * 5)), dir: from.dir };
}

/** How far out of the ground a side has got the other's banner by now. */
export function pullAt(f: Film, side: Side, t: number): number {
  return mix(f.before.pull[side], f.after.pull[side], smooth((t - f.swingFrom) / Math.min(700, f.length - f.swingFrom)));
}

export interface Shoutout { id: string; text: string; age: number; loud: boolean }
/** Keep only the latest reaction over each head. A new hit clears an earlier miss. */
export function shoutoutsAt(f: Film, t: number): Shoutout[] {
  const out = new Map<string, Shoutout>(), say = (id: string, at: number, text: string, loud = false): void => {
    const age = (t - at) / 800;
    if (age >= 0 && age < 1) out.set(id, { id, text, age, loud });
  };
  for (const r of f.beat.rises) say(r.id, GET_UP * 0.6, r.why === 'cleric' ? 'Blessed' : 'Up!', true);
  for (const { blow, late, at } of f.hits) {
    if (late || t < at) continue;
    if (blow.floored) say(blow.on, at, 'Down!', true);
    else if (!blow.landed) say(blow.on, at, 'Miss');
    else out.delete(blow.on);
  }
  for (const id of f.beat.wild) say(id, f.windsAt, 'RAAAGH!', true);
  for (const r of f.beat.winds) say(r.id, f.windsAt + GET_UP * 0.6, 'Not done yet!', true);
  return [...out.values()];
}
