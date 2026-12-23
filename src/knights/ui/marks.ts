// src/knights/ui/marks.ts — the symbol that goes with every good, bad or mixed thing, so nobody has
// to tell green from red. Each has its own outline, and its own word for a screen reader.
//
// None of them points up or down. Two more weeks hurt is a plus sign and bad news, and an arrow would
// have to pick one. They are drawn, not typed: a phone may turn a typed arrow into an emoji or a blank box.

export const TONES = ['good', 'bad', 'mixed'] as const;
export type Tone = (typeof TONES)[number];

export type MarkId = Tone | 'chosen' | 'locked';

/** Filled paths on a 12 by 12 grid, with holes where two overlap. */
export const MARKS: Readonly<Record<MarkId, { path: string; word: string }>> = {
  good: { path: 'M.8 6.6 2.6 4.8 4.9 7.1 9.6 1.9 11.4 3.7 4.9 10.7Z', word: 'Good' },
  bad: { path: 'M6 .4 11.9 11.2H.1ZM5.2 4.2v3.4h1.6V4.2ZM5.2 8.5v1.5h1.6V8.5Z', word: 'Bad' },
  mixed: { path: 'M0 6 4 2v2.5h4V2l4 4-4 4V7.5H4V10Z', word: 'Good and bad' },
  chosen: { path: 'M6 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z', word: 'Chosen' },
  locked: { path: 'M3 5V4a3 3 0 0 1 6 0v1h1.5v6.5h-9V5Zm1.7 0h2.6V4a1.3 1.3 0 0 0-2.6 0Z', word: 'Not yet' },
};

const SVG = 'http://www.w3.org/2000/svg';

/** The symbol, hidden from screen readers: whatever it sits in says the word. It grows with the text beside it. */
export function mark(id: MarkId): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'kn-mark');
  svg.setAttribute('viewBox', '0 0 12 12');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', MARKS[id].path);
  svg.append(path);
  return svg;
}

/** Which way a change points. No change has no tone, so it gets no symbol and no colour. */
export function toneOf(change: number): Tone | null {
  return change > 0 ? 'good' : change < 0 ? 'bad' : null;
}

/** "+3", "−2" (a real minus, as wide as the plus) or "0". */
export function signed(change: number): string {
  return change > 0 ? `+${change}` : change < 0 ? `−${-change}` : '0';
}
