// src/labs/knights/route.ts — the one thing the game's entry point needs from the knights lab.
// Kept apart from boot.ts so main.ts never pulls the gallery into the first load.
import { releaseBuild } from '../flags';

export const KNIGHTS_LAB_HASH = '#knightslab';

/** `#knightslab`, with or without options (`#knightslab?knight=iri`). Never in a release build. */
export function knightsLabRequested(hash: string): boolean {
  return !releaseBuild() && (hash === KNIGHTS_LAB_HASH || hash.startsWith(`${KNIGHTS_LAB_HASH}?`));
}
