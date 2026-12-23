// src/knights/people/board.ts — the hiring board: five people looking for a house. Every week some
// give up waiting and others turn up. Plain data in, new plain data out; nothing is saved yet.
import { makeRng, type Rng } from '../../utils/rng';
import { alike, makeUnlike, type Recruit } from './recruit';
import { between, weighted } from './roll';
import { BOARD, TIERS, type Range, type Tier } from './tuning';

export interface Candidate {
  recruit: Recruit;
  /** Weeks until they move on. 1 means they are gone next week. */
  weeksLeft: number;
  /** The week they turned up. */
  since: number;
}

export interface HiringBoard {
  week: number;
  candidates: readonly Candidate[];
  /** Where the dice are up to. */
  dice: number;
}

/** What the board is short of; once it has enough of each, anyone, but never a second star. */
function nextTier(rng: Rng, here: readonly Candidate[]): Tier {
  const count = (t: Tier): number => here.filter((c) => c.recruit.tier === t).length;
  const open = BOARD.size - here.length, short = TIERS.filter((t) => count(t) < BOARD.atLeast[t]);
  const owed = short.reduce((n, t) => n + BOARD.atLeast[t] - count(t), 0);
  if (owed >= open) return short[0]!;
  return weighted(rng, { ...BOARD.spare, ...(count('star') ? { star: 0 } : {}) });
}

function fill(rng: Rng, week: number, staying: readonly Candidate[], stays: Range): HiringBoard {
  const candidates = [...staying];
  while (candidates.length < BOARD.size) {
    const recruit = makeUnlike(rng, candidates.map((c) => c.recruit), alike, { tier: nextTier(rng, candidates) });
    candidates.push({ recruit, weeksLeft: between(rng, stays), since: week });
  }
  return { week, candidates, dice: rng.state() };
}

/** The board on week 1. */
export function openBoard(seed: number): HiringBoard {
  return fill(makeRng(seed), 1, [], BOARD.opening);
}

/** A week later. Anyone taken off the board since is replaced along with those who moved on. */
export function nextWeek(board: HiringBoard): HiringBoard {
  const staying = board.candidates.filter((c) => c.weeksLeft > 1).map((c) => ({ ...c, weeksLeft: c.weeksLeft - 1 }));
  return fill(makeRng(board.dice), board.week + 1, staying, BOARD.stays);
}

/** The board as it stands on any week, if nobody was hired off it. */
export function boardAt(seed: number, week: number): HiringBoard {
  let board = openBoard(seed);
  while (board.week < week) board = nextWeek(board);
  return board;
}
