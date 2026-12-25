// src/knights/siege/screen/film.ts — one beat as a film: where everybody is at any moment.
//
// The rules have already decided the beat. This turns it into positions and frames, all as plain
// functions of time, so a replay is the same film run again. World units are art pixels: x runs right
// from the middle, y is how near the front of the picture somebody stands, and h is how far off the ground.
import { CLIPS, DRAWN, FALL_FRAMES, type State } from '../../../art/knights';
import { clipFrame } from '../../joust/script';
import { going, missileFor, type Beat, type Blow, type Camp, type Man, type Missile, type Siege } from '..';

export const FIELD = { half: 284, back: -56, front: 58 } as const;
/** The castle: a wooden platform on legs, with the gate on its left side and nothing at all on its right. */
export const CASTLE = { left: 24, right: 124, back: -22, front: 26, tall: 76 } as const;
export const POLE = { x: 244, y: 2, tall: 92 } as const;
export const LADDER = { x: -22, y: 40, top: 26, rungs: 13 } as const;
/** The nose of the ram when it is resting, and how long it is. */
export const RAM = { x: 4, y: 6, long: 92, height: 24 } as const;

const FETCH = 950, RUN = 950, CLIMB = 1700, GAP = 85, SETTLE = 260, TOPPLE = 300, FLINCH = 220, CHEER = 900;
const STRIKE = CLIPS.slash.hold.slice(0, 4).reduce((a, b) => a + b, 0), SLASH = CLIPS.slash.hold.reduce((a, b) => a + b, 0);
/** Drawing a bow, winding up a cabbage, and how long either is in the air. */
const DRAW = 420, FLIGHT = 430;
/** The ram goes back, then in. A shout to heave gets two. */
export const KNOCK = { back: 320, swing: 480, every: 620 } as const;

export const facing = (camp: Camp): 1 | -1 => (camp === 'storm' ? 1 : -1);
export interface Spot { x: number; y: number; h: number }
const spot = (x: number, y: number, h = 0): Spot => ({ x, y, h });

/** Where somebody stands. Each has their own place, so nobody shuffles when a friend sits down. */
export function spotFor(men: readonly Man[], man: Man): Spot {
  const i = men.filter((k) => k.camp === man.camp).findIndex((k) => k.who.id === man.who.id), odd = i % 2;
  switch (man.at) {
    case 'mound': return spot(-240 + odd * 30, -44 + i * 17);
    case 'camp': return spot(-158 + odd * 22, 34 + i * 5);
    case 'door': {
      // In pairs along the log, one each side of it.
      const n = men.filter((k) => k.camp === 'storm' && k.job === 'ram').findIndex((k) => k.who.id === man.who.id);
      return spot(RAM.x - [27, 76, 87, 44, 57][n]!, n % 2 ? RAM.y + 12 : RAM.y - 15);
    }
    case 'ladder': return spot(LADDER.x - 26 - i * 17, LADDER.y + 14 - i * 3);
    case 'wall': return spot(36 + i * 19, 2 + ((i * 2) % 5) * 4, CASTLE.tall);
    case 'gate': return spot(48 + i * 14, 12 + ((i * 2) % 5) * 3);
    case 'yard': return man.camp === 'hold' ? spot(196 + odd * 16, -36 + i * 21) : spot(154 + odd * 12, -36 + i * 21);
    case 'pole': return spot(POLE.x - 22 + (i % 3) * 20, POLE.y - 14 + i * 9);
  }
}

/** The way round, or through, or over. */
function wayTo(from: Spot, to: Spot, move: { from: Man['at']; to: Man['at'] } | undefined): Spot[] {
  const deck = CASTLE.tall, edge = spot(CASTLE.right - 4, CASTLE.front - 8, deck);
  if (!move) return [from, to];
  // A ladder party entering an already open gate walks through like the ram crew.
  if (move.to === 'yard' && (move.from === 'mound' || move.from === 'door' || move.from === 'ladder')) return [from, spot(CASTLE.left - 14, 14), spot(CASTLE.right, 16), to];
  if (move.from === 'gate' && move.to === 'yard') return [from, spot(CASTLE.right, 16), to];
  if (move.from === 'wall' && move.to === 'yard') return [from, edge, spot(CASTLE.right + 12, CASTLE.front - 4), to];
  if (move.to === 'wall') return [from, spot(CASTLE.right + 12, CASTLE.front - 4), edge, to];
  return [from, to];
}
const gap = (a: Spot, b: Spot): number => Math.hypot(b.x - a.x, b.y - a.y, b.h - a.h);
function along(way: readonly Spot[], p: number): Spot & { dx: number } {
  let left = p * way.slice(1).reduce((n, s, i) => n + gap(way[i]!, s), 0);
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1]!, b = way[i]!, d = gap(a, b);
    if (left <= d || i === way.length - 1) { const q = d ? Math.min(1, left / d) : 1; return { x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q, h: a.h + (b.h - a.h) * q, dx: b.x - a.x }; }
    left -= d;
  }
  return { ...way[0]!, dx: 0 };
}

