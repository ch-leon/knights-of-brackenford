// src/knights/joust/script.ts — one pass as a film: where everything is at any moment.
//
// The sim has already decided the pass. This turns its result into positions, frames and a camera,
// all as plain functions of time, so a replay is the same film run again. World units are art
// pixels: x runs right with 0 at the middle of the tilt, and height is up from the lane.
import { AIR_FRAMES, JOUST_DAZED, JOUST_FALL_FRAMES } from '../../art/knights/fall';
import { CLIPS, frameCount, type Fidget, type Nerves, type State } from '../../art/knights';
import { GALLOP_PLANTS } from '../../art/knights/horse';
import { OUTCOMES, other, type Call, type JoustMatch, type Outcome, type PassResult, type Side } from '../../match/joust';
import type { Showing } from './tells';

/** Where each rider waits, either side of the middle. */
export const START = 320;
/** Riders' centres when the lance tip reaches the other's chest. */
const REACH = 62;
const CHARGE = 2700;
const RIDE_OUT = 2400;
const HIT_STOP: Readonly<Record<Outcome, number>> = { miss: 0, glance: 50, shatter: 130, crack: 170, unhorse: 260 };
const SHAKE: Readonly<Record<Outcome, number>> = { miss: 0, glance: 1, shatter: 2, crack: 3, unhorse: 4 };
export const HELMET_HEIGHT = 82;
const AIR = 640, BOUNCE = 200;
/** How far back a fallen rider is thrown before they land, and how far they slide after it. */
const THROWN = 108, SLID = 18;
/** A fall plays at `rate` for the first `span` ms of it, then takes `ease` ms to come back up to speed. */
const SLOW = { span: 700, rate: 0.4, ease: 400 } as const;
/** The film time the slow stretch takes, and how much of the fall has played by the end of it. */
const SLOW_FILM = SLOW.span / SLOW.rate + SLOW.ease, SLOW_PLAYED = SLOW.span + (SLOW.ease * (1 + SLOW.rate)) / 2;
const PACE: Readonly<Record<Call, number>> = { high: 0, brace: -14, spur: 20 };

export interface Script {
  pass: PassResult;
  /** When the lances meet, and how long the picture holds there. */
  contact: number;
  stop: number;
  /** Someone falls, and it plays slowly. Never under reduced motion. */
  slow: boolean;
  /** When there is nothing left to wait for. The film keeps idling after it. */
  length: number;
  /** Where they meet: a faster rider gets further down the lists. */
  meet: number;
  /** The rider who celebrates, once the match is decided. */
  winner: Side | null;
  /** Reduced motion: no camera moves, no hit-stop, no slow motion, no shake. */
  still: boolean;
}

