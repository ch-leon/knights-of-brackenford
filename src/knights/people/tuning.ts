// src/knights/people/tuning.ts — every number behind a knight for hire. Nothing here is final:
// there is no economy or tourney balance for Knights yet, so these are set against each other and
// against the eight named knights (who rate 35 to 64 on the same scale).
import type { StatId } from '../../art/knights/roster';

/** Bible section 6. The spellings match `order` on the eight named knights. */
export const ORDERS = ['Paladin', 'Squire', 'Archer', 'Templar', 'Crusader', 'Berserker', 'Cleric', 'Commander'] as const;
export type Order = (typeof ORDERS)[number];

export const TIERS = ['prospect', 'solid', 'star'] as const;
export type Tier = (typeof TIERS)[number];

export type Range = readonly [low: number, high: number];
type PerStat = Readonly<Record<StatId, number>>;
const each = (strength: number, speed: number, defense: number, melee: number, archery: number, piety: number): PerStat =>
  ({ strength, speed, defense, melee, archery, piety });

/** Every stat stays inside this, now and at its ceiling. */
export const STAT_LIMITS: Range = [5, 99];

export const CLASSES: Readonly<Record<Order, {
  /** How much each stat counts towards this class's overall. Adds up to 1. */
  weight: PerStat;
  /** Where each stat sits against the others, in points. */
  shape: PerStat;
}>> = {
  //                 str    spd    def    mel    arc    pie             str  spd  def  mel  arc  pie
  Paladin: { weight: each(0.18, 0.12, 0.2, 0.22, 0.03, 0.25), shape: each(2, 0, 2, 5, -14, 9) },
  Squire: { weight: each(0.16, 0.3, 0.2, 0.1, 0.16, 0.08), shape: each(-3, 12, -2, -6, 2, 0) },
  Archer: { weight: each(0.1, 0.22, 0.12, 0.06, 0.46, 0.04), shape: each(-9, 6, -6, -14, 18, -8) },
  Templar: { weight: each(0.15, 0.08, 0.3, 0.22, 0.02, 0.23), shape: each(1, -7, 11, 4, -25, 8) },
  Crusader: { weight: each(0.27, 0.1, 0.24, 0.32, 0.03, 0.04), shape: each(8, -7, 5, 9, -27, -8) },
  Berserker: { weight: each(0.3, 0.15, 0.09, 0.4, 0.03, 0.03), shape: each(12, 1, -15, 15, -28, -30) },
  Cleric: { weight: each(0.1, 0.1, 0.22, 0.1, 0.02, 0.46), shape: each(-7, -7, 6, -10, -26, 20) },
  Commander: { weight: each(0.18, 0.17, 0.22, 0.25, 0.09, 0.09), shape: each(1, 2, 4, 6, -8, -8) },
};
/** How many stats a class would show if it only showed the ones that matter (bible section 7, open). */
export const KEY_STATS = 4;

/** How far a stat wanders from its class's shape, either way. */
export const STAT_WOBBLE = 6;
/** Some knights are oddly good at one thing and oddly bad at another. */
export const QUIRK = { chance: 0.35, points: [8, 15] as Range } as const;

export const TIER_RULES: Readonly<Record<Tier, {
  /** Two rolls in this range, averaged, so the middle is common and the ends are rare. */
  overall: Range;
  age: Range;
  /** Relative odds of each class. Nobody hires a teenage Commander or a star Squire. */
  orders: Readonly<Record<Order, number>>;
}>> = {
  prospect: { overall: [27, 42], age: [16, 22], orders: { Paladin: 2, Squire: 6, Archer: 3, Templar: 2, Crusader: 2, Berserker: 3, Cleric: 2, Commander: 0 } },
  solid: { overall: [43, 62], age: [22, 56], orders: { Paladin: 3, Squire: 1, Archer: 3, Templar: 3, Crusader: 3, Berserker: 3, Cleric: 3, Commander: 2 } },
  star: { overall: [66, 82], age: [24, 40], orders: { Paladin: 3, Squire: 0, Archer: 3, Templar: 2, Crusader: 3, Berserker: 3, Cleric: 2, Commander: 3 } },
};

