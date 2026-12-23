// src/knights/ui/oneTap.ts — a double tap is one tap. Without this, the second tap of a double lands on
// whatever the first one put under the finger: "Sure?" after Delete, or a call after Ride.

export interface Tap { at: number; x: number; y: number; /** The button, or whatever was tapped. */ on: unknown }

/** The second tap of a double comes this soon and this close. Nobody has read a new button by then. */
export const DOUBLE = { ms: 400, px: 30 } as const;

/** Says of each tap in turn whether it is the end of a double that has landed on something new. */
export function doubles(): (tap: Tap) => boolean {
  let last: Tap | null = null;
  return (tap) => {
    const was = last, soon = was !== null && tap.at - was.at < DOUBLE.ms && Math.hypot(tap.x - was.x, tap.y - was.y) < DOUBLE.px;
    // Tapping one button quickly is fine. The wait runs from the last tap that counted: if an ignored one
    // started it again, somebody tapping away at a button would never get through.
    const stray = soon && was.on !== tap.on;
    if (!stray) last = tap;
    return stray;
  };
}

/** One for the whole page: "Move in" swaps the title for the village between two taps. */
const stray = doubles();

/** Everything inside `root` gets one tap at a time. Keys and screen readers are left alone. */
export function oneTapAtATime(root: HTMLElement): void {
  root.addEventListener('click', (e) => {
    if (e.detail === 0) return;
    const at = e.target as Element;
    if (stray({ at: e.timeStamp, x: e.clientX, y: e.clientY, on: at.closest('button') ?? at })) { e.stopPropagation(); e.preventDefault(); }
  }, true);
}
