// src/knights/sound/joust.ts — one pass of the joust as a list of sounds, each at a moment in the film.
//
// Worked out in full before the pass plays, from the same film the picture runs on, so the crack is on
// the hit and a replay sounds the same. Plain data: no audio, no DOM.
import { SIDES, type Outcome, type PassResult, type Side } from '../../match/joust';
import { makeRng } from '../../utils/rng';
import { filmTime } from '../joust/script';
import type { KnightSound } from './presets';

/** What the sound needs to know about a pass on film. The joust view's `Script` is one. Times are film milliseconds. */
export interface JoustFilm {
  pass: Pick<PassResult, 'outcome' | 'calls' | 'fallen'>;
  /** When the lances meet, and how long the picture holds there. */
  contact: number;
  stop: number;
  /** Someone falls, and it plays slowly. */
  slow: boolean;
  winner: Side | null;
}

export interface Cue {
  at: number;
  sound: KnightSound;
  gain: number;
  pitch: number;
  /** -1 left to 1 right. */
  pan: number;
}
/** The murmur moves towards `level` (0 to 1), taking about `over` milliseconds. */
export interface CrowdCue { at: number; level: number; over: number }
export interface Soundtrack { cues: readonly Cue[]; crowd: readonly CrowdCue[] }

/** The murmur while nobody is riding. */
export const CROWD_WAITING = 0.35;
export const CROWD_HUSH = 0.03;
/** The crowd holds its breath this long before the lances meet. */
export const HUSH = 450;
/** Milliseconds of motion after the hit: the body lands, and the horses have pulled up. The view's film uses the same times. */
export const LANDS = 640;
export const PULLED_UP = 2400;
/** And each time what they had on their head hits the ground. */
export const HELMET_LANDS = [780, 1040, 1210] as const;

const ROAR: Readonly<Record<Outcome, number>> = { miss: 0.3, glance: 0.45, shatter: 0.75, crack: 0.85, unhorse: 1 };
/** Milliseconds a stride: setting off, at the hit, and trotting to a stop. */
const STRIDE = { slow: 680, fast: 270, easy: 640 } as const;
/** Three beats and a gap, the last the heaviest: a gallop. */
const GALLOP: readonly (readonly [number, number])[] = [[0, 0.7], [0.2, 0.75], [0.4, 1]];

/** When in the film a moment of the motion is seen: the picture holds on the hit, and a fall plays slowly. */
const seen = (film: JoustFilm, motion: number): number => filmTime(film, motion);
const mix = (a: number, b: number, p: number): number => a + (b - a) * Math.min(1, Math.max(0, p));

export function soundtrackFor(film: JoustFilm, seed: number): Soundtrack {
  const { contact, pass, winner } = film, rng = makeRng(seed), cues: Cue[] = [];
  const wobble = (by: number): number => 1 - by + rng.next() * by * 2;
  const add = (at: number, sound: KnightSound, gain = 1, pitch = 1, pan = 0): void => { cues.push({ at, sound, gain, pitch, pan }); };

  for (const side of SIDES) {
    const from = side === 'left' ? -0.7 : 0.7, spur = pass.calls[side] === 'spur' ? 0.9 : 1, weight = side === 'left' ? 1 : 0.9;
    const beat = (at: number, loud: number, pan: number): void => add(at, 'hoof', loud * wobble(0.12), weight * wobble(0.07), pan);
    // Quicker and louder all the way in.
    for (let t = side === 'left' ? 40 : 150; t < contact;) {
      const p = t / contact, stride = mix(STRIDE.slow, STRIDE.fast, p) * spur;
      for (const [when, loud] of GALLOP) {
        const at = t + stride * when;
        if (at < contact) beat(at, loud * mix(0.3, 0.75, p), from * (1 - at / contact));
      }
      t += stride;
    }
    // Then out the far side, slower and softer. A horse that has lost its rider carries on regardless.
    for (let t = side === 'left' ? 60 : 130; t < PULLED_UP;) {
      const p = t / PULLED_UP, stride = mix(STRIDE.fast, STRIDE.easy, p);
      for (const [when, loud] of GALLOP) {
        const after = t + stride * when;
        if (after < PULLED_UP) beat(seen(film, contact + after), loud * mix(0.5, 0.1, p), -from * p);
      }
      t += stride;
    }
  }

  add(contact, pass.outcome, 1.4, wobble(0.05));
  const roar = ROAR[pass.outcome], crowd: CrowdCue[] = [
    { at: 0, level: 0.45, over: 500 },
    { at: contact * 0.35, level: 0.8, over: 900 },
    { at: contact - HUSH - 250, level: CROWD_HUSH, over: 250 },
  ];
  if (pass.fallen) {
    // Nobody breathes until the body lands. Then everyone does, over the sound of armour.
    const lands = seen(film, contact + LANDS), last = clatter(lands, pass.fallen === 'left' ? -0.35 : 0.35);
    HELMET_LANDS.forEach((t, i) => add(seen(film, contact + t), 'helmet', [1, 0.65, 0.4][i]!, 1 + i * 0.06, pass.fallen === 'left' ? -0.45 : 0.45));
    add(lands + 120, 'cheer', 1, wobble(0.04));
    crowd.push({ at: lands + 60, level: roar, over: 200 }, { at: lands + 1100, level: 0.12, over: 500 }, { at: last + 250, level: 0.6, over: 500 });
  } else {
    const well = pass.outcome === 'shatter' || pass.outcome === 'crack';
    const after = seen(film, contact + 1);
    add(after + 90, well ? 'cheer' : 'ooh', well ? 0.75 : 0.8, wobble(0.04));
    crowd.push({ at: after + 40, level: roar, over: 200 }, { at: after + 1500, level: winner ? 0.6 : CROWD_WAITING, over: 1200 });
    if (winner) add(seen(film, contact + PULLED_UP - 300), 'cheer', 1, wobble(0.04), winner === 'left' ? 0.2 : -0.2);
  }

  /** Armour coming down, thinning out, then after a pause one piece that rolls, quickens and settles. Returns when it does. */
  function clatter(at: number, pan: number): number {
    add(at, 'thud', 1, 1, pan);
    let t = at + 50;
    for (let i = 0; i < 13; i++) {
      add(t, rng.pick(['clankLow', 'clankMid', 'clankHigh'] as const), mix(1.5, 0.4, i / 12) * wobble(0.15), wobble(0.15), pan + (rng.next() - 0.5) * 0.4);
      t += mix(45, 170, i / 12) * wobble(0.35);
    }
    t += 260;
    for (let gap = 150, i = 0; gap > 24; gap *= 0.88, i++) {
      add(t, 'roll', mix(1.7, 0.8, i / 14), mix(1, 1.12, i / 14), pan * (1 + i / 10));
      t += gap;
    }
    add(t, 'settle', 0.8, 1, pan * 2);
    return t;
  }

  return { cues: cues.sort((a, b) => a.at - b.at), crowd };
}