export interface Hit { at: number; start: number; blow: Blow; /** Nobody was left standing to feel it. */ late: boolean; missile: Missile | null }
export interface Film {
  before: Siege;
  after: Siege;
  beat: Beat;
  /** Everyone once the sponge has been round and they have moved, but before anything is thrown. */
  mid: readonly Man[];
  runFrom: number;
  swingFrom: number;
  hits: readonly Hit[];
  /** When the ram lands. Empty if nobody swung it. */
  knocks: readonly number[];
  toldAt: number;
  length: number;
}

export function filmFor(before: Siege, after: Siege): Film {
  const beat = after.beats[after.beats.length - 1];
  if (!beat) throw new Error('No beat to film');
  const mid = before.men.map((k): Man => {
    const mend = beat.mends.find((m) => m.on === k.who.id), move = beat.moves.find((m) => m.id === k.who.id);
    return { ...k, at: move ? move.to : k.at, wind: mend ? mend.wind : k.wind };
  });
  const tried = [...beat.slips, ...beat.blows.filter((b) => b.kind === 'shove').map((b) => b.on)], climbs = tried.length > 0 || beat.moves.some((m) => (m.from === 'ladder' && m.to === 'yard' && before.gate < 1) || m.to === 'wall' || m.from === 'wall');
  const shuffles = before.men.some((k, i) => k.wind > 0 && gap(spotFor(before.men, k), spotFor(mid, mid[i]!)) > 4);
  const runFrom = beat.mends.length ? FETCH : 0, swingFrom = runFrom + (climbs ? CLIMB : beat.moves.length || shuffles ? RUN : 120), gone = new Set<string>();
  let n = 0;
  const hits = beat.blows.map((blow, i): Hit => {
    // The ladder goes over while they are on it. Everything else waits for them to get there.
    const start = blow.kind === 'shove' ? runFrom + CLIMB * 0.5 : swingFrom + n++ * GAP, late = gone.has(blow.on);
    if (blow.floored) gone.add(blow.on);
    return { start, at: start + (blow.kind === 'shove' ? 0 : blow.kind === 'arrow' ? DRAW + FLIGHT : blow.kind === 'thrown' ? STRIKE + FLIGHT : STRIKE), blow, late, missile: blow.kind === 'thrown' ? missileFor(beat.number, i) : null };
  });
  // The rules resolve the volley simultaneously. If an arrow would floor
  // a thrower first, wind up earlier and keep the recorded impact time.
  for (const hit of hits) if (hit.missile) {
    const fall = hits.find((x) => x.blow.floored && x.blow.on === hit.blow.by);
    if (fall) hit.start = Math.min(hit.start, fall.at - STRIKE - GAP);
  }
  const knocks = beat.gate > before.gate ? Array.from({ length: beat.shout === 'heave' || before.heeding?.shout === 'heave' ? 2 : 1 }, (_, k) => swingFrom + KNOCK.swing + k * KNOCK.every) : [];
  const last = Math.max(swingFrom, ...hits.map((x) => x.at), ...knocks), toldAt = last + 120;
  return { before, after, beat, mid, runFrom, swingFrom, hits, knocks, toldAt, length: Math.max(swingFrom + 300, last + TOPPLE, ...hits.filter((x) => x.blow.kind === 'blow').map((x) => x.start + SLASH)) + SETTLE + (after.verdict ? CHEER : 0) };
}

/** Hands and feet in local art pixels, independent of the build wearing the pose. */
export type Work =
  | { kind: 'ram'; reach: number; back: boolean; brace: boolean }
  | { kind: 'climb'; rung: number }
  | { kind: 'throw'; frame: number; held: Missile | null }
  | { kind: 'push' | 'duck' };

