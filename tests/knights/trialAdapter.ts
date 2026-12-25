// In a disposable combined survey #229 replaces this adapter with a scoped runTrial call.
import type { Offer } from '../../src/knights/tourney';

export function withField<T>(run: (levelFor: (offer: Offer, base: number) => number) => T) {
  const arm = process.env['DIFFICULTY_ARM'] ?? 'control';
  if (arm !== 'control' || process.env['DIFFICULTY_CURVE'] || process.env['DIFFICULTY_ARMS']) {
    throw new Error('Install the difficulty overlay in a disposable copy before running a combined survey');
  }
  return { career: run((_, base) => base), arm, curve: 'base' };
}
