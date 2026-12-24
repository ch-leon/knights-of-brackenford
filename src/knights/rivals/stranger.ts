// src/knights/rivals/stranger.ts — who the Masked Stranger is, what gives them away, and how the mask comes off.
//
// One case at a time. Every meeting gives a true clue, and beating them ends the case. If nobody beats them
// this season they are back in the next with the same face under the mask. After a reveal somebody new
// puts it on. The mask changes nothing about the joust: the field picks how well they ride, as it always has.
import { HOUSES, type HouseId } from '../../art/knights/palette';
import type { Build } from '../../art/knights/roster';
import type { Order } from '../people';
import { branch, chance } from '../people/roll';
import type { RivalHouse } from '../tourney';
import { BAKER, CLUES, COLD, REVEALS } from './strangerWords';
import { RIVALS_TUNING as T } from './tuning';

/** Somebody who has left your house, and all there is to know them by. */
export interface OldKnight { id: string; name: string; title: string; order: Order; build: Build }

export interface StrangerState {
  /** Who it is, once you have met them, so nothing that happens later can change it. An id from `suspects`. */
  who: string | null;
  /** Meetings in this case that the mask came through. */
  met: number;
  /** Who lived here this morning, to notice when somebody goes. */
  home: readonly OldKnight[];
  /** Everyone who has left, in the order they went. */
  old: readonly OldKnight[];
  /** Solved cases, oldest first. */
  unmasked: readonly { who: string; title: string; by: string; season: number; week: number }[];
}
export const newMystery = (home: readonly OldKnight[] = []): StrangerState => ({ who: null, met: 0, home, old: [], unmasked: [] });

export interface Suspect {
  id: string;
  kind: 'rival' | 'old' | 'baker';
  title: string;
  /** What the clues are about: `early` is a name from A to M. The baker has no class, and neither they nor your old knights ride for a rival. */
  early: boolean;
  build: Build;
  order: Order | null;
  house: HouseId | null;
}
/** What the mystery is worked out from: the house's own seed, and the rivals it meets. */
export interface Scene { seed: number; rivals: readonly RivalHouse[] }

const THE_BAKER: Suspect = { id: 'baker', kind: 'baker', title: BAKER, early: true, build: 'heavy', order: null, house: null };

const isEarly = (name: string): boolean => name[0]!.toUpperCase() <= 'M';
/** Everybody it could be, before any clues. */
export function suspects(s: StrangerState, { rivals }: Scene): Suspect[] {
  return [
    ...rivals.flatMap((h) => h.riders).map((r): Suspect => ({ id: r.id, kind: 'rival', title: r.title, early: isEarly(r.name), build: r.look.build, order: r.order, house: r.house })),
    // Somebody who used to be yours and rides for a rival now is one person, not two.
    ...s.old.filter((k) => !rivals.some((h) => h.riders.some((r) => r.id === k.id))).map((k): Suspect => ({ id: k.id, kind: 'old', title: k.title, early: isEarly(k.name), build: k.build, order: k.order, house: null })),
    THE_BAKER,
  ];
}

/** Who it is. Don't show anybody. */
export function culprit(s: StrangerState, scene: Scene): Suspect {
  const all = suspects(s, scene), known = all.find((x) => x.id === s.who);
  if (known) return known;
  const rng = branch(scene.seed, `stranger ${s.unmasked.length}`), baker = chance(rng, T.stranger.baker), returning = chance(rng, T.stranger.old);
  // Nobody is caught twice, and nobody can be under the mask and asleep upstairs.
  const free = all.filter((x) => !s.unmasked.some((u) => u.who === x.id) && !s.home.some((k) => k.id === x.id));
  const of = (kind: Suspect['kind']): Suspect[] => free.filter((x) => x.kind === kind);
  const from = [baker ? of('baker') : [], returning ? of('old') : [], of('rival')].find((f) => f.length);
  return from ? rng.pick(from) : THE_BAKER;
}

/** What each clue is about, in the order they turn up: the ones that prove least come first. */
const ASKED = ['build', 'early', 'order', 'house'] as const;
function clue(x: Suspect, n: number): string {
  switch (ASKED[n]) {
    case 'build': return CLUES.build(x.build);
    case 'early': return CLUES.early(x.early);
    case 'order': return CLUES.order(x.order);
    case 'house': return x.house ? CLUES.house(HOUSES[x.house].name) : x.kind === 'old' ? CLUES.yours : CLUES.apron;
    default: return COLD[(n - ASKED.length) % COLD.length]!;
  }
}

export interface CaseNotes {
  /** Which meeting this is, from 1. */
  meeting: number;
  /** What you have noticed so far, oldest first. */
  clues: readonly string[];
  /** Everybody it could still be. The right one is always among them. */
  suspects: readonly Suspect[];
  /** How many people it can't be any more. */
  ruledOut: number;
}
/** The case so far. `meeting` is true while you are facing them, which is when the newest clue turns up. */
export function caseNotes(s: StrangerState, scene: Scene, meeting = false): CaseNotes {
  const who = culprit(s, scene), seen = s.met + (meeting ? 1 : 0), asked = ASKED.slice(0, seen);
  const fits = (x: Suspect): boolean => asked.every((q) => x[q] === who[q]) && (!asked.includes('house') || x.kind === who.kind);
  const caught = (x: Suspect): boolean => x.id !== who.id && s.unmasked.some((u) => u.who === x.id);
  const all = suspects(s, scene), left = all.filter((x) => fits(x) && !caught(x));
  return { meeting: seen, clues: Array.from({ length: seen }, (_, n) => clue(who, n)), suspects: left, ruledOut: all.length - left.length };
}

export interface Met { state: StrangerState; kind: 'clue' | 'unmasked'; line: string }
/** After the joust: another clue for the pile or, if `won`, a face. Call it once for each finished meeting. */
export function meetStranger(s: StrangerState, scene: Scene, { won, by, season, week }: { won: boolean; by: string; season: number; week: number }): Met {
  const who = culprit(s, scene);
  if (!won) return { state: { ...s, who: who.id, met: s.met + 1 }, kind: 'clue', line: clue(who, s.met) };
  const line = branch(scene.seed, `reveal ${s.unmasked.length}`).pick<string>(REVEALS[who.kind]).replace(/{who}/g, who.title).replace(/{name}/g, by);
  return { state: { ...s, who: null, met: 0, unmasked: [...s.unmasked, { who: who.id, title: who.title, by, season, week }] }, kind: 'unmasked', line };
}

/** Each morning: anybody who was here yesterday and isn't now has become an old knight of yours. */
export function whoLeft(s: StrangerState, home: readonly OldKnight[]): StrangerState {
  const gone = s.home.filter((k) => !home.some((h) => h.id === k.id) && !s.old.some((o) => o.id === k.id));
  return { ...s, home, old: gone.length ? [...s.old, ...gone] : s.old };
}
