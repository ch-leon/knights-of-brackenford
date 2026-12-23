// src/knights/postcard/text.ts — fitting words into a space, given how wide they come out.
export type Measure = (text: string, size: number) => number;

/** Break into lines no wider than `width`. A word too long for a line gets one to itself, and is cut with an ellipsis. */
export function wrap(text: string, width: number, size: number, measure: Measure): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const longer = line ? `${line} ${word}` : word;
    if (measure(longer, size) <= width) { line = longer; continue; }
    if (line) lines.push(line);
    line = measure(word, size) <= width ? word : clip(word, width, size, measure);
  }
  if (line) lines.push(line);
  return lines;
}

function clip(text: string, width: number, size: number, measure: Measure): string {
  const letters = [...text];
  while (letters.length > 1 && measure(`${letters.join('')}…`, size) > width) letters.pop();
  return `${letters.join('').trimEnd()}…`;
}

/** The biggest of `sizes` (biggest first) that fits in `most` lines. If none does, the smallest, with the rest left off. */
export function fit(text: string, width: number, most: number, sizes: readonly number[], measure: Measure): { size: number; lines: string[] } {
  for (const size of sizes) { const lines = wrap(text, width, size, measure); if (lines.length <= most) return { size, lines }; }
  const size = sizes[sizes.length - 1]!, lines = wrap(text, width, size, measure).slice(0, most);
  lines[most - 1] = clip(`${lines[most - 1]!}…`.replace(/…+$/, ' '), width, size, measure);
  return { size, lines };
}
