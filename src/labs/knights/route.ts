// src/labs/knights/route.ts — all the game's entry point needs from the knights labs.
// Kept apart from their boot files so main.ts never pulls either lab into the first load.
import { releaseBuild } from '../flags';

export const KNIGHTS_LAB_HASH = '#knightslab';
export const JOUST_LAB_HASH = '#joustlab';
export const QUEST_LAB_HASH = '#questlab';
export const RECRUIT_LAB_HASH = '#recruitlab';
export const CONTEST_LAB_HASH = '#contestlab';
export const POPINJAY_LAB_HASH = '#popinjaylab';
export const LIEGE_LAB_HASH = '#liegelab';
export const MELEE_LAB_HASH = '#meleelab';
export const SIEGE_LAB_HASH = '#siegelab';
export const LETTER_LAB_HASH = '#letterlab';

const requested = (hash: string, lab: string): boolean => !releaseBuild() && (hash === lab || hash.startsWith(`${lab}?`));

/** `#knightslab`, with or without options (`#knightslab?knight=iri`). Never in a release build. */
export function knightsLabRequested(hash: string): boolean {
  return requested(hash, KNIGHTS_LAB_HASH);
}

/** `#joustlab`, with or without options (`#joustlab?left=torra&right=bram&seed=12`). Never in a release build. */
export function joustLabRequested(hash: string): boolean {
  return requested(hash, JOUST_LAB_HASH);
}

/** `#questlab`, with or without a seed (`#questlab?seed=12`). Never in a release build. */
export function questLabRequested(hash: string): boolean {
  return requested(hash, QUEST_LAB_HASH);
}

/** `#recruitlab`, with or without options (`#recruitlab?view=gallery&seed=12`). Never in a release build. */
export function recruitLabRequested(hash: string): boolean {
  return requested(hash, RECRUIT_LAB_HASH);
}

/** `#contestlab`, with or without options (`#contestlab?contest=dragons&knight=iri&seed=12`). Never in a release build. */
export function contestLabRequested(hash: string): boolean {
  return requested(hash, CONTEST_LAB_HASH);
}

/** `#popinjaylab`, with or without options (`#popinjaylab?knight=cael&seed=12`). Never in a release build. */
export function popinjayLabRequested(hash: string): boolean {
  return requested(hash, POPINJAY_LAB_HASH);
}

/** `#liegelab`, with or without a seed (`#liegelab?seed=12`). Never in a release build. */
export function liegeLabRequested(hash: string): boolean {
  return requested(hash, LIEGE_LAB_HASH);
}

/** `#meleelab`, with or without options (`#meleelab?place=ffsb&seed=12`). Never in a release build. */
export function meleeLabRequested(hash: string): boolean {
  return requested(hash, MELEE_LAB_HASH);
}

/** `#siegelab`, with or without options (`#siegelab?jobs=rrbaf&seed=12`). Never in a release build. */
export function siegeLabRequested(hash: string): boolean {
  return requested(hash, SIEGE_LAB_HASH);
}

/** `#letterlab`, with or without a seed (`#letterlab?seed=12`). Never in a release build. */
export function letterLabRequested(hash: string): boolean {
  return requested(hash, LETTER_LAB_HASH);
}
