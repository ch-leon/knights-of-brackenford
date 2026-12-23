// src/knights/save/plain.ts — will this value come back from a save exactly as it went in?

/**
 * What is wrong with `value` as save data, or null when nothing is. JSON turns NaN into null
 * and a Map into {} without a word, so both are refused here instead. An object field set to
 * undefined is fine: it comes back missing.
 */
export function plainProblem(value: unknown): string | null {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? null : `is ${value}`;
  if (typeof value !== 'object') return `is ${typeof value}`;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const problem = plainProblem(value[i]);
      if (problem) return `[${i}] ${problem}`;
    }
    return null;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  if (proto !== null && proto !== Object.prototype) return `is a ${(value as object).constructor?.name ?? 'class instance'}`;
  for (const [key, field] of Object.entries(value)) {
    if (field === undefined) continue;
    const problem = plainProblem(field);
    if (problem) return `.${key} ${problem}`;
  }
  return null;
}
