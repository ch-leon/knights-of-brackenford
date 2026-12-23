// src/knights/contest/tuning.ts — every number in the odd contests, and what moving it does.
//
// They share one set of rules: a few rounds, three moves, and a strain that makes everything riskier the
// more you push. What makes each its own game is its row here: which stats the moves use, what a round's
// omen changes, and what happens when it goes wrong.
import type { StatId } from '../../art/knights/roster';
import type { ContestId } from './content';
import type { Move } from './types';

export interface MoveNumbers {
  stat: StatId;
  /** Scored by a rider with 50 in the stat, before the luck. */
  gain: number;
  /** Added to the strain. Below zero, it is a breather. */
  strain: number;
  /** The chance it goes wrong with no strain and 50 in the stat. */
  risk: number;
}
export interface OmenNumbers {
  /** How likely this one is, against the others. */
  often: number;
  /** Multiplies what a move scores this round. */
  gain?: Partial<Record<Move, number>>;
  /** Added to a move's chance of going wrong this round. */
  risk?: Partial<Record<Move, number>>;
}
export interface ContestNumbers {
  rounds: number;
  moves: Readonly<Record<Move, MoveNumbers>>;
  /** In the same order as the words in content.ts. */
  omens: readonly OmenNumbers[];
  wrong: {
    /** The share of the move's points you still get. */
    keep: number;
    /** That is you finished. Your score stands. */
    out: boolean;
    /** Strain afterwards: added to, or with `calm`, wiped clean. */
    strain: number;
    calm?: boolean;
  };
  /** Multiplies the points for doing the same thing two rounds running. */
  repeat: number;
  /** The chance that each mishap means a week in the infirmary. */
  hurt: number;
}

export const CONTEST_TUNING = {
  /** Points of gain for each stat point over 50, as a share of the move's own gain. */
  skill: 0.012,
  /** Luck, either way, as a share of the gain. */
  swing: 0.2,
  risk: {
    /** Taken off the chance of trouble for each stat point over 50. */
    skill: 0.004,
    /** Added for each point of strain. Strain runs from 0 to about 100. */
    strain: 0.0065,
    min: 0.02, max: 0.9,
  },
  /** How sharply riders left to themselves go for the better move. Higher plays better and is easier to predict. */
  sense: 5,
} as const;

export const CONTEST_NUMBERS: Readonly<Record<ContestId, ContestNumbers>> = {
  // Push your luck: fullness mostly climbs, and one bad pie finishes you.
  pies: {
    rounds: 5, repeat: 1, hurt: 0.2,
    moves: { safe: { stat: 'defense', gain: 5, strain: -12, risk: 0.01 }, solid: { stat: 'strength', gain: 9, strain: 11, risk: 0.03 }, bold: { stat: 'strength', gain: 14, strain: 26, risk: 0.07 } },
    omens: [{ often: 3 }, { often: 2, risk: { bold: 0.16, solid: 0.04 } }, { often: 2, gain: { safe: 0.7 }, risk: { safe: 0.06, solid: 0.06 } }, { often: 2, gain: { safe: 1.3, solid: 0.85, bold: 0.7 }, risk: { bold: -0.05 } }],
    wrong: { keep: 0, out: true, strain: 0 },
  },
  // Manage the beast: temper only cools if you give up speed, and a sulk costs the lap but clears the air.
  dragons: {
    rounds: 4, repeat: 1, hurt: 0.35,
    moves: { safe: { stat: 'piety', gain: 6, strain: -28, risk: 0.03 }, solid: { stat: 'defense', gain: 10, strain: 8, risk: 0.07 }, bold: { stat: 'speed', gain: 14, strain: 30, risk: 0.18 } },
    omens: [{ often: 3 }, { often: 2, gain: { safe: 1.25 }, risk: { solid: 0.12, bold: 0.2 } }, { often: 2, gain: { bold: 0.75 } }, { often: 2, gain: { bold: 1.35 } }],
    wrong: { keep: 0.2, out: false, strain: 0, calm: true },
  },
  // Read the room: the crowd wants one thing each round, and has just heard the last one.
  poetry: {
    rounds: 4, repeat: 0.65, hurt: 0,
    moves: { safe: { stat: 'piety', gain: 8, strain: -12, risk: 0.06 }, solid: { stat: 'speed', gain: 9, strain: 6, risk: 0.1 }, bold: { stat: 'piety', gain: 11, strain: 16, risk: 0.16 } },
    omens: [{ often: 3, gain: { safe: 1.7 }, risk: { bold: 0.1 } }, { often: 3, gain: { bold: 1.5 } }, { often: 3, gain: { solid: 1.6 } }, { often: 1, gain: { safe: 0.8, solid: 0.8, bold: 0.8 } }],
    wrong: { keep: 0.15, out: false, strain: 12 },
  },
  // Pick your shot: the wind is known, and a miss makes the next one harder.
  hats: {
    rounds: 4, repeat: 1, hurt: 0,
    moves: { safe: { stat: 'archery', gain: 5, strain: -14, risk: 0.08 }, solid: { stat: 'archery', gain: 9, strain: 4, risk: 0.24 }, bold: { stat: 'archery', gain: 16, strain: 12, risk: 0.46 } },
    omens: [{ often: 3, risk: { solid: -0.06, bold: -0.1 } }, { often: 2, risk: { solid: 0.16, bold: 0.2 } }, { often: 2, risk: { safe: 0.06, solid: 0.1, bold: 0.02 } }, { often: 2, gain: { safe: 1.2, solid: 1.3, bold: 1.1 } }],
    wrong: { keep: 0, out: false, strain: 14 },
  },
};
