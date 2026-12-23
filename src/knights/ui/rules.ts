// src/knights/ui/rules.ts — reads a stylesheet and lists what would be uncomfortable on a phone.
// For tests: put a new screen's CSS through it and expect an empty list. No DOM.
import { MIN_TEXT_PX } from './tokens';

/** A length at the start of a font size: `12px`, `.75rem`, `clamp(…` and `var(…` are left to the reader. */
const LENGTH = /^(\d*\.?\d+)(px|rem|em|pt|vw|vh|%)$/;

function sizeProblem(size: string): string | null {
  const m = LENGTH.exec(size);
  if (!m) return null;
  const n = Number(m[1]), unit = m[2]!;
  if (unit === 'rem') return n * 16 < MIN_TEXT_PX ? `${n * 16}px is under ${MIN_TEXT_PX}px` : null;
  return unit === 'em' || unit === '%' ? 'its real size depends on where it sits: use a --kn-text step' : 'ignores Text size: use a --kn-text step';
}

/** Every comfort rule `css` breaks, in words, with the declaration that breaks it. */
export function comfortProblems(css: string): string[] {
  const found: string[] = [], plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of plain.matchAll(/(?:^|[;{\s])(font|font-size)\s*:\s*([^;}]+)/g)) {
    // In the shorthand, the size is the part before the slash, or the first length.
    const size = m[1] === 'font' ? m[2]!.split(/\s+/).map((w) => w.split('/')[0]!).find((w) => LENGTH.test(w)) : m[2]!.trim();
    const problem = size === undefined ? null : sizeProblem(size);
    if (problem) found.push(`${m[1]}: ${m[2]!.trim()} (${problem})`);
  }
  if (/(?:^|[;{\s])(animation|animation-name)\s*:\s*(?!none)/.test(plain) && !plain.includes('prefers-reduced-motion')) found.push('an animation with no calm version (prefers-reduced-motion)');
  return found;
}
