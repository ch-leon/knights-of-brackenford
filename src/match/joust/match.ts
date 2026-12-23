// src/match/joust/match.ts — a joust from the first pass to the verdict.
//
// A match is plain data and every step returns a new one, so a screen can ride it a pass at a time
// with live calls, a test can run it to the end, and a replay is just an earlier value.
//
// Each pass has its own dice, made from the seed and the pass number, and always throws them in the
// same order. A call changes what the dice mean, never which dice come next.
import { makeRng, type Rng } from '../../utils/rng';
import { isCall, ownCall } from './calls';
import { headline, reasonsFor } from './commentary';
import { attack, outcomeAt, type Rider } from './odds';
import { JOUST_TUNING as T } from './tuning';
import { other, type Call, type Condition, type JoustMatch, type Jouster, type Outcome, type PassResult, type Side, type Strike, type Verdict } from './types';

export interface JoustSetup { seed: number; left: Jouster; right: Jouster }
/** The calls for one pass. A rider without one makes their own. */
export type PassCalls = Partial<Record<Side, Call>>;

const FRESH: Condition = { cracks: 0, spurs: 0 };

export function startJoust({ seed, left, right }: JoustSetup): JoustMatch {
  if (!Number.isInteger(seed)) throw new Error('A joust needs a whole-number seed');
  return { seed: seed >>> 0, riders: { left, right }, condition: { left: FRESH, right: FRESH }, passes: [], score: { left: 0, right: 0 }, verdict: null };
}

export interface PassInfo { number: number; suddenDeath: boolean; label: string }
/** The pass about to be ridden, or the last one if the match is over. */
export function passInfo(m: JoustMatch): PassInfo {
  const number = m.verdict ? m.passes.length : m.passes.length + 1;
  const suddenDeath = number > T.passes;
  return { number, suddenDeath, label: suddenDeath ? 'Sudden death' : `Pass ${number} of ${T.passes}` };
}

const diceFor = (seed: number, pass: number): Rng => makeRng(Math.imul(seed ^ Math.imul(pass, 0x9e3779b1), 0x85ebca6b));

/** Ride one pass. Throws if the match is already decided or a call isn't one of the three. */
export function ridePass(m: JoustMatch, calls: PassCalls = {}): JoustMatch {
  if (m.verdict) throw new Error('This joust is over');
  for (const c of [calls.left, calls.right]) if (c !== undefined && !isCall(c)) throw new Error(`Not a call: ${String(c)}`);
  const { number, suddenDeath } = passInfo(m), dice = diceFor(m.seed, number);
  const rolls = { ownLeft: dice.next(), ownRight: dice.next(), left: dice.next(), right: dice.next(), coin: dice.next() };
  const called = { left: calls.left ?? ownCall(m, 'left', rolls.ownLeft), right: calls.right ?? ownCall(m, 'right', rolls.ownRight) };
  const rider = (side: Side): Rider => ({ who: m.riders[side], call: called[side], condition: m.condition[side] });
  const riders = { left: rider('left'), right: rider('right') }, pressure = number >= T.passes;

  const hits = { left: attack(riders.left, riders.right, pressure), right: attack(riders.right, riders.left, pressure) };
  const outcomes: Record<Side, Outcome> = { left: outcomeAt(hits.left.odds, rolls.left), right: outcomeAt(hits.right.odds, rolls.right) };
  // Both lances good enough for a fall: the heavier one gets there, and the other breaks on the way.
  if (outcomes.left === 'unhorse' && outcomes.right === 'unhorse') {
    outcomes[hits.left.heft === hits.right.heft ? (rolls.coin < 0.5 ? 'left' : 'right') : hits.left.heft > hits.right.heft ? 'right' : 'left'] = 'shatter';
  }
  const strike = (side: Side): Strike => ({
    side, call: called[side], odds: hits[side].odds, roll: rolls[side], outcome: outcomes[side], points: T.points[outcomes[side]],
  });
  const strikes = { left: strike('left'), right: strike('right') }, gap = strikes.left.points - strikes.right.points;
  const edge: Side | null = gap > 0 ? 'left' : gap < 0 ? 'right' : null;
  const fallen: Side | null = outcomes.left === 'unhorse' ? 'right' : outcomes.right === 'unhorse' ? 'left' : null;
  const score = { left: m.score.left + strikes.left.points, right: m.score.right + strikes.right.points };
  const pass: PassResult = {
    number, suddenDeath, calls: called, strikes, outcome: strikes[edge ?? 'left'].outcome, edge, fallen, score,
    headline: headline(strikes, { left: m.riders.left.name, right: m.riders.right.name }, edge, fallen),
    reasons: reasonsFor(riders, strikes, edge, pressure),
  };
  const worn = (side: Side): Condition => ({
    cracks: m.condition[side].cracks + (outcomes[other(side)] === 'crack' ? 1 : 0),
    spurs: m.condition[side].spurs + (called[side] === 'spur' ? 1 : 0),
  });
  return { ...m, passes: [...m.passes, pass], condition: { left: worn('left'), right: worn('right') }, score, verdict: judge(m, pass, rolls.coin) };
}

function judge(m: JoustMatch, pass: PassResult, coin: number): Verdict | null {
  const name = (side: Side): string => m.riders[side].name;
  if (pass.fallen) {
    const winner = other(pass.fallen);
    return { winner, by: 'unhorsing', text: `${name(winner)} wins by unhorsing.` };
  }
  if (pass.number < T.passes) return null;
  const { left, right } = pass.score;
  if (left !== right) {
    const winner: Side = left > right ? 'left' : 'right', tally = `${Math.max(left, right)} to ${Math.min(left, right)}`;
    return pass.suddenDeath
      ? { winner, by: 'sudden death', text: `${name(winner)} wins it in sudden death, ${tally}.` }
      : { winner, by: 'points', text: `${name(winner)} wins, ${tally}.` };
  }
  if (pass.number < T.passes + T.suddenDeathCap) return null;
  const nerve = m.riders.left.stats.nerve - m.riders.right.stats.nerve;
  const winner: Side = nerve === 0 ? (coin < 0.5 ? 'left' : 'right') : nerve > 0 ? 'left' : 'right';
  return { winner, by: 'judges', text: `Still level. The judges give it to ${name(winner)} for nerve.` };
}

/** Calls for a whole match: a list used pass by pass, or a function asked before each one. */
export type CallPlan = readonly Call[] | ((m: JoustMatch) => Call | undefined);

/** Ride a match to its verdict. A rider with no plan, or whose list runs out, makes their own calls. */
export function simulateJoust(setup: JoustSetup, plans: Partial<Record<Side, CallPlan>> = {}): JoustMatch {
  let m = startJoust(setup);
  const ask = (plan: CallPlan | undefined): Call | undefined => (typeof plan === 'function' ? plan(m) : plan?.[m.passes.length]);
  while (!m.verdict) {
    const left = ask(plans.left), right = ask(plans.right);
    m = ridePass(m, { ...(left ? { left } : {}), ...(right ? { right } : {}) });
  }
  return m;
}