/** Points each stat can still grow, by age. The first band whose `to` is at least their age applies. */
export const HEADROOM: readonly { to: number; points: Range }[] = [
  { to: 21, points: [14, 36] }, { to: 27, points: [7, 18] }, { to: 34, points: [2, 9] }, { to: 99, points: [0, 3] },
];
/** One stat's headroom against the next, either way. */
export const HEADROOM_WOBBLE = 4;

export const SECOND_TRAIT_CHANCE = 0.45;
/** How often a background is one only their class could have. */
export const OWN_TALE_CHANCE = 0.35;
/** Bible section 7: about this many knights in a house to start with. */
export const HOUSE_SIZE = 12;

/** Money is counted in crowns, a stand-in name. */
export const PAY = {
  /** Weekly wage: base + perPoint × overall + premium × (points above premiumFrom)². A star costs far more than a solid hand. */
  base: 3, perPoint: 0.12, premium: 0.04, premiumFrom: 35, least: 4,
  /** Hiring fee: this many weeks of wages, plus something for each point they could still grow. */
  feeWeeks: 8, perPotentialPoint: 1.5,
  /** Each good trait adds to the fee and each bad one takes off. A mixed one does neither. */
  traitFee: { good: 0.08, bad: -0.12, mixed: 0 },
  /** From this age there are fewer years left to buy, so the fee drops by this share a year, to a floor. */
  fadeFrom: 36, fadePerYear: 0.025, fadeFloor: 0.55,
  /** Fees are quoted to the nearest five. */
  feeStep: 5,
} as const;

export const BOARD = {
  size: 5,
  /** Always this many of each, then the last place is anyone's. Never two stars at once. */
  atLeast: { prospect: 2, solid: 2, star: 0 } as Readonly<Record<Tier, number>>,
  /** Odds for the last place. A star is on the board about one week in four. */
  spare: { prospect: 10, solid: 10, star: 1.5 } as Readonly<Record<Tier, number>>,
  /** Weeks a candidate waits to be hired before they move on. */
  stays: [2, 4] as Range,
  /** On the first week some have already been waiting, so they don't all leave at once. */
  opening: [1, 4] as Range,
} as const;

/** What the years do (ageing.ts), yours and the rivals' alike. A season is a year. */
export const AGEING = {
  /** From this birthday nothing teaches them anything more: not the yards, a win or a book. */
  holds: 28,
  /** From this one they lose a little every season. */
  fades: 35,
  /** Points off each of these, every season from that age. Piety never fades, so an old Cleric stays a good one. */
  fade: [
    { from: 35, stats: ['speed', 'strength'], points: [1, 3] },
    { from: 40, stats: ['melee', 'defense', 'archery'], points: [1, 2] },
  ] as readonly { from: number; stats: readonly StatId[]; points: Range }[],
  retires: {
    /** From this birthday they may say that the season ahead is their last, with these odds each year. The last one goes on for ever. */
    from: 46, odds: [0.25, 0.35, 0.5, 0.7, 1] as readonly number[],
    /** This far below the best they were ever rated, they say so at any age. */
    fallen: 15,
  },
  /** For a knight from an old save whose age nobody wrote down. */
  unknown: 30,
} as const;

/** From these ages: grey hair is likely, and a face is lined. Below `beard` nobody can grow one. */
export const LOOK_AGES = { grey: 44, lined: 45, beard: 20 } as const;
export const LOOK_ODDS = { grey: 0.75, mark: 0.35, horseNamed: 0.75 } as const;

/** Oaths a stranger may ask for (oaths.ts). First guesses. */
export const OATHS = {
  /** How many strangers want one. */
  chance: 0.6,
  /** An oath that suits one of their traits is this many times as likely. */
  likes: 5,
  /** Share of the fee that agreeing takes off, to the nearest `step`. */
  off: 0.3,
  step: 5,
  /** Weeks without training after one is broken, and how many fewer with a friend at home to talk them round. */
  sulk: 3,
  friend: 1,
  /** Renown lost when one is broken, and won for one kept until a season's end by somebody sworn at least `season` weeks. */
  shame: 3,
  honour: 5,
  season: 8,
  /** The numbers in the small print. */
  crowd: 8,
  idle: 4,
  tavern: 6,
} as const;
