// src/knights/archery/odds.ts — how an archer, a stand and the wind become a chance, and which stand is wise.
import { ARCHERY_TUNING as T } from './tuning';
import { STANDS, type ArcherStats, type Stand, type Turn } from './types';

/** How much each thing tips the shot. Above zero helps. */
export interface Pull { aim: number; wind: number; nerve: number }
export function pulls(s: ArcherStats, stand: Stand, wind: number, pressure: boolean): Pull {
  return {
    aim: (s.archery - 50) * T.archery,
    wind: -wind * T.stands[stand].windage * Math.exp(-(s.strength - 50) * T.strength) || 0,
    nerve: pressure ? (s.piety - 50) * T.piety : 0,
  };
}

/** The chance of a hit. Honest: the arrow uses the same sum. */
export function hitChance(s: ArcherStats, stand: Stand, wind: number, pressure: boolean): number {
  const { hit } = T.stands[stand], { aim, wind: blown, nerve } = pulls(s, stand, wind, pressure);
  return 1 / (1 + ((1 - hit) / hit) * Math.exp(-(aim + blown + nerve)));
}

/** One good hit could end it. */
export const isPressure = (left: number): boolean => left <= T.stands.far.feathers;

/** How good an archer is, in one number. Weighted by how much each stat moves a contest. */
export const marksmanship = (s: ArcherStats): number => Math.round(s.archery * T.rating.archery + s.strength * T.rating.strength + s.piety * T.rating.piety);

type Ahead = readonly (readonly number[])[];
const known = new Map<number, Ahead>();
/**
 * `[left][k]`: the chance of bringing the parrot down for whoever shoots k turns from now, with `left`
 * feathers on it, when everybody is this good, chooses well, and the air is still.
 */
function aheadFor(field: number): Ahead {
  const level = Math.round(field / 5) * 5, seen = known.get(level);
  if (seen) return seen;
  const all: ArcherStats = { archery: level, strength: level, piety: level }, n = T.archers, table: number[][] = [];
  for (let left = 0; left <= T.feathers; left++) {
    let row = Array.from({ length: n }, () => 1 / n);
    const after = (stand: Stand, k: number): number => {
      const { feathers } = T.stands[stand], p = hitChance(all, stand, 0, isPressure(left)), next = (k + n - 1) % n;
      return p * (feathers >= left ? (k ? 0 : 1) : table[left - feathers]![next]!) + (1 - p) * row[next]!;
    };
    // A miss leaves the same parrot for the next archer, so the row leans on itself until it settles.
    for (let i = 0; left && i < 200; i++) {
      const best = STANDS.reduce((a, b) => (after(b, 0) > after(a, 0) ? b : a));
      row = row.map((_, k) => after(best, k));
    }
    table.push(row);
  }
  known.set(level, table);
  return table;
}

/** Roughly how likely the archer is to win from here if they choose this stand now. */
export function promise({ left, field, chances }: Turn, stand: Stand): number {
  const { feathers } = T.stands[stand], p = chances[stand], next = T.archers - 1, ahead = aheadFor(field);
  return p * (feathers >= left ? 1 : ahead[left - feathers]![next]!) + (1 - p) * ahead[left]![next]!;
}
export const wisest = (turn: Turn): Stand => STANDS.reduce((a, b) => (promise(turn, b) > promise(turn, a) ? b : a));
/** How likely an archer is to choose each stand when left to themselves. Fair to show: it never sees an arrow to come. */
export function leanings(turn: Turn): Record<Stand, number> {
  const [near, middle, far] = STANDS.map((x) => Math.exp(promise(turn, x) * T.sense)) as [number, number, number], sum = near + middle + far;
  return { near: near / sum, middle: middle / sum, far: far / sum };
}
