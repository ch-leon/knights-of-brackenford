// src/knights/rivals/tuning.ts — every number in the feuds, and what moving it does.
export const RIVALS_TUNING = {
  /** Bad blood from each joust. Being beaten stings more than winning, and landing in the mud stings most. */
  heat: { won: 1, lost: 2, fell: 1 },
  /** The heat that each feud level starts at. Lower makes feuds quicker to start. */
  levels: [0, 4, 9, 15] as const,
  /** Heat never goes above this, so even an old feud can cool down. */
  most: 20,
  /** The share of the heat that lasts into a new season. */
  keeps: 0.5,
  /** Extra renown for settling a feud, by the level it had reached. A Matter of Honour pays 14 on its own. */
  settling: [0, 4, 8, 14] as const,
  /** Jousts against a house, all three of its riders together, before you hear a rumour of how they ride, and before you are told plainly. */
  learn: { rumour: 2, habit: 6 },
} as const;
