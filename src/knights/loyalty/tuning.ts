// src/knights/loyalty/tuning.ts — every number about loyalty, and what each knight is likely to want. First drafts, for the bots and Leon to correct.
import type { KnightId } from '../../art/knights/roster';
import type { Fact, FactKind } from '../memory/types';
import type { Order } from '../people';
import type { AmbitionId, LoyaltyWord } from './types';

export const LOYALTY = {
  /** The least each word takes. */
  from: { leaving: 0, restless: 20, content: 40, loyal: 60, devoted: 80 } satisfies Readonly<Record<LoyaltyWord, number>>,
  /** Where everybody starts: your first four, anybody hired since, and everyone in a save from before there was any loyalty. */
  start: { named: 60, hired: 50, olderSave: 55 },
  /** What a week's training is multiplied by for anybody Restless or worse. */
  restlessTraining: 0.75,
  /** Anything about what they want most counts this many times. */
  ambition: 2,
  /** How many of your knights are "good enough" for a main event: this many of the best for it. */
  goodEnough: 3,
  /** Reasons shown before you ask for the rest. */
  reasons: 3,
} as const;

/**
 * What each fact in the long memory does to the loyalty of a knight in it, before ambition doubles it. This is the only thing that ever
 * moves loyalty. A kind with no row does nothing. `who` is which side of the fact they have to be on, and `about` limits it to one event.
 * With `given`, the fact itself says how many (`points`).
 * With `each`, the points are for each point of the fact's own weight, for a kind that can matter more or less.
 */
export const MOVES: Readonly<Partial<Record<FactKind, { points: number; who: 'by' | 'to'; about?: string; each?: true; given?: true }>>> = {
  won: { points: 5, who: 'by', about: 'grand' },
  lost: { points: 5, who: 'by', about: 'grand' },
  leftOut: { points: -6, who: 'to' },
  unpaid: { points: -5, who: 'to' },
  spent: { points: -5, who: 'to' },
  served: { points: 2, who: 'by' },
  wish: { points: 15, who: 'by' },
  promised: { points: 4, who: 'to' },
  kept: { points: 12, who: 'to' },
  broke: { points: -20, who: 'to' },
  couldnt: { points: -5, who: 'to' },
  saw: { points: -3, who: 'to' },
  noContract: { points: -6, who: 'to' },
  underpaid: { points: -5, who: 'to' },
  granted: { points: 2, who: 'to', each: true },
  refused: { points: -3, who: 'to', each: true },
  unanswered: { points: -3, who: 'to', each: true },
  // What reaches them from the captain, or from whoever they look up to (src/knights/captain/).
  felt: { points: 1, who: 'to', given: true },
  heroLeft: { points: -10, who: 'to' },
  stoodDown: { points: -15, who: 'to' },
  // For everybody the horse knew.
  horseDied: { points: -6, who: 'to' },
  horseRisked: { points: -12, who: 'to' },
  // For everybody it knew, and for whoever was promised it.
  horseGiven: { points: -3, who: 'to' },
  horseSold: { points: -8, who: 'to' },
  // Next to somebody they can't stand.
  worseGear: { points: -2, who: 'to' },
  // Cael, about his mother. Whoever an old rival used to unhorse, about their new neighbour.
  wellKept: { points: 5, who: 'to' },
  badlyKept: { points: -8, who: 'to' },
  oldFoe: { points: -4, who: 'to' },
};

/** What makes a knight want it, and which facts it makes count double. */
export interface Leaning {
  /** Nobody is given one that this version has no way to grant. Turn it on with the piece that adds the way. */
  ready: boolean;
  likes: readonly string[];
  /** Traits it makes no sense on. */
  not?: readonly string[];
  orders: readonly Order[];
  ages?: { from?: number; to?: number };
  cares(f: Pick<Fact, 'what' | 'about'>): boolean;
}
export const LEANINGS: Readonly<Record<AmbitionId, Leaning>> = {
  glory: { ready: true, likes: ['daredevil', 'giant-killer', 'hothead', 'perfectionist'], orders: ['Crusader', 'Berserker', 'Paladin'], ages: { to: 30 }, cares: (f) => f.about === 'grand' || f.about === 'promise:grand' },
  money: { ready: true, likes: ['expensive-tastes', 'lone-wolf'], not: ['works-for-pie'], orders: ['Commander', 'Berserker'], ages: { from: 35 }, cares: (f) => f.what === 'unpaid' || f.what === 'underpaid' || f.about === 'promise:raise' },
  name: { ready: true, likes: ['show-off', 'crowd-darling'], not: ['no-fuss'], orders: ['Archer', 'Squire'], ages: { to: 30 }, cares: (f) => f.what === 'leftOut' },
  company: { ready: true, likes: ['team-player', 'sunny', 'mother-hen', 'homebody'], not: ['lone-wolf'], orders: ['Cleric', 'Templar'], cares: (f) => f.what === 'served' },
  captaincy: { ready: true, likes: ['cool-head', 'old-campaigner'], orders: ['Commander', 'Paladin'], ages: { from: 30 }, cares: (f) => f.what === 'served' || f.about === 'promise:captain' },
  // This one waits for pages (#148).
  pupil: { ready: false, likes: ['mother-hen', 'takes-notes'], orders: ['Cleric', 'Templar'], ages: { from: 35 }, cares: (f) => f.what === 'served' || f.about === 'promise:pupil' },
};
/** How many times as likely each thing that suits them makes it. They multiply. */
export const LEANS = { trait: 3, order: 2, age: 2 } as const;

/** What the eight named knights want first. Cael wanting the Grand Tourney is in the plan for the first season. */
export const NAMED_WANTS: Readonly<Record<KnightId, AmbitionId>> = {
  torra: 'name', cael: 'glory', pip: 'company', iri: 'name', hesper: 'glory', bram: 'glory', osric: 'company', aldous: 'money',
};
