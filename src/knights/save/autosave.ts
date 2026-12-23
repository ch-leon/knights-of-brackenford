// src/knights/save/autosave.ts — saves an open house without the player asking.

import type { Failed, HouseChange, OpenHouse, SaveProblem, SaveResult } from './saves';

/** The page events autosave listens to; tests pass fakes. */
export interface AutosavePage {
  doc: EventTarget & { readonly visibilityState: string };
  win: EventTarget & { readonly location: { reload(): void } };
}

export interface Autosave {
  /** Something changed. However many changes one tap makes, they are saved once, right after it. */
  changed(): void;
  /** Save before going on: before each joust pass, and with a competition's result. */
  now(): SaveResult;
  /** Stop, after saving any change still waiting. Call it before closing the house. */
  stop(): void;
}

/**
 * Save `house` whenever it changes, and whenever the player leaves: switches app, locks the
 * phone or closes the tab. `collect` gathers the whole house as it stands. Every save that
 * fails goes to `onProblem`, because the player has to know, and every one that works to `onSaved`.
 */
export function startAutosave(house: OpenHouse, collect: () => HouseChange, onProblem: (problem: Failed<SaveProblem>) => void,
  page: AutosavePage = { doc: document, win: window }, onSaved: () => void = () => undefined): Autosave {
  let queued = false;
  let stopped = false;
  let left = false;

  const now = (): SaveResult => {
    queued = false;
    const result = house.save(collect());
    if (result.ok) onSaved(); else onProblem(result);
    return result;
  };
  const onVisibility = (): void => { if (page.doc.visibilityState === 'hidden' && !left) now(); };
  const onPagehide = (): void => {
    if (left) return;
    left = true;
    try { now(); } finally { house.close(); }
  };
  // Back to a page the browser kept frozen. Its lock is gone and another tab may have played on.
  const onPageshow = (event: Event): void => { if (left && (event as PageTransitionEvent).persisted) page.win.location.reload(); };

  page.doc.addEventListener('visibilitychange', onVisibility);
  page.win.addEventListener('pagehide', onPagehide);
  page.win.addEventListener('pageshow', onPageshow);
  return {
    changed() {
      if (queued || stopped) return;
      queued = true;
      queueMicrotask(() => { if (queued && !stopped) now(); });
    },
    now,
    stop() {
      if (queued) now();
      stopped = true;
      page.doc.removeEventListener('visibilitychange', onVisibility);
      page.win.removeEventListener('pagehide', onPagehide);
      page.win.removeEventListener('pageshow', onPageshow);
    },
  };
}
