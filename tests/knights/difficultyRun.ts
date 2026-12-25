// One synchronous play() per worker. The test-only overlay calls this for the draw, the preview and the bot.
import { trialLevels, type Trial } from './competitionDifficulty';
import type { Offer } from '../../src/knights/tourney/types';

export type Visit = { season: number; hosted: boolean; event: string; id: string; eligible: boolean; base: number; field: number; selection: number };
let current: { trial: Trial; visits: Visit[] } | undefined;

export function runTrial<T>(trial: Trial, run: () => T) {
  if (current) throw new Error('Do not nest difficulty trials');
  const visits: Visit[] = [];
  current = { trial, visits };
  try { return { career: run(), visits }; }
  finally { current = undefined; }
}

export const fieldLevel = (o: Offer, base: number): number => current ? trialLevels(o, base, current.trial).field : base;

export function entryLevel(o: Offer, base: number, eligible: boolean): number {
  if (!current) return base;
  const levels = trialLevels(o, base, current.trial);
  current.visits.push({ season: o.season, hosted: !!o.hosted, id: o.id, event: o.competition, eligible, base, ...levels });
  return levels.selection;
}
