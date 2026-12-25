// src/match/joust/effects.ts — what a trait, a horse, a twist or a signature move does to a joust.
//
// An effect bends a rule. Ten more points in a stat move an even joust by one to three wins in a
// hundred, which nobody can feel, so nothing here adds to a stat.
//
// Effects ride in on the `Jouster` and are plain data, so a match is still plain data. The joust never
// asks where one came from. To bend a new rule, add it to `Rule` and read it in the one place that rule
// lives. No effect may throw a die: it changes what the dice mean, as a call does.
import { isSplit } from './kit';
import { JOUST_TUNING as T } from './tuning';
import { CALLS, other, type Call, type JoustMatch, type JoustStats, type Outcome, type Side } from './types';

export type Rule =
  /** A lance that did one thing does another: their own lance, or the rival's as it hits them. */
  | { kind: 'turn'; lance: 'own' | 'rival'; from: Outcome; to: Outcome }
  /** What their own lance scores for an outcome, in place of the usual points. */
  | { kind: 'worth'; outcome: Outcome; points: number }
  /** They can't make this call. Asked to, they do something else. */
  | { kind: 'bar'; call: Call }
  /** Multiplies what it is worth to out-call the rival (`won`), or to be out-called (`lost`). */
  | { kind: 'edge'; won?: number; lost?: number }
  /** Each spur tires their horse this many times over: 0 for never, 2 for twice as fast. */
  | { kind: 'tire'; times: number }
  /** The share of a rival's lead in each stat that still counts against them. */
  | { kind: 'gap'; share: number }
  /** How often their tell is true, whatever their nerve. */
  | { kind: 'tell'; honest: number }
  /** Nobody can see them properly: their tell points anywhere, and says nothing about what they will do. */
  | { kind: 'guess' }
  /**
   * Multiplies how likely they are to make a call when left to themselves: one of the three, the one they
   * made last pass (`again`), or the one the rival made (`theirs`). It never pops up, because spotting a
   * habit is the player's job.
   */
  | { kind: 'lean'; to: Call | 'again' | 'theirs'; times: number };

/** When an effect is on. Everything named has to be so; nothing named means always. */
export interface When {
  /** `late` is the last of the three passes and all of sudden death. */
  pass?: 'first' | 'late';
  /** Against someone whose five stats average more than theirs, or less. */
  rival?: 'better' | 'weaker';
  score?: 'behind' | 'level' | 'ahead';
  /** They had the better of the last pass, or the worse of it. Off when it was even, and before there is one. */
  last?: 'won' | 'lost';
  /** They made one of these calls. */
  calls?: readonly Call[];
  /** Their shield is still in one piece, cracked or not. */
  shield?: 'whole';
}

export interface Effect {
  /** Its own for each effect a rider has: `uses` are counted by it. */
  id: string;
  /** What the pop-up says: "Iron Seat". */
  name: string;
  /** What the caller says when it matters. `{name}` is the rider and `{rival}` the other one. */
  line: string;
  when?: When;
  /** How many times it can matter. Counted in `Condition.used`, so it lasts as long as that is carried on. */
  uses?: number;
  /**
   * Only on when the rider asks for it, with a call: `high+long-goodbye`. Asking spends one of its `uses`
   * whether or not it changes anything. A rider left to themselves asks as soon as this holds too.
   */
  asked?: When;
  /** What the caller says when it was asked for and changed nothing. */
  flop?: string;
  rules: readonly Rule[];
}

/** An effect that changed a pass, or one that was asked for and didn't (`flop`). */
export interface Fired { side: Side; id: string; name: string; text: string; flop?: true }

const average = (s: Readonly<JoustStats>): number => (s.strength + s.speed + s.defense + s.melee + s.nerve) / 5;

/** Whether this is so for the pass about to be ridden. */
function holds(m: JoustMatch, side: Side, w: When, call?: Call): boolean {
  const number = m.passes.length + 1, lead = m.score[side] - m.score[other(side)];
  const edge = m.passes[m.passes.length - 1]?.edge ?? null;
  const better = average(m.riders[other(side)].stats) - average(m.riders[side].stats);
  return (!w.pass || (w.pass === 'first' ? number === 1 : number >= T.passes))
    && (!w.rival || (w.rival === 'better' ? better > 0 : better < 0))
    && (!w.score || (w.score === 'behind' ? lead < 0 : w.score === 'ahead' ? lead > 0 : lead === 0))
    && (!w.last || (edge !== null && (edge === side) === (w.last === 'won')))
    && (!w.calls || (call !== undefined && w.calls.includes(call)))
    && (!w.shield || !isSplit(m.condition[side]));
}
const unspent = (m: JoustMatch, side: Side, { id, uses }: Effect): boolean =>
  uses === undefined || (m.condition[side].used ?? []).filter((u) => u === id).length < uses;

/**
 * What is on for this rider in the pass about to be ridden. Leave `call` out before it is known: effects
 * that need one are then off. One that has to be asked for is on only when `asked` is its id.
 */
export function effectsOn(m: JoustMatch, side: Side, call?: Call, asked?: string): Effect[] {
  return (m.riders[side].effects ?? []).filter((e) => (!e.asked || e.id === asked) && unspent(m, side, e) && holds(m, side, e.when ?? {}, call));
}

export interface Askable { effect: Effect; calls: Call[] }
/** What this rider could ask for now, and the calls it goes with, for the button. Empty once it is spent or the match is over. */
export function askable(m: JoustMatch, side: Side): Askable[] {
  if (m.verdict) return [];
  const open = allowedCalls(m, side);
  return (m.riders[side].effects ?? []).filter((e) => e.asked && unspent(m, side, e))
    .map((effect) => ({ effect, calls: open.filter((c) => holds(m, side, effect.when ?? {}, c)) })).filter((a) => a.calls.length > 0);
}
/** What a rider left to themselves asks for with this call, if anything. It throws no die. */
export const ownAsk = (m: JoustMatch, side: Side, call: Call): string | undefined =>
  askable(m, side).find(({ effect, calls }) => calls.includes(call) && holds(m, side, effect.asked!, call))?.effect.id;

type Kind = Rule['kind'];
export interface Found<K extends Kind> { effect: Effect; rule: Extract<Rule, { kind: K }> }
/** Every rule of one kind among these effects, in the order the rider has them. */
export const rulesOf = <K extends Kind>(effects: readonly Effect[], kind: K): Found<K>[] =>
  effects.flatMap((effect) => effect.rules.filter((r): r is Found<K>['rule'] => r.kind === kind).map((rule) => ({ effect, rule })));

/** The calls this rider can make now, for greying out the rest. Never empty. */
export function allowedCalls(m: JoustMatch, side: Side): Call[] {
  const barred = rulesOf(effectsOn(m, side), 'bar').map((b) => b.rule.call), open = CALLS.filter((c) => !barred.includes(c));
  return open.length ? open : [...CALLS];
}

export function fired(m: JoustMatch, side: Side, { id, name, line, flop = line }: Effect, flopped = false): Fired {
  return { side, id, name, ...(flopped ? { flop: true as const } : {}), text: (flopped ? flop : line).split('{name}').join(m.riders[side].name).split('{rival}').join(m.riders[other(side)].name) };
}
