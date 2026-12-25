// Test-only rules for the ten-season survey. Supply the level returned by numbersOf(offer).
export type Curve = 'half' | 'capped' | 'protectLocal';
export type Arm = 'control' | 'field' | 'selection' | 'both';
export interface Trial { curve: Curve; arm: Arm }
interface Fixture { season: number; competition: string; hosted?: unknown }

/** Keep the bot's decision to enter independent of which opponents are drawn. */
export function trialLevels(offer: Fixture, base: number, trial?: Trial): { field: number; selection: number } {
  if (!Number.isSafeInteger(offer.season) || offer.season < 1) throw new RangeError('Expected a season starting at 1');
  if (!Number.isFinite(base)) throw new RangeError('Expected a finite competition level');
  const unchanged = { field: base, selection: base };
  if (!trial || trial.arm === 'control' || offer.hosted || offer.competition === 'novices') return unchanged;
  if (trial.curve === 'protectLocal' && base < 45) return unchanged;

  // No rounding. At season ten the capped and uncapped curves meet, then diverge.
  const rise = (offer.season - 1) * 0.5;
  const raised = base + (trial.curve === 'half' ? rise : Math.min(4.5, rise));
  return {
    field: trial.arm === 'selection' ? base : raised,
    selection: trial.arm === 'field' ? base : raised,
  };
}
