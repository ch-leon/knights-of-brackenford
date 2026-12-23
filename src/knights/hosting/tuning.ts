// src/knights/hosting/tuning.ts — every number in holding a tourney of your own, and what moving it does.
// It is meant to cost a rich house money and pay it in renown. tests/knights/hostingBots.ts prints what each choice comes to.
import type { ExtraId, GateId, PurseId } from './content';

export interface Purse {
  /** What the house puts up. It is all won by somebody. */
  crowns: number;
  /** The rating the riders gather around. A better purse draws better riders. */
  level: number;
  /** Renown for one of yours finishing first. Lower places get their share of it. */
  renown: number;
  /** How much bigger the crowd is for it. */
  draw: number;
  stars: number;
  /** Your tourney's name has to be this good (see `fame`) before anybody believes you'll pay. */
  fame: number;
}
export const PURSES: Readonly<Record<PurseId, Purse>> = {
  handshake: { crowns: 100, level: 38, renown: 4, draw: 0.7, stars: 1, fame: 0 },
  proper: { crowns: 300, level: 49, renown: 10, draw: 1, stars: 2, fame: 0 },
  heavy: { crowns: 700, level: 58, renown: 20, draw: 1.3, stars: 3, fame: 1 },
  silly: { crowns: 1500, level: 66, renown: 34, draw: 1.6, stars: 4, fame: 3 },
};

export interface Gate {
  /** Crowns from each head. */
  each: number;
  /** The share of the crowd who still come, by purse: people pay more to see better riders. */
  come: Readonly<Record<PurseId, number>>;
  stars: number;
}
const all = (n: number): Gate['come'] => ({ handshake: n, proper: n, heavy: n, silly: n });
export const GATES: Readonly<Record<GateId, Gate>> = {
  free: { each: 0, come: all(1.4), stars: 1 },
  fair: { each: 1, come: all(1), stars: 0 },
  cheeky: { each: 2, come: { handshake: 0.3, proper: 0.5, heavy: 0.6, silly: 0.7 }, stars: -1 },
};

export interface Extra {
  cost: number;
  draw: number;
  stars: number;
  /** Crowns each head spends at it. */
  spend: number;
  /** Renown when it goes well. */
  renown: number;
  /** The chance that it goes wrong, which the player is told, and what that costs. It always takes away a star and any `renown`. */
  mishap: number;
  bad: {
    /** The share of the gate handed back. */
    refund?: number;
    crowns?: number;
    renown?: number;
  };
}
export const EXTRAS: Readonly<Record<ExtraId, Extra>> = {
  none: { cost: 0, draw: 1, stars: 0, spend: 0, renown: 0, mishap: 0, bad: {} },
  pies: { cost: 30, draw: 1.05, stars: 0, spend: 0.4, renown: 0, mishap: 0.15, bad: { renown: 2 } },
  minstrels: { cost: 60, draw: 1.1, stars: 1, spend: 0, renown: 5, mishap: 0.1, bad: {} },
  bear: { cost: 100, draw: 1.4, stars: 1, spend: 0, renown: 2, mishap: 0.25, bad: { crowns: 60 } },
  dragon: { cost: 180, draw: 1.8, stars: 1, spend: 0, renown: 6, mishap: 0.35, bad: { refund: 0.5, renown: 6 } },
};

export const HOSTING = {
  /** Renown the house needs before anybody would come. */
  renown: 20,
  /** Weeks between the invitations and the day. Weeks with a main event are skipped. */
  notice: 1,
  crowd: {
    /** Heads who come to anything. */
    base: 60,
    /** More for each point of renown, up to `most` points of it. */
    each: 0.25, most: 500,
    /** More for each step of the tourney's own name, as a share. */
    fame: 0.2,
    /** The day itself: this much either way. */
    weather: 0.1,
  },
  /** One renown for this many heads. */
  headsPerRenown: 25,
  /** Extra renown when one of theirs takes your purse home, as a share of what yours would have had for winning it. */
  generous: 0.6,
  stars: { most: 5 },
  /** How the purse is shared, best place first, by how many places are paid. In a knockout two riders share third. On a bridge the holder has the share, and whoever knocks them off it has the rest. */
  shares: { knockout: [0.5, 0.25, 0.125], bridge: [1, 0.7, 0.45, 0.25, 0.1], other: [0.55, 0.3, 0.15] } as Readonly<Record<'knockout' | 'bridge' | 'other', readonly number[]>>,
  /** Past tourneys kept to look back on. */
  kept: 8,
} as const;
