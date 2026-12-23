// src/knights/contest/contest.ts — an odd contest from the first round to the last.
//
// Everybody goes at once, so nobody can react to a move they haven't seen. Each rider has their own dice
// for each round, thrown in the same order whatever they do: a move changes what the dice mean, never
// which dice come next. So a contest can be played again from its seed and the moves made in it.
import { branch } from '../people/roll';
import { CONTESTS, type ContestId } from './content';
import { CONTEST_NUMBERS, CONTEST_TUNING as T } from './tuning';
import { MOVES, type Contender, type Contest, type Move, type Prospect, type Round, type Standing, type Turn } from './types';

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function startContest(id: ContestId, seed: number, riders: readonly Contender[]): Contest {
  return { id, seed, riders, standings: Object.fromEntries(riders.map((r) => [r.id, { score: 0, strain: 0, out: false, last: null }])), rounds: [] };
}
export const contestOver = (c: Contest): boolean => c.rounds.length >= CONTEST_NUMBERS[c.id].rounds || c.riders.every((r) => c.standings[r.id]!.out);

/** What is special about a round: known to everybody before they move. */
export function omenAt(c: Contest, round = c.rounds.length): number {
  const { omens } = CONTEST_NUMBERS[c.id];
  let at = branch(c.seed, `omen ${round}`).next() * omens.reduce((n, o) => n + o.often, 0);
  return Math.max(0, omens.findIndex((o) => (at -= o.often) < 0));
}

const strainAfter = (strain: number, by: number): number => clamp(strain + by, 0, 100);

/** What a move offers this rider now. The risk is what it feels like once the move's own strain is on. */
export function prospect(c: Contest, id: string, move: Move, omenNow = omenAt(c)): Prospect {
  const numbers = CONTEST_NUMBERS[c.id], m = numbers.moves[move], omen = numbers.omens[omenNow]!, me = c.standings[id]!;
  const over = c.riders.find((r) => r.id === id)!.stats[m.stat] - 50;
  const mean = m.gain * (1 + over * T.skill) * (omen.gain?.[move] ?? 1) * (me.last === move ? numbers.repeat : 1);
  const risk = clamp(m.risk - over * T.risk.skill + strainAfter(me.strain, m.strain) * T.risk.strain + (omen.risk?.[move] ?? 0), T.risk.min, T.risk.max);
  return { move, stat: m.stat, risk, gain: [Math.max(1, Math.round(mean * (1 - T.swing))), Math.max(1, Math.round(mean * (1 + T.swing)))], strain: m.strain };
}

/** What a move is worth on average, counting what trouble would cost in the rounds still to come. */
function worth(c: Contest, id: string, move: Move, omen: number): number {
  const { wrong, rounds, moves } = CONTEST_NUMBERS[c.id], p = prospect(c, id, move, omen), mean = (p.gain[0] + p.gain[1]) / 2, left = rounds - c.rounds.length - 1;
  const later = left * (moves.solid.gain * 0.75), tired = left ? p.strain * T.risk.strain * moves.solid.gain * Math.min(left, 2) * 0.6 : 0;
  return (1 - p.risk) * (mean - tired) + p.risk * (wrong.keep * mean - (wrong.out ? later : 0));
}

/** The move that looks best. */
export function wisest(c: Contest, id: string): Move {
  const omen = omenAt(c);
  return MOVES.reduce((best, m) => (worth(c, id, m, omen) > worth(c, id, best, omen) ? m : best));
}
/** What a rider does when nobody is choosing for them: usually something sensible. */
function ownMove(c: Contest, id: string, roll: number, omen: number): Move {
  const w = MOVES.map((m) => worth(c, id, m, omen)), scale = CONTEST_NUMBERS[c.id].moves.solid.gain, top = Math.max(...w);
  const pull = w.map((v) => Math.exp(((v - top) / scale) * T.sense));
  let at = roll * pull.reduce((n, v) => n + v, 0);
  return MOVES[pull.findIndex((v) => (at -= v) < 0)] ?? 'solid';
}

/** Play one round. Anyone without a move makes their own. */
export function playRound(c: Contest, moves: Readonly<Record<string, Move>> = {}): Contest {
  if (contestOver(c)) throw new Error('This contest is over');
  const { wrong } = CONTEST_NUMBERS[c.id], number = c.rounds.length, omen = omenAt(c), standings: Record<string, Standing> = { ...c.standings }, turns: Turn[] = [];
  for (const { id, name } of c.riders) {
    const me = c.standings[id]!;
    if (me.out) continue;
    const dice = branch(c.seed, `round ${number} ${id}`), own = dice.next(), trouble = dice.next(), luck = dice.next(), words = dice.next();
    const move = moves[id] ?? ownMove(c, id, own, omen), p = prospect(c, id, move, omen), mishap = trouble < p.risk;
    const [least, most] = p.gain, full = least + Math.floor(luck * (most - least + 1)), gained = mishap ? Math.round(full * wrong.keep) : full;
    const text = CONTESTS[c.id].moves[move], lines: readonly string[] = mishap ? text.wrong : text.went;
    turns.push({ id, move, risk: p.risk, mishap, gained, line: lines[Math.floor(words * lines.length)]!.replace('{name}', name) });
    standings[id] = { score: me.score + gained, strain: mishap && wrong.calm ? 0 : strainAfter(me.strain, p.strain + (mishap ? wrong.strain : 0)), out: mishap && wrong.out, last: move };
  }
  const round: Round = { omen, turns };
  return { ...c, standings, rounds: [...c.rounds, round] };
}

/** Everyone, best first: by score, then whoever kept calmer, then the order they signed up in. */
export function ranking(c: Contest): { id: string; score: number; place: number }[] {
  return c.riders.map(({ id }) => ({ id, ...c.standings[id]! })).sort((a, b) => b.score - a.score || a.strain - b.strain).map(({ id, score }, i) => ({ id, score, place: i + 1 }));
}
export const mishapsOf = (c: Contest, id: string): number => c.rounds.reduce((n, r) => n + r.turns.filter((t) => t.id === id && t.mishap).length, 0);
