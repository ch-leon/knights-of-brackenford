// src/match/joust/calls.ts — the three calls, what they beat, and how the rival picks theirs.
import { allowedCalls, effectsOn, rulesOf } from './effects';
import { spursIn } from './kit';
import { JOUST_TUNING as T } from './tuning';
import { CALLS, other, type Call, type JoustMatch, type Side } from './types';

export interface CallInfo { id: Call; name: string; gain: string; risk: string }

export const CALL_INFO: Readonly<Record<Call, CallInfo>> = {
  high: { id: 'high', name: 'Aim high', gain: 'Best chance of a fall', risk: 'Easier to miss' },
  brace: { id: 'brace', name: 'Set shield', gain: 'Hard to unseat', risk: 'Softer hit' },
  spur: { id: 'spur', name: 'Spur on', gain: 'Hits hardest', risk: 'Open seat, tires horse' },
};

/** Over the shield, on to the shield, in under the high lance: each call beats exactly one other. */
export const BEATS: Readonly<Record<Call, Call>> = { high: 'brace', brace: 'spur', spur: 'high' };

/** The call that beats this one. */
export const counterTo = (call: Call): Call => CALLS.find((c) => BEATS[c] === call)!;

export const isCall = (v: unknown): v is Call => typeof v === 'string' && (CALLS as readonly string[]).includes(v);

/** 1 if `mine` beats `theirs`, -1 if it is beaten, 0 if they match. */
export function callEdge(mine: Call, theirs: Call): 1 | 0 | -1 {
  return BEATS[mine] === theirs ? 1 : BEATS[theirs] === mine ? -1 : 0;
}

/**
 * How likely a rider is to make each call when left to themselves: their build, the state of their
 * horse and shield, the score, what they saw last pass, and any habit an effect gives them. It never sees the call being made now,
 * so showing it to the player is a fair read and not a peek.
 */
export function leanings(m: JoustMatch, side: Side): Record<Call, number> {
  const h = T.habit, s = m.riders[side].stats, worn = m.condition[side], lead = m.score[side] - m.score[other(side)];
  const late = m.passes.length >= T.passes - 1, last = m.passes[m.passes.length - 1];
  // They lean on what they are best at, measured against themselves: a great knight has habits too.
  const w: Record<Call, number> = { high: s.melee, brace: s.defense, spur: (s.strength + s.speed) / 2 }, usual = (w.high + w.brace + w.spur) / 3;
  for (const c of CALLS) w[c] = Math.max(h.floor, 1 + (w[c] - usual) * h[c]);
  w.spur *= h.tired ** spursIn(m.riders[side].kit, worn);
  w.brace *= h.cracked ** worn.cracks;
  if (late && lead < 0) w.high *= h.chasing;
  if (late && lead > 0) w.brace *= h.leading;
  if (last) w[counterTo(last.calls[other(side)])] *= h.counter;
  for (const { rule } of rulesOf(effectsOn(m, side), 'lean')) {
    const to = rule.to === 'again' ? last?.calls[side] : rule.to === 'theirs' ? last?.calls[other(side)] : rule.to;
    if (to) w[to] *= rule.times;
  }
  const allowed = allowedCalls(m, side);
  for (const c of CALLS) if (!allowed.includes(c)) w[c] = 0;
  const sum = w.high + w.brace + w.spur;
  return { high: w.high / sum, brace: w.brace / sum, spur: w.spur / sum };
}

/** The call a rider is most likely to make. */
export function likelyCall(m: JoustMatch, side: Side): Call {
  const w = leanings(m, side);
  return CALLS.reduce((best, c) => (w[c] > w[best] ? c : best));
}

/** Turn a die (0 to 1) into the rider's own call. */
export function ownCall(m: JoustMatch, side: Side, roll: number): Call {
  const w = leanings(m, side);
  if (!w.spur) return roll < w.high ? 'high' : 'brace';
  return roll < w.high ? 'high' : roll < w.high + w.brace ? 'brace' : 'spur';
}