const smooth = (p: number): number => { const t = Math.min(1, Math.max(0, p)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, p: number): number => a + (b - a) * p;
/** 1 for the rider charging right, -1 for the one charging left. */
export const facing = (side: Side): 1 | -1 => (side === 'left' ? 1 : -1);
const atLeast = (o: Outcome, floor: Outcome): boolean => OUTCOMES.indexOf(o) >= OUTCOMES.indexOf(floor);

export function scriptFor(m: JoustMatch, still: boolean): Script {
  const pass = m.passes[m.passes.length - 1];
  if (!pass) throw new Error('No pass to film');
  const pace = (side: Side): number => (m.riders[side].stats.speed - 50) * 0.5 + PACE[pass.calls[side]];
  const slow = pass.fallen !== null && !still;
  return {
    pass, slow, contact: CHARGE, stop: still ? 0 : HIT_STOP[pass.outcome], still, winner: m.verdict?.winner ?? null,
    length: CHARGE + RIDE_OUT + (m.verdict ? 500 : 0) + (slow ? SLOW_FILM - SLOW_PLAYED : 0), meet: Math.max(-36, Math.min(36, (pace('left') - pace('right')) * 0.8)),
  };
}

/** Film time with the hit-stop and the slow motion taken out: what riders, dust and splinters run on. */
export function motionTime(s: Script, t: number): number {
  const since = t - s.contact - s.stop, { span, rate, ease } = SLOW;
  if (since <= 0) return Math.min(t, s.contact);
  if (!s.slow) return s.contact + since;
  const easing = since - span / rate;
  if (easing <= 0) return s.contact + since * rate;
  if (easing >= ease) return s.contact + SLOW_PLAYED + since - SLOW_FILM;
  return s.contact + span + easing * rate + ((1 - rate) * easing ** 2) / (2 * ease);
}

/** The other way round: when in the film a moment of the motion is seen. What a sound should be timed by. */
export function filmTime(s: Pick<Script, 'contact' | 'stop' | 'slow'>, motion: number): number {
  const since = motion - s.contact, { span, rate, ease } = SLOW;
  if (since <= 0) return motion;
  const start = s.contact + s.stop;
  if (!s.slow) return start + since;
  if (since <= span) return start + since / rate;
  if (since >= SLOW_PLAYED) return start + SLOW_FILM + since - SLOW_PLAYED;
  const k = (1 - rate) / ease;
  return start + span / rate + (Math.sqrt(rate ** 2 + 2 * k * (since - span)) - rate) / k;
}

/** First moment on the ground, including any hold and slow motion. */
export const landingTime = (s: Script): number | null => s.pass.fallen ? filmTime(s, s.contact + AIR) : null;

/** Match the crowd bed in sound/joust. Hold back during flight and on a miss. */
export const CROWD_DELAY = { landing: 60, strike: 40 } as const;
export function cheerTime(s: Script, time: number): number {
  if (s.still || s.pass.outcome === 'miss' || s.pass.outcome === 'glance') return -1;
  const lands = landingTime(s);
  return time - (lands === null ? filmTime(s, s.contact + 1) + CROWD_DELAY.strike : lands + CROWD_DELAY.landing);
}

/** The frame a clip has reached after `ms`, looping the way the clip loops. */
export function clipFrame(state: State, ms: number): number {
  const { hold, loopFrom } = CLIPS[state], intro = hold.slice(0, loopFrom).reduce((a, b) => a + b, 0);
  let left = Math.max(0, ms), f = 0;
  if (left >= intro) { left = (left - intro) % (hold.slice(loopFrom).reduce((a, b) => a + b, 0)); f = loopFrom; }
  while (f < frameCount(state) - 1 && left >= hold[f]!) left -= hold[f++]!;
  return f;
}

/** What was on their head. `turn` is in degrees, the way they were thrown. */
export interface HelmetAt { x: number; height: number; turn: number }

export interface RiderAt {
  /** The horse, and the rider while they are on it. */
  x: number;
  state: State;
  frame: number;
  /** Whole art pixels travelled within the drawing, for planted legs. */
  step?: number;
  snapped: boolean;
  jolted: boolean;
  /** Art pixels a millisecond, for the dust. */
  speed: number;
  /** Set once they have left the saddle. `height` is the middle of the body above the ground. */
  fall: { x: number; height: number; frame: number; landed: boolean; /** How far through the air, from 0 in the saddle to 1 on the ground. */ gone: number; helmet: HelmetAt } | null;
  /** What they are giving away while they wait, and their nervous habit. */
  fidget?: Fidget;
  nerves?: Nerves;
}

/** Waiting at the end of the lists. */
export function waiting(side: Side, ms: number, shown: Showing = {}): RiderAt {
  return { ...shown, x: -START * facing(side), state: 'idle', frame: clipFrame('idle', ms + (side === 'left' ? 0 : 510)), snapped: false, jolted: false, speed: 0, fall: null };
}

const lowering = CLIPS.lanceCharge.hold.slice(0, CLIPS.lanceCharge.loopFrom).reduce((a, b) => a + b, 0);
const stride = (state: 'walk' | 'lanceCharge'): number => (frameCount(state) - CLIPS[state].loopFrom) * CLIPS[state].travel.mounted;
const outAt = (p: number): number => 2 * p - p * p;
const distanceOut = (felled: boolean, won: boolean): number => felled ? 84 : won ? 170 : 290;
const walkAt = (felled: boolean): number => felled ? 0.3 : 0.62;
const lowerAt = (distance: number, contact: number): number => distance * (lowering / contact) ** 1.7;

/** The body changes drawing every 9 pixels (4 walking). Between drawings the feet
 * still move back one pixel per pixel forward. The two lowering poses keep their holds. */
function gait(state: 'walk' | 'lanceCharge', distance: number, now: number): { frame: number; step: number } {
  const { loopFrom, travel } = CLIPS[state], pixels = Math.floor(distance);
  if (state === 'lanceCharge' && now < lowering) {
    const frame = clipFrame(state, now);
    return { frame, step: pixels + (loopFrom - frame) * travel.mounted };
  }
  const phase = Math.max(0, pixels) % stride(state);
  return { frame: loopFrom + Math.floor(phase / travel.mounted), step: phase % travel.mounted };
}

/** Invert the two travel curves at each hoof plant. The soundtrack receives motion
 * times so a stop or slow fall only changes when the sound reaches the ear. */
export function hoofPlants(s: Pick<Script, 'contact' | 'winner'> & { meet?: number; pass: Pick<PassResult, 'calls' | 'fallen'> }, side: Side): number[] {
  const { calls, fallen } = s.pass, meet = s.meet ?? (PACE[calls.left] - PACE[calls.right]) * 0.8;
  const distance = START - REACH / 2 + facing(side) * meet, lower = lowerAt(distance, s.contact);
  const felled = fallen === other(side), out = distanceOut(felled, s.winner === side), walk = out * outAt(walkAt(felled));
  const outTime = (x: number) => s.contact + RIDE_OUT * (1 - Math.sqrt(1 - x / out));
  const times: number[] = [];
  for (let base = lower; base < distance + walk; base += stride('lanceCharge')) {
    for (const phase of Object.values(GALLOP_PLANTS)) {
      const x = base + Math.ceil(phase * stride('lanceCharge'));
      if (x < distance) times.push(s.contact * (x / distance) ** (1 / 1.7));
      else if (x < distance + walk) times.push(outTime(x - distance));
    }
  }
  // Diagonal pairs touch down together on the walk.
  for (let x = walk; x < out; x += stride('walk') / 2) times.push(outTime(x));
  return times;
}

export function riderAt(s: Script, side: Side, t: number): RiderAt {
  const dir = facing(side), from = -START * dir, to = s.meet - (REACH / 2) * dir, now = motionTime(s, t);
  if (now < s.contact) {
    const p = now / s.contact, x = mix(from, to, p ** 1.7);
    const distance = Math.abs(x - from) - lowerAt(Math.abs(to - from), s.contact);
    return { x, state: 'lanceCharge', ...gait('lanceCharge', distance, now), snapped: false, jolted: false, speed: (Math.abs(to - from) * 1.7 * p ** 0.7) / s.contact, fall: null };
  }
  const since = now - s.contact, own = s.pass.strikes[side].outcome, hit = s.pass.strikes[other(side)].outcome;
  // A rider who has just won pulls up near the middle, where the camera is, and short of anyone they have put on the ground.
  const won = s.winner === side, felled = s.pass.fallen === other(side), out = distanceOut(felled, won), p = Math.min(1, since / RIDE_OUT);
  const x = to + out * dir * outAt(p), speed = (out * 2 * (1 - p)) / RIDE_OUT, fallen = s.pass.fallen === side;
  const state: State = p < walkAt(felled) ? 'lanceCharge' : p < 1 ? 'walk' : won ? 'cheer' : 'idle';
  const pose = state === 'lanceCharge' ? gait(state, Math.abs(x - from) - lowerAt(Math.abs(to - from), s.contact), now)
    : state === 'walk' ? gait(state, Math.abs(x - to) - out * outAt(walkAt(felled)), now)
    : { frame: clipFrame(state, since - RIDE_OUT) };
  const sting = atLeast(hit, 'shatter') ? 520 : hit === 'glance' ? 220 : 0;
  return {
    x, state, ...pose, speed, snapped: atLeast(own, 'shatter'), jolted: state === 'lanceCharge' && since < sting,
    fall: fallen ? fallAt(to, dir, since) : null,
  };
}

function fallAt(x: number, dir: 1 | -1, since: number): NonNullable<RiderAt['fall']> {
  const back = (d: number): number => x - d * dir, lying = 13, far = THROWN + SLID, helmet = helmetAt(x, dir, since);
  if (since < AIR) {
    const p = since / AIR;
    return { x: back(THROWN * p), height: mix(52, lying, p) + 18 * 4 * p * (1 - p), frame: Math.min(AIR_FRAMES - 1, Math.floor(p * AIR_FRAMES)), landed: false, gone: p, helmet };
  }
  if (since < AIR + BOUNCE) {
    const p = (since - AIR) / BOUNCE;
    return { x: back(THROWN + SLID * p), height: lying + 7 * 4 * p * (1 - p), frame: AIR_FRAMES + (p < 0.25 ? 0 : 1), landed: true, gone: 1, helmet };
  }
  return { x: back(far), height: lying, frame: JOUST_DAZED + (Math.floor((since - AIR - BOUNCE) / 130) % (JOUST_FALL_FRAMES - JOUST_DAZED)), landed: true, gone: 1, helmet };
}

/** Each leg of a loose helmet's trip: how long, how far back, how high it hops and how far round it goes. */
const HOPS = [
  { ms: 780, to: 44, hop: 34, turn: 250 }, { ms: 260, to: 56, hop: 11, turn: 60 }, { ms: 170, to: 62, hop: 4, turn: 30 },
  { ms: 700, to: 76, hop: 0, turn: 50 },
] as const;
/** Up off their head at the hit, down behind them as they fly on, two bounces and a roll that stops at their feet. */
function helmetAt(x: number, dir: 1 | -1, since: number): HelmetAt {
  const lying = 11;
  let left = since, from = 0, turn = 0;
  for (const [i, leg] of HOPS.entries()) {
    const p = Math.min(1, left / leg.ms);
    if (p < 1) {
      const along = leg.hop ? p : 2 * p - p * p;
      return { x: x - mix(from, leg.to, along) * dir, height: (i ? lying : mix(HELMET_HEIGHT, lying, p)) + leg.hop * 4 * p * (1 - p), turn: turn + leg.turn * along };
    }
    left -= leg.ms; from = leg.to; turn += leg.turn;
  }
  return { x: x - from * dir, height: lying, turn };
}

export interface Camera { x: number; /** Art pixels to show between the caller and the riders' feet. */ tall: number }

/** How a view frames the same shots: room left ahead of a rider, and the height of a tight shot, the clash and a wide shot. */
export interface Framing { lead: number; close: number; clash: number; wide: number }
/** Side-on. A rider with a raised sword is about 100 tall. */
export const SIDE_ON: Framing = { lead: 96, close: 102, clash: 112, wide: 134 };

/** Before the first call the camera leaves the player's rider for the rival. It stays there: the rival is who you have to read. */
export function waitingCamera(ms: number, opening: boolean, still: boolean, f: Framing = SIDE_ON): Camera {
  const home = -START + f.lead, away = START - f.lead;
  return { x: opening && !still ? mix(home, away, smooth((ms - 500) / 1000)) : away, tall: f.close + 4 };
}

/** Off the player's end, down the barrier to the rival, then in on the clash and out after it. */
export function cameraAt(s: Script, t: number, f: Framing = SIDE_ON): Camera {
  const { lead, close, clash, wide } = f;
  if (s.still) return { x: 0, tall: wide };
  const now = motionTime(s, t), left = riderAt(s, 'left', t), right = riderAt(s, 'right', t);
  const shots: { from: number; over: number; at: Camera }[] = [
    { from: -1, over: 1, at: { x: left.x + lead, tall: close + 4 } },
    { from: 650, over: 750, at: { x: right.x - lead, tall: close + 8 } },
    { from: 1500, over: 900, at: { x: (left.x + right.x) / 2, tall: clash } },
  ];
  const { fallen, edge } = s.pass, follow = s.winner ?? edge;
  if (fallen) {
    // The one still up and the one going down, together from the hit to the cheer.
    const [down, up] = fallen === 'left' ? [left, right] : [right, left];
    if (down.fall) shots.push({ from: s.contact, over: 450, at: { x: mix(up.x, down.fall.x, 0.55), tall: close + 14 } });
  } else {
    // Both of them, until they are too far apart to share the picture.
    shots.push({ from: s.contact + 100, over: 700, at: { x: (left.x + right.x) / 2, tall: wide } });
    if (follow) shots.push({ from: s.contact + 900, over: 900, at: { x: (follow === 'left' ? left : right).x, tall: s.winner === 'left' ? close : close + 16 } });
  }
  let cam = shots[0]!.at;
  for (const shot of shots.slice(1)) {
    const p = smooth((now - shot.from) / shot.over);
    cam = { x: mix(cam.x, shot.at.x, p), tall: mix(cam.tall, shot.at.tall, p) };
  }
  return cam;
}

/** How far the picture is knocked, in art pixels. Small, and gone in a third of a second. */
export function shakeAt(s: Script, t: number): { x: number; y: number } {
  const since = t - s.contact, size = s.still || since < 0 || since > 340 ? 0 : SHAKE[s.pass.outcome] * (1 - since / 340) ** 2;
  return { x: size * Math.sin(since / 11), y: size * 0.7 * Math.cos(since / 8) };
}

/** Riders the caller should mention now: yours as they set off, the rival as the camera reaches them. */
export function openCalls(t: number): readonly Side[] { return t < 900 ? ['left'] : ['left', 'right']; }
