// src/knights/contest/screen/film.ts — a call played back one turn at a time, yours first in each round.
//
// Everybody really goes at once. Showing them one by one is what gives each joke its moment. Once your
// knight is out, one call can bring back several rounds, so a film covers as many as there are.
import { CONTESTS } from '../content';
import { playRound } from '../contest';
import type { Contest, Move, Standing, Turn } from '../types';

// Look up the chosen caption once, without parsing prose or putting art into the save.
const GAGS = {
  pies: {
    safe: { went: ['dab', null, 'fork'], wrong: [] },
    solid: { went: [null, null, 'peer'], wrong: [] },
    bold: { went: [], wrong: [] },
  },
  dragons: {
    safe: { went: ['sausage', 'praise', 'scratch'], wrong: ['carrot', 'bag'] },
    solid: { went: [], wrong: ['pond', 'cloud'] },
    bold: { went: [], wrong: ['nap'] },
  },
  poetry: {
    safe: { went: ['tears', 'tears', 'moon'], wrong: ['ham', 'quiet'] },
    solid: { went: ['laugh', 'goose', 'pause'], wrong: ['explain', 'heckle'] },
    bold: { went: ['copy', 'ears', 'cheers'], wrong: ['mother', 'turnip'] },
  },
  hats: {
    safe: { went: ['nod', 'relief', 'bonnet'], wrong: ['miss', 'root'] },
    solid: { went: ['yawn', 'pair', 'bow'], wrong: ['fence', 'tent'] },
    bold: { went: ['row', 'wink', 'row'], wrong: ['judge', 'crack'] },
  },
} as const;
export type Cue = (typeof GAGS)[keyof typeof GAGS][Move]['went' | 'wrong'][number];

function cueFor({ id, riders }: Contest, turn: Turn): Cue {
  const name = riders.find((r) => r.id === turn.id)!.name, which = turn.mishap ? 'wrong' : 'went';
  const index = CONTESTS[id].moves[turn.move][which].findIndex((line) => line.replace('{name}', name) === turn.line);
  return GAGS[id][turn.move][which][index] ?? null;
}

/** What the screen shows of one turn. Times are in ms from the start of the film. */
export interface Beat { round: number; turn: Turn; cue: Cue; from: number; to: number; /** When it goes right, or doesn't. The score changes here. */ lands: number }
export interface Film { beats: readonly Beat[]; length: number; /** The contest before each round in it, and after the last. */ states: readonly Contest[] }

export const FILM = {
  /** Every turn gets this long, plus so much for each letter there is to read. */
  turn: 700, letter: 15,
  /** How far through a turn it lands. */
  lands: 0.42,
} as const;

/** The contest `onCall` gave back, checked: it carries straight on from this one, with the call the player made. */
export function follows(before: Contest, move: Move, after: Contest): Contest {
  const at = before.rounds.length, mine = after.rounds[at]?.turns.find((t) => t.id === before.riders[0]!.id);
  if (after.id !== before.id || after.seed !== before.seed || mine?.move !== move) throw new Error('onCall must play exactly the move that was called');
  return after;
}

export function filmOf(before: Contest, after: Contest): Film {
  const beats: Beat[] = [], states = [before];
  let at = 0;
  for (let n = before.rounds.length; n < after.rounds.length; n++) {
    const { turns } = after.rounds[n]!;
    for (const turn of turns) {
      const long = FILM.turn + turn.line.length * FILM.letter;
      beats.push({ round: n, turn, cue: cueFor(before, turn), from: at, to: at + long, lands: at + long * FILM.lands });
      at += long;
    }
    // Played again with everyone's own moves, which gives the same round.
    states.push(playRound(states[states.length - 1]!, Object.fromEntries(turns.map((t) => [t.id, t.move]))));
  }
  return { beats, length: at, states };
}

export const beatAt = (f: Film, time: number): Beat | null => f.beats.find((b) => time < b.to) ?? null;

/** How a rider stands at this point in the film, and what they scored last. */
export function shownAt(f: Film, time: number, id: string): Standing & { gained: number | null } {
  const now = beatAt(f, time) ?? f.beats[f.beats.length - 1]!, step = now.round - f.states[0]!.rounds.length;
  const own = f.beats.find((b) => b.round === now.round && b.turn.id === id), landed = own !== undefined && time >= own.lands;
  return { ...f.states[landed ? step + 1 : step]!.standings[id]!, gained: landed ? own.turn.gained : null };
}
