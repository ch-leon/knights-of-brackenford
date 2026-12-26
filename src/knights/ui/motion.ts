// src/knights/ui/motion.ts — every shake and flash, and the calm version of each.
//
// Calm is the phone's own "Reduce motion" setting. A calm hit is still a hit: a gold edge swells
// and fades where the shake would be, and a flash becomes a slow, faint tint. Nothing moves.
//
// `shakeAt` and `flashAt` are plain sums, for a scene that draws itself on a canvas. `shake` and
// `flash` do the same to a piece of the page.

export const CALM_QUERY = '(prefers-reduced-motion: reduce)';

/** Read as each effect starts, so turning the setting on takes hold at once. */
export function isCalm(): boolean {
  return typeof matchMedia === 'function' && matchMedia(CALM_QUERY).matches;
}

/** How far each shake travels at its start, in px of whatever is drawing it. */
export const SHAKES = { nudge: 2, knock: 5, crash: 9 } as const;
export type Shake = keyof typeof SHAKES;

export const SHAKE_MS = 340;
/** One full swing. */
const SWING_MS = 85;
export const FLASH = {
  full: { ms: 220, peak: 0.6 },
  calm: { ms: 700, peak: 0.16 },
} as const;
/**
 * The least time between two flashes, for everybody. More than three in a second can set off a
 * seizure (WCAG 2.3.1), and hits do come in runs.
 */
export const FLASH_GAP_MS = 400;
export const CALM_EDGE_MS = 700;

export interface Jolt {
  x: number;
  y: number;
  /** How strongly to draw the gold edge, 0 to 1. Only ever above 0 when calm. */
  edge: number;
}
const STILL: Jolt = { x: 0, y: 0, edge: 0 };

/** Up fast, then away slowly. 0 at both ends. */
function swell(part: number): number {
  return part <= 0 || part >= 1 ? 0 : part < 0.2 ? part / 0.2 : (1 - part) / 0.8;
}

export function shakeAt(size: Shake, sinceMs: number, calm: boolean): Jolt {
  if (calm) {
    const edge = swell(sinceMs / CALM_EDGE_MS) * (SHAKES[size] / SHAKES.crash);
    return edge > 0 ? { x: 0, y: 0, edge } : STILL;
  }
  if (sinceMs < 0 || sinceMs >= SHAKE_MS) return STILL;
  const left = SHAKES[size] * (1 - sinceMs / SHAKE_MS) ** 2, turn = (sinceMs / SWING_MS) * Math.PI * 2;
  return { x: Math.cos(turn) * left, y: Math.sin(turn * 1.5) * left * 0.5, edge: 0 };
}

/** How solid the flash is, 0 to 1. */
export function flashAt(sinceMs: number, calm: boolean): number {
  const { ms, peak } = calm ? FLASH.calm : FLASH.full;
  if (sinceMs < 0 || sinceMs >= ms) return 0;
  return calm ? peak * swell(sinceMs / ms) : peak * (1 - sinceMs / ms);
}

/** Lets a flash through only if the last one it let through was long enough ago. */
export function flashGate(gapMs: number = FLASH_GAP_MS): (now: number) => boolean {
  let last = -Infinity;
  return (now) => {
    if (now - last < gapMs) return false;
    last = now;
    return true;
  };
}

const STEPS = 16;
const sample = (ms: number, frame: (since: number) => Keyframe): Keyframe[] =>
  Array.from({ length: STEPS + 1 }, (_, i) => frame((ms * i) / STEPS));

/** Shake a panel, or glow its edge when calm. Tests and old browsers without animation do nothing. */
export function shake(node: HTMLElement, size: Shake = 'knock', calm = isCalm()): Animation | null {
  if (typeof node.animate !== 'function') return null;
  const ms = calm ? CALM_EDGE_MS : SHAKE_MS;
  return node.animate(sample(ms, (since) => {
    const j = shakeAt(size, since, calm);
    return calm ? { boxShadow: `inset 0 0 0 4px rgb(244 198 83 / ${j.edge.toFixed(3)})` } : { transform: `translate(${j.x.toFixed(2)}px, ${j.y.toFixed(2)}px)` };
  }), { duration: ms });
}

/** One gate for the whole page: two panels flashing by turns is still a strobe. */
export const pageGate = flashGate();

/** Flash a panel, or tint it when calm. The panel needs a CSS `position`. Null if one has only just gone. */
export function flash(node: HTMLElement, calm = isCalm()): Animation | null {
  if (typeof node.animate !== 'function' || !pageGate(performance.now())) return null;
  const ms = (calm ? FLASH.calm : FLASH.full).ms, light = document.createElement('i');
  light.className = 'kn-flash';
  light.setAttribute('aria-hidden', 'true');
  node.append(light);
  const run = light.animate(sample(ms, (since) => ({ opacity: flashAt(since, calm) })), { duration: ms });
  const done = (): void => light.remove();
  run.onfinish = done;
  run.oncancel = done;
  return run;
}
