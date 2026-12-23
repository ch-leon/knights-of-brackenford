// src/knights/people/board.ts — the hiring board: five people looking for a house. Every week some
// give up waiting and others turn up. Plain data in, new plain data out. The house game saves it (src/knights/game/hiring.ts).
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

/** Somebody the house already has or has been promised. Nobody on the board shares a name with them. */
export interface Known { name: string; byname?: string }
const sharesName = (r: Recruit, known: readonly Known[]): boolean => known.some((k) => k.name === r.name || (k.byname !== undefined && k.byname === r.byname));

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

function fill(rng: Rng, week: number, staying: readonly Candidate[], stays: Range, known: readonly Known[]): HiringBoard {
  const candidates = [...staying];
  while (candidates.length < BOARD.size) {
    const tier = nextTier(rng, candidates), here = candidates.map((c) => c.recruit);
    let recruit = makeUnlike(rng, here, alike, { tier });
    while (sharesName(recruit, known)) recruit = makeUnlike(rng, here, alike, { tier });
    candidates.push({ recruit, weeksLeft: between(rng, stays), since: week });
  }
  return { week, candidates, dice: rng.state() };
}

/** A new board, on week 1 unless told otherwise. */
export function openBoard(seed: number, known: readonly Known[] = [], week = 1): HiringBoard {
  return fill(makeRng(seed), week, [], BOARD.opening, known);
}

/** A week later. Anyone taken off the board since is replaced along with those who moved on. */
export function nextWeek(board: HiringBoard, known: readonly Known[] = []): HiringBoard {
  const staying = board.candidates.filter((c) => c.weeksLeft > 1 && !sharesName(c.recruit, known)).map((c) => ({ ...c, weeksLeft: c.weeksLeft - 1 }));
  return fill(makeRng(board.dice), board.week + 1, staying, BOARD.stays, known);
}

/** The board as it stands on any week, if nobody was hired off it. */
export function boardAt(seed: number, week: number): HiringBoard {
  let board = openBoard(seed);
  while (board.week < week) board = nextWeek(board);
  return board;
}