export interface ManAt extends Spot {
  work?: Work;
  man: Man;
  dir: 1 | -1;
  state: State;
  frame: number;
  /** How far back the string is, for somebody with a bow, and whether there is an arrow on it. */
  bow: { draw: number; nocked: boolean } | null;
  /** On the floor, or on the way there: the frame of the fall, and how high the middle of them is. */
  down: { frame: number; height: number } | null;
  /** What is left in them, 0 to 1. */
  wind: number;
  running: boolean;
}

const smooth = (p: number): number => { const t = Math.min(1, Math.max(0, p)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, p: number): number => a + (b - a) * p;
const LYING = 12;
const flat = (ms: number): NonNullable<ManAt['down']> => ({ frame: 6 + (Math.floor(Math.max(0, ms) / 130) % (FALL_FRAMES - 6)), height: LYING });
const armed = (k: Man): boolean => k.camp === 'storm' && k.job === 'bow' && k.at === 'mound';

/** Everybody waiting: for the horn, or for a siege picked up part way. */
export function waitingAt(s: Siege, i: number, ms: number): ManAt {
  const man = s.men[i]!;
  return { ...spotFor(s.men, man), man, dir: facing(man.camp), state: 'idle', frame: clipFrame('idle', ms + i * 210), bow: armed(man) ? { draw: 0, nocked: true } : null, down: man.wind <= 0 ? flat(ms) : null, wind: man.wind / man.full, running: false };
}

export function manAt(f: Film, i: number, t: number): ManAt {
  const was = f.before.men[i]!, mid = f.mid[i]!, end = f.after.men[i]!, id = was.who.id, home = facing(was.camp), share = (wind: number): number => Math.max(0, wind) / was.full;
  const from = spotFor(f.before.men, was), to = spotFor(f.mid, mid), move = f.beat.moves.find((m) => m.id === id), mended = f.beat.mends.find((m) => m.on === id);
  const base = { ...to, man: end, dir: home, state: 'idle' as State, frame: clipFrame('idle', t + i * 210), bow: null, down: null, wind: share(mid.wind), running: false };
  if (was.wind <= 0) {
    if (mid.wind <= 0) return { ...base, ...from, down: flat(t), wind: 0 };
    if (t < FETCH * 0.55) return { ...base, ...from, down: t < FETCH * 0.45 ? flat(t) : { frame: 3, height: LYING + 8 }, wind: 0 };
  }
  if (mended && t < FETCH * 0.45) base.wind = share(was.wind);
  const sponge = f.beat.mends.find((m) => m.by === id);
  if (sponge && t < f.runFrom) {
    // There with the bucket, and back in time for whatever is thrown next.
    const k = f.before.men.findIndex((x) => x.who.id === sponge.on), them = spotFor(f.before.men, f.before.men[k]!), beside = k === i ? from : spot(them.x - 20 * facing('storm'), them.y + 4), there = t < FETCH * 0.4, p = there ? smooth(t / (FETCH * 0.4)) : smooth((t - FETCH * 0.6) / (FETCH * 0.4)), still = t >= FETCH * 0.4 && t < FETCH * 0.6;
    const x = there ? mix(from.x, beside.x, p) : mix(beside.x, from.x, p), y = there ? mix(from.y, beside.y, p) : mix(beside.y, from.y, p);
    return { ...base, x, y, h: 0, wind: share(was.wind), ...(still || k === i ? {} : { dir: (there ? beside.x - from.x : from.x - beside.x) >= 0 ? 1 as const : -1 as const, state: 'walk' as State, frame: clipFrame('walk', t * 1.9), running: true }) };
  }
  const shoved = f.hits.find((x) => x.blow.kind === 'shove' && x.blow.on === id);
  const failed = f.beat.slips.includes(id) || !!shoved;
  const crest = move?.from === 'ladder' && move.to === 'yard' && f.before.gate < 1;
  if ((failed || crest) && t >= f.runFrom && t < f.swingFrom) {
    const q = (t - f.runFrom) / CLIMB;
    const second = f.before.men.slice(0, i).some((k) => k.at === 'ladder' && k.wind > 0);
    const start = second ? 0.28 : 0.16, over = second ? 0.71 : 0.59;
    const walk = (path: Spot[], p: number): ManAt => {
      const { x, y, h, dx } = along(path, smooth(p));
      return { ...base, x, y, h, dir: dx < 0 ? -1 : 1, state: 'walk', frame: clipFrame('walk', t * 1.7), running: true };
    };
    const foot = climbing(0);
    if (q < start) return walk([from, foot], q / start);
    const peak = failed ? (second ? 5 : 8) : 9;
    if (q < (failed ? 0.5 : over)) {
      const rung = failed ? peak * (q - start) / (0.5 - start) : peak * (q - start) / (over - start);
      return { ...base, ...climbing(rung), work: { kind: 'climb', rung }, frame: 0 };
    }
    if (crest) {
      const edge = spot(CASTLE.right - 4, CASTLE.front - 8, CASTLE.tall);
      return walk([climbing(peak), climbing(12), edge, spot(CASTLE.right + 12, CASTLE.front - 4), to], (q - over) / (1 - over));
    }
    // Let go at the recorded shove (or a slip). Only a real hit costs wind.
    const top = climbing(peak), p = Math.min(1, (q - 0.5) / 0.32);
    const wind = shoved?.blow.landed ? share(mid.wind - shoved.blow.hurt) : base.wind;
    const down = p < 1 ? { frame: Math.floor(p * 4), height: mix(26, LYING, p * p) } : flat(0);
    return { ...base, x: mix(top.x, from.x, smooth(p)), y: mix(top.y, from.y, p), h: top.h * (1 - p * p),
      down: q < 0.9 || shoved?.blow.floored ? down : null, wind };
  }
  const push = f.hits.find((x) => x.blow.kind === 'shove' && x.blow.by === id);
  if (push && Math.abs(t - push.at) < 410) {
    const p = smooth((410 - Math.abs(t - push.at)) / 310);
    return { ...base, x: mix(from.x, LADDER.top + 10, p), work: { kind: 'push' } };
  }
  if (t < f.runFrom) return { ...base, ...from, ...(armed(was) ? { bow: { draw: 0, nocked: true } } : {}) };
  if (t < f.swingFrom && gap(from, to) > 4) {
    const at = along(wayTo(from, to, move), smooth((t - f.runFrom) / (f.swingFrom - f.runFrom)));
    return { ...base, x: at.x, y: at.y, h: at.h, dir: Math.abs(at.dx) < 3 ? home : at.dx > 0 ? 1 : -1, state: 'walk', frame: clipFrame('walk', t * 1.7), running: true };
  }

  const taken = f.hits.filter((x) => x.blow.on === id && x.blow.landed && !x.late && t >= x.at), last = taken[taken.length - 1], floored = taken.find((x) => x.blow.floored);
  const wind = share(mid.wind - taken.reduce((n, x) => n + x.blow.hurt, 0));
  if (floored) {
    const since = t - floored.at, q = Math.min(1, since / TOPPLE), slide = since < TOPPLE ? 10 * q : 10 * (1 - smooth((since - TOPPLE) / 240));
    return { ...base, x: to.x - home * slide, down: since < TOPPLE ? { frame: Math.min(3, 1 + Math.floor(q * 3)), height: mix(30, LYING, q * q) } : flat(since - TOPPLE), wind: 0 };
  }
  if (f.after.verdict?.winner === was.camp && t > f.length - CHEER) return { ...base, state: 'cheer', frame: clipFrame('cheer', t - f.length + CHEER + i * 90), wind };
  const flinch = last && t - last.at < FLINCH ? -home * 5 * Math.sin((Math.PI * (t - last.at)) / FLINCH) : 0, mine = f.hits.filter((x) => x.blow.by === id && x.blow.kind !== 'shove');
  if (armed(mid)) {
    const next = mine.find((x) => t < x.start + DRAW), draw = next && t >= next.start ? Math.min(DRAWN, Math.floor(((t - next.start) / DRAW) * (DRAWN + 1))) : 0;
    return { ...base, x: base.x + flinch, wind, bow: { draw, nocked: next !== undefined || t > f.toldAt } };
  }
  if (mid.at === 'wall' && f.beat.shout === 'duck') return { ...base, work: { kind: 'duck' }, wind };
  const swing = mine[0];
  if (swing?.missile && t >= swing.start && t < swing.at) {
    const release = releasedAt(swing), frame = t >= release ? 4 : Math.min(3, Math.floor(4 * (t - swing.start) / STRIKE));
    return { ...base, x: base.x + flinch, wind, work: { kind: 'throw', frame, held: t < release ? swing.missile : null } };
  }
  if (swing && t >= swing.start && t < swing.start + SLASH) return { ...base, x: base.x + flinch, state: 'slash', frame: clipFrame('slash', t - swing.start), wind };
  if (mid.at === 'door' && mid.wind > 0 && !mended?.up) {
    // The feet take part of the travel, the reach of the arms takes the rest.
    const slide = Math.round(ramAt(f, t)), reach = Math.round(slide * 0.38);
    const brace = f.knocks.some((at) => t >= at && t < at + 90);
    return { ...base, x: base.x + slide - reach, wind, work: { kind: 'ram', back: base.y < RAM.y, reach, brace } };
  }
  return { ...base, x: base.x + flinch, wind };
}

/** Rung centres in the same projection as the ladder rails. */
export function rungAt(rung: number): { x: number; y: number } {
  const p = (rung + 0.5) / LADDER.rungs;
  return { x: mix(LADDER.x, LADDER.top + 2, p), y: mix(LADDER.y, CASTLE.front - CASTLE.tall - 12, p) + 2 };
}
export function climbing(rung: number): Spot {
  const at = rungAt(rung), y = mix(LADDER.y, CASTLE.front - 6, rung / 12);
  return spot(at.x + 2, y, Math.min(CASTLE.tall, y - at.y));
}

/** A guard can tip the ladder off the wall only when nobody crests it this beat. */
export function ladderTilt(f: Film, t: number): number {
  const shove = f.hits.find((x) => x.blow.kind === 'shove');
  if (!shove || f.beat.moves.some((m) => m.from === 'ladder' && m.to === 'yard')) return 0;
  const p = (t - shove.at) / (f.swingFrom - shove.at);
  return -0.85 * (smooth(p / 0.52) - smooth((p - 0.62) / 0.38));
}

/** How far the ram is from where it rests, right being into the gate. Its crew go with it. */
export function ramAt(f: Film, t: number): number {
  for (const k of f.knocks) {
    const s = t - k + KNOCK.swing;
    if (s < 0 || s >= KNOCK.every) continue;
    if (s < KNOCK.back) return -18 * smooth(s / KNOCK.back);
    if (s < KNOCK.swing) { const q = (s - KNOCK.back) / (KNOCK.swing - KNOCK.back); return mix(-18, 14, q * q); }
    const hold = 45;
    return 14 * (1 - smooth((s - KNOCK.swing - hold) / (KNOCK.every - KNOCK.swing - hold)));
  }
  return 0;
}
/** How much of the gate has gone by now, a knock at a time. */
export function gateAt(f: Film, t: number): number {
  const landed = f.knocks.filter((k) => t >= k).length;
  if (!landed) return f.before.gate;
  return landed === f.knocks.length ? f.after.gate : mix(f.before.gate, f.after.gate, landed / f.knocks.length);
}
export function flagAt(f: Film, t: number): number {
  return mix(f.before.flag, f.after.flag, smooth((t - f.swingFrom) / Math.min(800, f.length - f.swingFrom)));
}

export interface Flying { hit: Hit; /** 0 to 1. */ p: number }
export const releasedAt = (x: Hit): number => x.start + (x.missile ? STRIKE : DRAW);
export function flyingAt(f: Film, t: number): Flying[] {
  return f.hits.filter((x) => (x.blow.kind === 'arrow' || x.blow.kind === 'thrown') && t >= releasedAt(x) && t < x.at).map((x) => ({ hit: x, p: (t - releasedAt(x)) / (x.at - releasedAt(x)) }));
}

export interface Shoutout extends Spot { text: string; age: number; loud: boolean }
/** The words over people's heads. */
export function shoutoutsAt(f: Film, t: number): Shoutout[] {
  const out: Shoutout[] = [], say = (id: string, at: number, text: string, loud = false, men = f.mid, where?: Spot): void => {
    const age = (t - at) / 800, man = men.find((k) => k.who.id === id)!;
    if (age >= 0 && age < 1) out.push({ ...(where ?? spotFor(men, man)), text, age, loud });
  };
  for (const x of f.hits) if (!x.late) { if (x.blow.floored) say(x.blow.on, x.at, 'Out!', true); else if (x.blow.kind === 'shove') say(x.blow.on, x.at, 'Timber!', true, f.mid, spot(LADDER.x - 36, LADDER.y, 30)); else if (!x.blow.landed) say(x.blow.on, x.at, 'Miss'); }
  for (const m of f.beat.mends) say(m.on, FETCH * 0.45, m.up ? 'Up!' : 'Sponge', m.up, f.before.men);
  if (f.beat.shout === 'duck') for (const k of going(f.before.men, 'hold').filter((x) => x.at === 'wall').slice(0, 1)) say(k.who.id, f.runFrom + 100, 'Where?', false, f.before.men);
  return out;
}
