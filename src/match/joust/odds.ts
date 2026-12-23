// src/match/joust/odds.ts — how two riders and two calls become the chance of each outcome.
import { callEdge } from './calls';
import { JOUST_TUNING as T, type CallKnobs } from './tuning';
import { OUTCOMES, type Call, type Condition, type Jouster, type Odds, type Outcome } from './types';

export interface Rider {
  who: Jouster;
  call: Call;
  condition: Condition;
  /** Multiplies the call's edge when they have it, and when it is against them. 1 each unless an effect says so. */
  edge?: { won: number; lost: number };
}
export interface Attack {
  odds: Odds;
  /** How hard the lance bites if it lands. */
  heft: number;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const knobs = (call: Call): CallKnobs => T.calls[call];

/** One lance: `me` striking at `them`. `pressure` is on in the last pass and in sudden death. */
export function attack(me: Rider, them: Rider, pressure: boolean): Attack {
  const a = me.who.stats, d = them.who.stats, mine = knobs(me.call), theirs = knobs(them.call);
  const beat = callEdge(me.call, them.call);
  const edge = beat > 0 ? (me.edge?.won ?? 1) * (them.edge?.lost ?? 1) : beat < 0 ? -(me.edge?.lost ?? 1) * (them.edge?.won ?? 1) : 0;
  const land = clamp(
    T.aim.base + (a.melee - 50) * T.aim.melee - (d.speed - 50) * T.aim.rivalSpeed + mine.aim + edge * T.aim.edge
      + (pressure ? (a.nerve - 50) * T.aim.nerve : 0),
    T.aim.min, T.aim.max);
  const tired = me.call === 'spur' ? me.condition.spurs * T.tired : 0;
  const heft = (a.strength - 50) * T.heft.strength + (a.speed - 50) * T.heft.speed + mine.force - tired
    - (d.defense - 50) * T.heft.defense - theirs.guard + them.condition.cracks * T.heft.cracked + edge * T.heft.edge;

  const weigh = (o: Exclude<Outcome, 'miss'>): number =>
    T.landed[o] * Math.exp(heft * T.lift[o]) * (mine.strike[o] ?? 1) * (theirs.against[o] ?? 1);
  const w = { glance: weigh('glance'), shatter: weigh('shatter'), crack: weigh('crack'), unhorse: weigh('unhorse') };
  const share = land / (w.glance + w.shatter + w.crack + w.unhorse);
  return { heft, odds: { miss: 1 - land, glance: w.glance * share, shatter: w.shatter * share, crack: w.crack * share, unhorse: w.unhorse * share } };
}

/** Read a die (0 to 1) up through the odds, worst outcome first. */
export function outcomeAt(odds: Odds, roll: number): Outcome {
  let sum = 0;
  for (const o of OUTCOMES) { sum += odds[o]; if (roll < sum) return o; }
  return 'unhorse';
}

/** The chance of doing at least this well. */
export function chanceOf(odds: Odds, outcome: Outcome): number {
  return OUTCOMES.slice(OUTCOMES.indexOf(outcome)).reduce((sum, o) => sum + odds[o], 0);
}
