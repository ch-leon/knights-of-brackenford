// A single anticipation, accent or follow-through. Zero outside its window.
export function beat(ms: number, from: number, peak: number, to: number): number {
  if (ms <= from || ms >= to) return 0;
  const t = ms < peak ? (ms - from) / (peak - from) : (to - ms) / (to - peak);
  return t * t * (3 - 2 * t);
}
