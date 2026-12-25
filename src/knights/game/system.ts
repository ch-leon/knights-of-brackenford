// src/knights/game/system.ts — what a system hands the game: its part of the save, its share of the week
// and its screens. The list of them is systems.ts, and docs/knights/house-game.md says how to add one.
import type { BuildingId } from '../../art/knights/village/catalogue';
import type { LineId } from './steward';
import type { HasHouse, HouseState, WeekStep } from '../house';

/** What a screen can ask of the game around it. src/knights/ui/shell.ts is the real one. */
export interface Desk<G> {
  game(): G;
  /** Put a changed game in place. It is saved by itself, right after this tap. */
  set(next: G): void;
  /** Put it in place without saving yet, for what changes many times a second. The next save takes it along. */
  keep(next: G): void;
  /** Save before going on, such as before a pass is shown. False if it could not be saved; the player has been told. */
  saveNow(): boolean;
  /** Go to a screen by its id. `about` is whatever that screen says it takes, such as a knight's id. */
  go(screen: string, about?: string): void;
  /** Back to the village. */
  home(): void;
  /** Finish this week and show the news. */
  nextWeek(): void;
  /** A short line that goes away by itself. */
  say(text: string): void;
  /** Have the steward say one of their lines (steward.ts), if this house hasn't heard it. */
  tell(line: string): void;
  /** Save, close the house and go back to the title. */
  leave(): void;
}

/** A screen while it is up. */
export interface OpenScreen {
  node: HTMLElement;
  /** The game has changed under it. Leave it out if the screen redraws itself. */
  changed?(): void;
  /** Once, as it comes down: stop clocks, take listeners off the window. */
  close?(): void;
}

export interface ScreenDef<G> {
  id: string;
  label: string;
  /** `home` gets a button beside the village. `inside` is reached from another screen. */
  place: 'home' | 'inside';
  /** A building whose panel in the village has a button to it, or a few of them. */
  at?: BuildingId | readonly BuildingId[];
  /** Leave its button out until this is true. */
  when?(game: G): boolean;
  /** The steward's line the first time it is opened. Until then its button beside the village has a dot. */
  hello?: LineId;
  /** Something waiting for the player there, in a few words: a button in the village's notice, or null for nothing. */
  notice?(game: G): string | null;
  /** Something here wants an answer: its button beside the village gets a dot. */
  waiting?(game: G): boolean;
  /** For an `inside` screen that is a letter of sorts: a row at the top of the Post page, which opens it. Null while there is nothing. */
  post?(game: G): { from: string; note: string; waiting: boolean } | null;
  /** Its file, fetched the first time it is opened, so the rules never load any drawing code. */
  load(): Promise<{ open(desk: Desk<G>, about?: string): OpenScreen }>;
}

export interface System<G extends HasHouse, K extends keyof G & string = keyof G & string> {
  /** Its field on the game, and its section in the save. */
  id: K;
  /** As it is in a new house, and in a house saved before the system existed. */
  fresh(house: HouseState): G[K];
  /** What is wrong with a saved section, or null. Runs on every load and every save, so keep it quick. */
  check(value: unknown): string | null;
  /** What it does as a week ends (src/knights/house/week.ts). */
  steps?: readonly WeekStep<G>[];
  /** What it does on the first morning of the new week, last in the list first, so it can read the week of any system above it. */
  morning?(game: G): G;
  screens?: readonly ScreenDef<G>[];
}

export const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
/** The first of these that isn't so, for a check: `firstProblem([Array.isArray(v.calendar), 'no calendar'])`. */
export const firstProblem = (...tests: readonly (readonly [ok: boolean, problem: string])[]): string | null => tests.find(([ok]) => !ok)?.[1] ?? null;
