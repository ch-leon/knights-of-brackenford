// src/art/knights/clips.ts — the five animation states: how many frames, how long each is held,
// and how far the ground moves under them.
//
// Timing is per frame, not one rate per clip. A slash reads because the wind-up is held and the
// strike is not; at an even rate the same drawings look like waving.

export const STATES = ['idle', 'walk', 'cheer', 'slash', 'lanceCharge'] as const;
export type State = (typeof STATES)[number];

export const STATE_NAMES: Readonly<Record<State, string>> = {
  idle: 'Idle', walk: 'Walk', cheer: 'Cheer', slash: 'Slash', lanceCharge: 'Lance charge',
};

/**
 * What a waiting rider can give away before a charge: levelling the lance, hunching down in the seat,
 * or a horse that won't stand still. Each moves a different part of the picture, so they tell apart by
 * shape alone. They are ways to sit the mounted idle, not clips of their own.
 */
export const FIDGETS = ['lance', 'seat', 'horse'] as const;
export type Fidget = (typeof FIDGETS)[number];

/**
 * A rider's nervous habit while they wait. It says who they are, not what they are up to: sweating
 * from someone who gives everything away, an innocent whistle from someone who bluffs.
 */
export const NERVES = ['sweats', 'whistles'] as const;
export type Nerves = (typeof NERVES)[number];

export interface Clip {
  /** Milliseconds each frame is held at 1×. Its length is the frame count. */
  hold: readonly number[];
  /** The frame the loop returns to. The lance is lowered once, then the charge repeats. */
  loopFrom: number;
  /** Pixels the ground slides back per frame, so a planted foot stays planted. */
  travel: { foot: number; mounted: number };
  /** What each stretch of frames is doing, for the lab's readout. */
  beats: readonly { from: number; name: string }[];
}

const even = (frames: number, ms: number): number[] => Array.from({ length: frames }, () => ms);
const still = { foot: 0, mounted: 0 };

export const CLIPS: Readonly<Record<State, Clip>> = {
  idle: {
    hold: even(8, 170), loopFrom: 0, travel: still,
    beats: [{ from: 0, name: 'Breathe in' }, { from: 3, name: 'Shift weight' }, { from: 6, name: 'Settle' }],
  },
  walk: {
    hold: even(8, 95), loopFrom: 0, travel: { foot: 3, mounted: 4 },
    beats: [
      { from: 0, name: 'Contact' }, { from: 1, name: 'Down' }, { from: 2, name: 'Passing' }, { from: 3, name: 'Up' },
      { from: 4, name: 'Contact' }, { from: 5, name: 'Down' }, { from: 6, name: 'Passing' }, { from: 7, name: 'Up' },
    ],
  },
  cheer: {
    hold: [130, 70, 80, 130, 80, 70, 110, 120], loopFrom: 0, travel: still,
    beats: [{ from: 0, name: 'Crouch' }, { from: 1, name: 'Lift' }, { from: 3, name: 'Top' }, { from: 4, name: 'Fall' }, { from: 6, name: 'Bounce' }],
  },
  slash: {
    hold: [120, 90, 190, 45, 55, 90, 150, 130], loopFrom: 0, travel: still,
    beats: [{ from: 0, name: 'Guard' }, { from: 1, name: 'Anticipation' }, { from: 3, name: 'Strike' }, { from: 5, name: 'Follow-through' }, { from: 7, name: 'Recover' }],
  },
  lanceCharge: {
    hold: [130, 90, ...even(8, 65)], loopFrom: 2, travel: { foot: 5, mounted: 9 },
    beats: [{ from: 0, name: 'Lower lance' }, { from: 2, name: 'Couched charge' }],
  },
};

export const frameCount = (state: State): number => CLIPS[state].hold.length;

/** Any whole number to a frame of the clip, going round either way. */
export function wrapFrame(state: State, frame: number): number {
  const n = frameCount(state);
  return ((Math.trunc(frame) % n) + n) % n;
}

/** The frame that plays after this one. */
export function nextFrame(state: State, frame: number): number {
  const f = wrapFrame(state, frame) + 1;
  return f < frameCount(state) ? f : CLIPS[state].loopFrom;
}

/** The name of what this frame is doing. */
export function beatAt(state: State, frame: number): string {
  const f = wrapFrame(state, frame);
  return CLIPS[state].beats.filter((b) => b.from <= f).pop()!.name;
}
