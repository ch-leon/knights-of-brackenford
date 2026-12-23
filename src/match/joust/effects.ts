// src/match/joust/effects.ts — what a trait, a horse, a twist or a signature move does to a joust.
//
// An effect bends a rule. Ten more points in a stat move an even joust by one to three wins in a
// hundred, which nobody can feel, so nothing here adds to a stat.
//
// Effects ride in on the `Jouster` and are plain data, so a match is still plain data. The joust never
// asks where one came from. To bend a new rule, add it to `Rule` and read it in the one place that rule
// lives. No effect may throw a die: it changes what the dice mean, as a call does.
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
  rules: readonly Rule[];
}

/** An effect that changed a pass. */
export interface Fired { side: Side; id: string; name: string; text: string }

const average = (s: Readonly<JoustStats>): number => (s.strength + s.speed + s.defense + s.melee + s.nerve) / 5;

/** What is on for this rider in the pass about to be ridden. Leave `call` out before it is known: effects that need one are then off. */
export function effectsOn(m: JoustMatch, side: Side, call?: Call): Effect[] {
  const { effects = [] } = m.riders[side];
  if (!effects.length) return [];
  const number = m.passes.length + 1, lead = m.score[side] - m.score[other(side)], used = m.condition[side].used ?? [];
  const edge = m.passes[m.passes.length - 1]?.edge ?? null;
  const better = average(m.riders[other(side)].stats) - average(m.riders[side].stats);
  return effects.filter(({ id, uses, when: w = {} }) =>
    (uses === undefined || used.filter((u) => u === id).length < uses)
    && (!w.pass || (w.pass === 'first' ? number === 1 : number >= T.passes))
    && (!w.rival || (w.rival === 'better' ? better > 0 : better < 0))
    && (!w.score || (w.score === 'behind' ? lead < 0 : w.score === 'ahead' ? lead > 0 : lead === 0))
    && (!w.last || (edge !== null && (edge === side) === (w.last === 'won')))
    && (!w.calls || (call !== undefined && w.calls.includes(call))));
}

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

export function fired(m: JoustMatch, side: Side, { id, name, line }: Effect): Fired {
  return { side, id, name, text: line.split('{name}').join(m.riders[side].name).split('{rival}').join(m.riders[other(side)].name) };
}
