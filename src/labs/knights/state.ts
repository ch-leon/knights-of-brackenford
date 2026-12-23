// src/labs/knights/state.ts — what the gallery is showing, and its playback clock. No DOM.
import {
  CLIPS, HOUSE_IDS, isHouseId, isKnightId, KNIGHT_IDS, KNIGHTS, MODES, nextFrame, STATES, wrapFrame,
  type HouseId, type KnightId, type Mode, type State,
} from '../../art/knights';

export const VIEWS = ['knights', 'village', 'roster'] as const;
export type View = (typeof VIEWS)[number];
export const SPEEDS = [0.25, 0.5, 1, 1.5] as const;
export type Speed = (typeof SPEEDS)[number];
export const SHEETS = ['cast', 'frames', 'horses', 'imported'] as const;
export type Sheet = (typeof SHEETS)[number];

export interface LabState {
  view: View;
  sheet: Sheet;
  knight: KnightId;
  house: HouseId;
  state: State;
  mode: Mode;
  frame: number;
  playing: boolean;
  speed: Speed;
}

export const DEFAULTS: Readonly<LabState> = {
  view: 'knights', sheet: 'cast', knight: 'torra', house: KNIGHTS.torra.house, state: 'idle', mode: 'foot', frame: 0, playing: true, speed: 1,
};

const oneOf = <T extends string>(all: readonly T[], v: string | null): T | undefined => all.find((x) => x === v);

/** Read `#knightslab?view=village&knight=iri&house=emerald&state=slash&mode=mounted&frame=4`. Bad values are ignored. */
export function stateFromHash(hash: string, playing = true): LabState {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), get = (k: string): string | null => q.get(k);
  const knight = isKnightId(get('knight')) ? get('knight') as KnightId : DEFAULTS.knight;
  const state = oneOf(STATES, get('state')) ?? DEFAULTS.state, frame = Number(get('frame'));
  const held = q.has('frame') && Number.isInteger(frame);
  return {
    view: oneOf(VIEWS, get('view')) ?? DEFAULTS.view, sheet: oneOf(SHEETS, get('sheet')) ?? DEFAULTS.sheet,
    knight, house: isHouseId(get('house')) ? get('house') as HouseId : KNIGHTS[knight].house,
    state, mode: oneOf(MODES, get('mode')) ?? DEFAULTS.mode,
    // Asking for a frame means looking at that frame.
    frame: held ? wrapFrame(state, frame) : 0, playing: playing && !held, speed: DEFAULTS.speed,
  };
}

export type Change =
  | { set: 'view'; to: View } | { set: 'sheet'; to: Sheet } | { set: 'knight'; to: KnightId } | { set: 'house'; to: HouseId }
  | { set: 'state'; to: State } | { set: 'mode'; to: Mode } | { set: 'speed'; to: Speed }
  | { set: 'playing'; to: boolean } | { set: 'step'; to: 1 | -1 };

export function change(s: LabState, c: Change): LabState {
  switch (c.set) {
    // A knight arrives in their own colours; the switcher is there to change them after.
    case 'knight': return { ...s, knight: c.to, house: KNIGHTS[c.to].house };
    case 'state': return { ...s, state: c.to, frame: 0 };
    // Stepping is for looking closely, so it stops playback.
    case 'step': return { ...s, playing: false, frame: wrapFrame(s.state, s.frame + c.to) };
    default: return { ...s, [c.set]: c.to };
  }
}

/** Turns real time into frames, honouring each frame's own hold. */
export class Playback {
  private spent = 0;
  reset(): void { this.spent = 0; }

  /** Advance by `ms` of real time. Returns the new frame and every frame passed through on the way. */
  tick(s: Pick<LabState, 'state' | 'frame' | 'speed' | 'playing'>, ms: number): { frame: number; passed: number } {
    if (!s.playing) return { frame: s.frame, passed: 0 };
    // Coming back to a sleeping tab shows the next frame, not a burst of missed ones.
    this.spent += Math.min(ms, 250) * s.speed;
    let frame = wrapFrame(s.state, s.frame), passed = 0;
    while (this.spent >= CLIPS[s.state].hold[frame]) {
      this.spent -= CLIPS[s.state].hold[frame];
      frame = nextFrame(s.state, frame); passed++;
    }
    return { frame, passed };
  }
}

/** The one before or after in a list, going round. */
export function cycle<T>(all: readonly T[], at: T, by: 1 | -1): T {
  return all[(all.indexOf(at) + by + all.length) % all.length];
}

export { HOUSE_IDS, KNIGHT_IDS };
