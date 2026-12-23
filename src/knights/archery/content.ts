// src/knights/archery/content.ts — every word in the Popinjay. {name} is whoever is shooting; use they and
// their, so any knight can be dropped in. Which line you get goes by the arrow, so it never costs a die.
import type { Stand } from './types';

export const POPINJAY_TEXT = {
  how: 'One wooden parrot on one very tall pole. Take turns, and whoever knocks off the last feather wins.',
} as const;

export interface StandInfo { name: string; gain: string; risk: string }
export const STAND_INFO: Readonly<Record<Stand, StandInfo>> = {
  near: { name: 'Stand near', gain: 'Hard to miss', risk: 'One feather' },
  middle: { name: 'Stand back', gain: 'Two feathers', risk: 'About even' },
  far: { name: 'Stand far', gain: 'Three feathers', risk: 'Easy to miss, hates wind' },
};
/** By force, 0 to 3. */
export const WINDS = ['Not a breath', 'A bit of a breeze', 'Bunting sideways', 'Hats off, literally'] as const;

export const LINES: Readonly<Record<Stand, { hit: readonly string[]; miss: readonly string[] }>> = {
  near: {
    hit: ['{name} takes one feather, politely.', '{name} plinks it. The parrot looks annoyed.', 'A tidy little shot from {name}. One feather down.'],
    miss: ['{name} misses from there. From there!', '{name} hits the pole. The pole was not the question.', 'The parrot does not move. {name} does, quite quickly, to the back.'],
  },
  middle: {
    hit: ['{name} spins it right round. Two feathers down.', 'Thwack. {name} has given it a haircut.', '{name} takes two feathers and a small bow.'],
    miss: ['{name} parts the air just beside its beak.', '{name} shoots a cloud. It had it coming.', 'Close. {name} blames the parrot for flinching.'],
  },
  far: {
    hit: ['{name} hits it from the next field! Three feathers, and one from a real bird.', 'From all the way back there! {name} will never stop talking about this.', '{name} nearly takes its head off. The children cheer, then worry.'],
    miss: ['{name} lets fly. Somewhere, a greenhouse.', 'The arrow comes down eventually. {name} apologises to the cider tent.', '{name} aims for the parrot and wins an argument with a weathercock.'],
  },
};
export const DOWN = ['{name} brings the parrot down! It is deader than it was before.', 'Down it comes! {name} wins, and the parrot lands in the soup.', 'Off the pole and into history. {name} has killed a piece of wood!'] as const;
