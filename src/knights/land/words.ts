// src/knights/land/words.ts — what the land is called and what is said about it. Drafts.
import type { LandWhy, PlotGround, PlotId } from './types';

export const PLOT_NAMES: Readonly<Record<PlotId, string>> = {
  hobb: 'Hobb’s Acre', damp: 'Damp Meadow', crooked: 'Crooked Wood', rows: 'The Long Rows', duck: 'Duck Meadow', squirrel: 'Squirrel’s End',
  tilt: 'Tilt Field', nettle: 'Nettle Common', bridge: 'Bridge Acre', low: 'Low Water', keepback: 'Keepback Wood', stumps: 'Old Stumps',
};
export const GROUND_WORDS: Readonly<Record<PlotGround, { name: string; about: string }>> = {
  soil: { name: 'Good soil', about: 'Anything grows here, and the turnips know it.' },
  grazing: { name: 'Grazing', about: 'Grass, more grass, and something to eat it one day.' },
  timber: { name: 'Timber', about: 'Good straight trees, and one that has other ideas.' },
};
export const WHY_WORDS: Readonly<Record<LandWhy, string>> = {
  start: 'It has been yours since the first day.', quest: 'Your knights won it on a quest.', older: 'Your knights won it a while ago, and somebody has finally put up a fence.',
};
export const LAND_WORDS = {
  won: (plot: PlotId, ground: PlotGround, held: number): string => `${PLOT_NAMES[plot]} is yours now, and has been cleared. ${GROUND_WORDS[ground].name}. That makes ${held} plots.`,
  full: 'There is no wild land left round here, so the prize was paid in crowns',
  wild: 'Nobody’s, unless you ask the brambles.',
  next: 'The next land you win will be this.',
  theirs: (house: string): string => `It belongs to ${house}.`,
} as const;
