// src/match/joust/match.ts — a joust from the first pass to the verdict.
//
// A match is plain data and every step returns a new one, so a screen can ride it a pass at a time
// with live calls, a test can run it to the end, and a replay is just an earlier value.
//
// Each pass has its own dice, made from the seed and the pass number, and always throws them in the
// same order. A call changes what the dice mean, never which dice come next.
import { isCall, ownCall } from './calls';
import { headline, reasonsFor } from './commentary';
import { diceFor } from './dice';
import { allowedCalls, askable, effectsOn, fired, ownAsk, rulesOf, type Effect, type Fired } from './effects';
import { firstOf, smarts, staysOn } from './kit';
import { attack, outcomeAt, type Attack, type Rider } from './odds';
import { JOUST_TUNING as T } from './tuning';
import { OUTCOMES, other, SIDES, type Call, type Condition, type JoustMatch, type Jouster, type Outcome, type PassResult, type Side, type Strike, type Verdict } from './types';

export interface JoustSetup { seed: number; left: Jouster; right: Jouster }
/** A call, or a call and something to ask for with it: `high+long-goodbye`. Plain text, so a list of them is all a save needs. */
export type FullCall = Call | `${Call}+${string}`;
export const withAsk = (call: Call, id?: string): FullCall => (id ? `${call}+${id}` : call);
/** What a rider did in a pass, in the words that would do it again. */
export const fullCallOf = (p: PassResult, side: Side): FullCall => withAsk(p.calls[side], p.asked?.[side]);
/** The calls for one pass. A rider without one makes their own, and asks for what they like. */
export type PassCalls = Partial<Record<Side, FullCall>>;
function read(said: FullCall | undefined): { call?: Call; ask?: string } {
  if (said === undefined) return {};
  const [call, ...rest] = String(said).split('+');
  if (!isCall(call)) throw new Error(`Not a call: ${String(said)}`);
  return rest.length ? { call, ask: rest.join('+') } : { call };
}

const FRESH: Condition = { cracks: 0, spurs: 0 };

export function startJoust({ seed, left, right }: JoustSetup): JoustMatch {
  if (!Number.isInteger(seed)) throw new Error('A joust needs a whole-number seed');
  return { seed: seed >>> 0, riders: { left, right }, condition: { left: { ...FRESH, ...left.start }, right: { ...FRESH, ...right.start } }, passes: [], score: { left: 0, right: 0 }, verdict: null };
}

export interface PassInfo { number: number; suddenDeath: boolean; label: string }
/** The pass about to be ridden, or the last one if the match is over. */
export function passInfo(m: JoustMatch): PassInfo {
  const number = m.verdict ? m.passes.length : m.passes.length + 1;
  const suddenDeath = number > T.passes;
  return { number, suddenDeath, label: suddenDeath ? 'Sudden death' : `Pass ${number} of ${T.passes}` };
}

const good = (o: Outcome): boolean => OUTCOMES.indexOf(o) >= OUTCOMES.indexOf('shatter');
interface Clash { riders: Record<Side, Rider>; hits: Record<Side, Attack>; outcomes: Record<Side, Outcome> }

/** The two lances meeting, by the odds and the dice alone. Leave one effect out to see what it did. */
function clash(m: JoustMatch, called: Readonly<Record<Side, Call>>, on: Readonly<Record<Side, readonly Effect[]>>, lance: Readonly<Record<Side, number>>, first: Readonly<Record<Side, number>>, pressure: boolean, without?: Effect): Clash {
  const mine = { left: on.left.filter((e) => e !== without), right: on.right.filter((e) => e !== without) };
  const rider = (side: Side): Rider => {
    const { stats } = m.riders[side], facing = m.riders[other(side)].stats, edge = { won: 1, lost: 1 };
    for (const { rule } of rulesOf(mine[side], 'edge')) { edge.won *= rule.won ?? 1; edge.lost *= rule.lost ?? 1; }
    // The rival is the one who rides against a narrower gap: whatever they are better at counts for less.
    const share = rulesOf(mine[other(side)], 'gap').reduce((n, g) => n * g.rule.share, 1), near = (v: number, their: number): number => (v > their ? their + (v - their) * share : v);
    const read = share === 1 ? stats : {
      strength: near(stats.strength, facing.strength), speed: near(stats.speed, facing.speed), defense: near(stats.defense, facing.defense),
      melee: near(stats.melee, facing.melee), nerve: near(stats.nerve, facing.nerve),
    };
    return { who: { ...m.riders[side], stats: read }, call: called[side], condition: m.condition[side], edge };
  };
  const riders = { left: rider('left'), right: rider('right') };
  const hits = { left: attack(riders.left, riders.right, pressure), right: attack(riders.right, riders.left, pressure) };
  const read = { left: outcomeAt(hits.left.odds, lance.left), right: outcomeAt(hits.right.odds, lance.right) }, outcomes = { ...read };
  // Both hit well, and only one lance is long enough to get there first: the other one scrapes.
  const longer = { left: firstOf(m.riders.left.kit), right: firstOf(m.riders.right.kit) };
  if (good(read.left) && good(read.right)) for (const side of SIDES) if (!longer[other(side)] && first[side] < longer[side]) outcomes[other(side)] = 'glance';
  return { riders, hits, outcomes };
}

