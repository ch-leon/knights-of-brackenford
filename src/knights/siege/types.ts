// src/knights/siege/types.ts — the words the wooden castle is written in. Plain data: no DOM, no art, no dice.
import type { Fighter } from '../melee';

export type { Fighter };

export const TEAM = 5;

/** What you give a knight to do outside the castle. */
export const JOBS = ['ram', 'bow', 'aid', 'flag'] as const;
export type Job = (typeof JOBS)[number];
/** Where a rival is put inside it. */
export const POSTS = ['wall', 'gate', 'yard'] as const;
export type Post = (typeof POSTS)[number];

/** You storm it and they hold it. */
export type Camp = 'storm' | 'hold';

/** Where somebody can be. `door` is outside the gate with the ram, and `gate` is inside it, leaning. `pole` is the flag's. */
export type Place = 'mound' | 'camp' | 'door' | 'ladder' | 'wall' | 'gate' | 'yard' | 'pole';

/** What you can shout. The duck only works once. */
export const SHOUTS = ['heave', 'cover', 'duck'] as const;
export type Shout = (typeof SHOUTS)[number];

export type Jobs = readonly Job[];
export type Posts = readonly Post[];

interface Body {
  who: Fighter;
  at: Place;
  /** How much puff is left in them. At nothing they sit down and are out of it. */
  wind: number;
  full: number;
  /** What sort of day they are having, -1 to 1. Known before you give out the jobs. */
  form: number;
  /** Rivals sat down. */
  floored: number;
  /** Friends got back on their feet. */
  tended: number;
}
export interface Stormer extends Body { camp: 'storm'; job: Job }
export interface Holder extends Body { camp: 'hold'; post: Post }
export type Man = Stormer | Holder;

/** `thrown` comes off the wall, `shove` is somebody pushing the ladder over, and `blow` is swords in the yard. */
export type BlowKind = 'arrow' | 'thrown' | 'shove' | 'blow';
export interface Blow { by: string; on: string; kind: BlowKind; landed: boolean; hurt: number; floored: boolean }
export interface Mend { by: string; on: string; /** They were out of it, and now they are not. */ up: boolean; wind: number }

/** Everything that happened in one beat, in the order it should be shown. */
export interface Beat {
  number: number;
  shout: Shout | null;
  mends: readonly Mend[];
  /** Who went where. A knight who tried the ladder and fell off is in `blows` or `slips`. */
  moves: readonly { id: string; from: Place; to: Place }[];
  blows: readonly Blow[];
  /** Tried the ladder and thought better of it. */
  slips: readonly string[];
  /** The gate gave way this beat. */
  broke: boolean;
  /** How far the gate is from falling in, and the flag from coming down, 0 to 1. */
  gate: number;
  flag: number;
  headline: string;
}

export type SiegeWonBy = 'flag' | 'bell' | 'worn out';
export interface SiegeVerdict { winner: Camp; by: SiegeWonBy; text: string }

export interface Siege {
  readonly seed: number;
  /** Your five, then theirs. */
  readonly men: readonly Man[];
  readonly beats: readonly Beat[];
  readonly gate: number;
  readonly flag: number;
  /** A shout still being obeyed, and for how many more beats. */
  readonly heeding: { shout: Shout; beats: number } | null;
  /** Null until it is decided. */
  readonly verdict: SiegeVerdict | null;
}
