// src/knights/rivals/content.ts — every word in the feuds. No numbers: those are in tuning.ts.
//
// Writing one: `{rival}` is the rival's name, and they are "they". Any of the 21 rivals can say any line,
// so don't mention a class, a house, or how the last joust ended. Tone: docs/hub/tone.md, in armour.
import type { FeudLevel } from './types';

/** How the rival is doing against you, all career. */
export type Standing = 'ahead' | 'level' | 'behind';
type Feud = Exclude<FeudLevel, 0>;

export const FEUD_NAMES: Readonly<Record<FeudLevel, string>> = { 0: 'No hard feelings', 1: 'A bit of needle', 2: 'Bad blood', 3: 'Sworn enemies' };

/** Before a joust, when there is no feud. */
export const STRANGERS: readonly string[] = [
  '{rival} nods politely, like someone who has not thought about you at all.',
  '{rival} wishes you luck and nearly gets your name right.',
  '{rival} is busy with a pie and will be with you shortly.',
  '{rival} asks whether you are here to ride or to hold the horses.',
];

/** Before a joust, once a feud has been settled and nothing new has started. */
export const SETTLED: readonly string[] = [
  '{rival} shakes your hand. It goes on slightly too long.',
  '{rival} says it is all forgotten, and can describe it in detail.',
  '{rival} has brought you a small cake. Nobody is brave enough to try it.',
];

export const TAUNTS: Readonly<Record<Feud, Readonly<Record<Standing, readonly string[]>>>> = {
  1: {
    ahead: [
      '{rival} waves at you. It is the wrong sort of wave.',
      '{rival} asks if you would like the soft end of the lance this time.',
      '{rival} says you are improving. Nobody asked.',
    ],
    level: [
      '{rival} would like it known that they were not trying last time.',
      '{rival} looks you over like a horse they have decided not to buy.',
      '{rival} has told the crowd this one is the decider. So has your squire.',
    ],
    behind: [
      '{rival} says the sun was in their eyes. It was raining.',
      '{rival} has a new horse and an old excuse.',
      '{rival} has been practising. They mention it four times.',
    ],
  },
  2: {
    ahead: [
      '{rival} has named a pig after you. It is doing very well.',
      '{rival} has kept a space on the mantelpiece, and shows you a drawing of it.',
      '{rival} tells the herald to read your name out quickly, to save time.',
    ],
    level: [
      '{rival} has stopped using your name and now just points.',
      '{rival} sent your steward a letter. It was mostly drawings.',
      '{rival} spits on the grass. The groundsman asks them not to.',
    ],
    behind: [
      '{rival} has your likeness on their practice dummy. The nose is unkind.',
      '{rival} has not slept, and would like you to know whose fault that is.',
      '{rival} has written a speech for when they win. It is quite creased by now.',
    ],
  },
  3: {
    ahead: [
      '{rival} has commissioned a tapestry of you losing. It is nine yards long.',
      '{rival} has taught their village a song about you. The children know the harmonies.',
      '{rival} brought their whole family to watch. Their gran is making gestures.',
    ],
    level: [
      '{rival} has sworn an oath about you, in a church, during a wedding.',
      '{rival} and your knight have to be kept at opposite ends of the pie stall.',
      '{rival} has worn the same socks since you last met. For honour. Stand upwind.',
    ],
    behind: [
      '{rival} has shaved your name into their horse. The horse is embarrassed.',
      '{rival} turned down a castle to be here today. They would like you to feel bad about it.',
      '{rival} has forgiven the plague, the taxman and their brother. Not you.',
    ],
  },
};

/** After a competition, when a feud reaches a new level. */
export const grewLines: Readonly<Record<FeudLevel, readonly string[]>> = {
  0: [],
  1: [
    '{rival} has started asking people about you. Not nicely.',
    'You and {rival} have begun to notice each other across fields.',
  ],
  2: [
    '{rival} has stopped saying hello and started saying other things.',
    'The stewards now seat you and {rival} at different tables, in different tents.',
  ],
  3: [
    'It is official: you and {rival} are sworn enemies. The bakery has done a commemorative bun.',
    '{rival} has sworn revenge in front of witnesses, a priest and a confused goat.',
  ],
};

/** After winning a Matter of Honour, by how bad the feud had got. */
export const settledLines: Readonly<Record<FeudLevel, readonly string[]>> = {
  0: [],
  1: [
    '{rival} admits it was quite a good hat. That is that settled.',
    '{rival} says sorry to the ground, which is near enough.',
  ],
  2: [
    '{rival} has taken back what they said, including the drawings.',
    '{rival} shakes your hand and only squeezes a little. Honour is satisfied.',
  ],
  3: [
    '{rival} bows. Grown farmers weep. The song about you has had to be rewritten.',
    'The feud with {rival} is over. Three villages have the afternoon off and nobody knows what to talk about.',
  ],
};