/**
 * Ride one pass. Throws if the match is already decided, a call isn't one of the three, or it asks for
 * something `askable` doesn't offer. A rider told to make a call an effect bars makes one of the others
 * and keeps what they were asked to spend; `allowedCalls` says which those are.
 */
export function ridePass(m: JoustMatch, calls: PassCalls = {}): JoustMatch {
  if (m.verdict) throw new Error('This joust is over');
  const told = { left: read(calls.left), right: read(calls.right) };
  const { number, suddenDeath } = passInfo(m), { own, lance, coin, first } = diceFor(m.seed, number), pressure = number >= T.passes;
  const obeys = (side: Side): Call | undefined => { const c = told[side].call; return c && allowedCalls(m, side).includes(c) ? c : undefined; };
  const called = { left: obeys('left') ?? ownCall(m, 'left', own.left), right: obeys('right') ?? ownCall(m, 'right', own.right) };
  const asks = (side: Side): string | undefined => {
    const { call, ask } = told[side];
    if (!call) return ownAsk(m, side, called[side]);
    if (ask === undefined || call !== called[side]) return undefined;
    if (!askable(m, side).some((a) => a.effect.id === ask && a.calls.includes(call))) throw new Error(`${m.riders[side].name} can't ask for "${ask}" with that call`);
    return ask;
  };
  const asked = { left: asks('left'), right: asks('right') };
  const on = { left: effectsOn(m, 'left', called.left, asked.left), right: effectsOn(m, 'right', called.right, asked.right) };
  const { riders, hits, outcomes } = clash(m, called, on, lance, first, pressure);

  /** What mattered, and whose lance it changed, if it changed one directly. */
  let mattered: { side: Side; effect: Effect; lance?: Side }[] = [];
  for (const side of SIDES) {
    const refused = told[side].call;
    if (refused && called[side] !== refused) for (const { effect, rule } of rulesOf(on[side], 'bar')) if (rule.call === refused) mattered.push({ side, effect });
    for (const effect of on[side]) {
      if (!effect.rules.some((r) => r.kind === 'edge' || r.kind === 'gap')) continue;
      const plain = clash(m, called, on, lance, first, pressure, effect).outcomes;
      if (SIDES.some((s) => plain[s] !== outcomes[s])) mattered.push({ side, effect });
    }
    if (called[side] === 'spur' && m.passes.some((p) => p.calls[side] === 'spur')) for (const { effect, rule } of rulesOf(on[side], 'tire')) if (rule.times !== 1) mattered.push({ side, effect });
  }
  const turn = (side: Side, whose: 'own' | 'rival', falls: boolean): void => {
    const struck = whose === 'own' ? side : other(side);
    for (const { effect, rule } of rulesOf(on[side], 'turn')) {
      if (rule.lance !== whose || rule.from !== outcomes[struck] || (rule.to === 'unhorse') !== falls) continue;
      outcomes[struck] = rule.to;
      mattered.push({ side, effect, lance: struck });
    }
  };
  // Anything that could make a fall comes before the double fall is settled, and saving a seat comes after.
  for (const side of SIDES) { turn(side, 'own', false); turn(side, 'own', true); }
  for (const side of SIDES) turn(side, 'rival', true);
  // Both lances good enough for a fall: the heavier one gets there, and the other breaks on the way.
  if (outcomes.left === 'unhorse' && outcomes.right === 'unhorse') {
    const late: Side = hits.left.heft === hits.right.heft ? (coin < 0.5 ? 'left' : 'right') : hits.left.heft > hits.right.heft ? 'right' : 'left';
    outcomes[late] = 'shatter';
    mattered = mattered.filter((x) => x.lance !== late);
  }
  // The saddle has first go at saving a fall, so nobody spends a trait they didn't need.
  const held = SIDES.filter((side) => outcomes[other(side)] === 'unhorse' && staysOn(m.riders[side].kit, m.condition[side]));
  for (const side of held) outcomes[other(side)] = 'crack';
  for (const side of SIDES) turn(side, 'rival', false);

  const points = (side: Side): number => {
    const worth = rulesOf(on[side], 'worth').find((w) => w.rule.outcome === outcomes[side]);
    if (!worth) return T.points[outcomes[side]];
    mattered.push({ side, effect: worth.effect });
    return worth.rule.points;
  };
  const strike = (side: Side): Strike => ({ side, call: called[side], odds: hits[side].odds, roll: lance[side], outcome: outcomes[side], points: points(side) });
  const strikes = { left: strike('left'), right: strike('right') }, gap = strikes.left.points - strikes.right.points;
  const edge: Side | null = gap > 0 ? 'left' : gap < 0 ? 'right' : null;
  const fallen: Side | null = outcomes.left === 'unhorse' ? 'right' : outcomes.right === 'unhorse' ? 'left' : null;
  const score = { left: m.score.left + strikes.left.points, right: m.score.right + strikes.right.points };
  const best: Side = edge ?? (OUTCOMES.indexOf(outcomes.left) >= OUTCOMES.indexOf(outcomes.right) ? 'left' : 'right');
  // An effect with two rules that both mattered still pops up once, and is spent once.
  const popped: { side: Side; effect: Effect; flop?: boolean }[] = mattered.filter((x, i) => mattered.findIndex((y) => y.side === x.side && y.effect === x.effect) === i);
  // Anything asked for is spent and announced, even if it came to nothing.
  for (const side of SIDES) for (const effect of on[side]) if (effect.asked && !popped.some((x) => x.side === side && x.effect === effect)) popped.push({ side, effect, flop: true });
  const pass: PassResult = {
    number, suddenDeath, calls: called, strikes, outcome: outcomes[best], edge, fallen, score,
    headline: headline(strikes, { left: m.riders.left.name, right: m.riders.right.name }, edge, fallen),
    reasons: reasonsFor(riders, strikes, edge, pressure),
    ...(held.length ? { held } : {}),
    fired: popped.map(({ side, effect, flop }): Fired => fired(m, side, effect, flop)),
    ...(asked.left || asked.right ? { asked: { ...(asked.left ? { left: asked.left } : {}), ...(asked.right ? { right: asked.right } : {}) } } : {}),
  };
  const worn = (side: Side): Condition => {
    const was = m.condition[side], spent = popped.filter((x) => x.side === side && x.effect.uses !== undefined).map((x) => x.effect.id);
    const hurt = smarts(m.riders[side].kit, outcomes[other(side)], held.includes(side));
    const tire = rulesOf(on[side], 'tire').reduce((n, t) => n * t.rule.times, 1);
    return {
      ...was,
      cracks: was.cracks + (outcomes[other(side)] === 'crack' ? 1 : 0),
      spurs: was.spurs + (called[side] === 'spur' ? tire : 0),
      ...(hurt ? { hurt: (was.hurt ?? 0) + 1 } : {}), ...(held.includes(side) ? { held: (was.held ?? 0) + 1 } : {}),
      ...(spent.length ? { used: [...(was.used ?? []), ...spent] } : {}),
    };
  };
  return { ...m, passes: [...m.passes, pass], condition: { left: worn('left'), right: worn('right') }, score, verdict: judge(m, pass, coin) };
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
export type CallPlan = readonly FullCall[] | ((m: JoustMatch) => FullCall | undefined);

/** Ride a match to its verdict. A rider with no plan, or whose list runs out, makes their own calls. */
export function simulateJoust(setup: JoustSetup, plans: Partial<Record<Side, CallPlan>> = {}): JoustMatch {
  let m = startJoust(setup);
  const ask = (plan: CallPlan | undefined): FullCall | undefined => (typeof plan === 'function' ? plan(m) : plan?.[m.passes.length]);
  while (!m.verdict) {
    const left = ask(plans.left), right = ask(plans.right);
    m = ridePass(m, { ...(left ? { left } : {}), ...(right ? { right } : {}) });
  }
  return m;
}
