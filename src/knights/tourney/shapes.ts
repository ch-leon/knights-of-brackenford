// src/knights/tourney/shapes.ts — how each kind of competition runs: who rides next, and who finished
// where. Both are worked out from the draw and the jousts so far, so there is no bracket to keep in step.
import type { Bout, PairShape, Standing } from './types';

export interface Pairing { label: string; left: string; right: string }
interface Running {
  /** Null when it is over. */
  next(draw: readonly string[], bouts: readonly Bout[], noun: string): Pairing | null;
  /** Places once it is over. Ties share the better place. */
  places(draw: readonly string[], bouts: readonly Bout[]): Standing[];
}

const ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth'];
const nth = (i: number): string => ORDINALS[i] ?? `Number ${i + 1}`;
const loser = (b: Bout): string => (b.winner === b.left ? b.right : b.left);

const roundName = (riders: number): string => (riders === 2 ? 'Final' : riders === 4 ? 'Semi-final' : riders === 8 ? 'Quarter-final' : `Round of ${riders}`);

const knockout: Running = {
  next(draw, bouts) {
    let field = [...draw], ridden = 0;
    while (field.length > 1) {
      const through: string[] = [];
      for (let i = 0; i < field.length; i += 2, ridden++) {
        const done = bouts[ridden];
        if (!done) return { label: roundName(field.length), left: field[i]!, right: field[i + 1]! };
        through.push(done.winner);
      }
      field = through;
    }
    return null;
  },
  places(draw, bouts) {
    const out: Standing[] = [];
    for (let left = draw.length, i = 0; left > 1; left /= 2) for (let n = 0; n < left / 2; n++) out.push({ id: loser(bouts[i++]!), place: left / 2 + 1 });
    return [...out, { id: bouts[bouts.length - 1]!.winner, place: 1 }];
  },
};

/** Your riders are the first half of the draw and theirs the second. Every joust is ridden, even once it is settled. */
const house: Running = {
  next(draw, bouts, noun) {
    const half = draw.length / 2, i = bouts.length;
    return i < half ? { label: half === 1 ? `The ${noun}` : `${nth(i)} ${noun}`, left: draw[i]!, right: draw[half + i]! } : null;
  },
  places(draw, bouts) {
    const half = draw.length / 2, ours = bouts.filter((b) => draw.indexOf(b.winner) < half).length, won = ours > half / 2;
    return draw.map((id, i) => ({ id, place: i < half === won ? 1 : 2 }));
  },
};

/** The circle method: one rider stays put and the rest walk round, so nobody waits long. */
function roundRobin(draw: readonly string[]): [string, string][] {
  const seats: (string | null)[] = draw.length % 2 ? [...draw, null] : [...draw], out: [string, string][] = [];
  for (let round = 1; round < seats.length; round++) {
    for (let i = 0; i < seats.length / 2; i++) { const a = seats[i], b = seats[seats.length - 1 - i]; if (a && b) out.push([a, b]); }
    seats.splice(1, 0, seats.pop()!);
  }
  return out;
}

/** Wins, then points scored less points given away, then the draw. */
const table: Running = {
  next(draw, bouts, noun) {
    const all = roundRobin(draw), pair = all[bouts.length];
    return pair ? { label: `${noun[0]!.toUpperCase()}${noun.slice(1)} ${bouts.length + 1} of ${all.length}`, left: pair[0], right: pair[1] } : null;
  },
  places(draw, bouts) {
    const row = (id: string): { id: string; wins: number; margin: number } => {
      const rode = bouts.filter((b) => b.left === id || b.right === id);
      return { id, wins: rode.filter((b) => b.winner === id).length, margin: rode.reduce((n, b) => n + (b.score.left - b.score.right) * (b.left === id ? 1 : -1), 0) };
    };
    return draw.map(row).sort((a, b) => b.wins - a.wins || b.margin - a.margin).map(({ id }, i) => ({ id, place: i + 1 }));
  },
};

/** The first in the draw holds the bridge. Place 1 is holding off everybody, and only the holder is placed. */
const bridge: Running = {
  next(draw, bouts) {
    const holder = draw[0]!, last = bouts[bouts.length - 1], comer = draw[bouts.length + 1];
    return comer && (!last || last.winner === holder) ? { label: `${nth(bouts.length)} challenger`, left: holder, right: comer } : null;
  },
  places(draw, bouts) {
    const holder = draw[0]!;
    return [{ id: holder, place: draw.length - bouts.filter((b) => b.winner === holder).length }];
  },
};

export const RUNNING: Readonly<Record<PairShape, Running>> = { knockout, duel: house, house, table, bridge };
