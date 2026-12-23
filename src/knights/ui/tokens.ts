// src/knights/ui/tokens.ts — the house screens' sizes and colours. The only copy: style.ts writes
// each one out as a `--kn-…` property, and tests/knights/ui.test.ts holds them to the rules in
// docs/knights/phone-comfort.md. No DOM.

/**
 * Text sizes in rem, so Settings › Text size (src/ui/textSize.ts) scales every one of them.
 * 1rem is 16px at Normal. Nothing is smaller than `small`, which is 12px.
 */
export const TEXT = {
  /** Labels and the second line of a card. */
  small: 0.75,
  /** Words you read. */
  body: 0.875,
  /** Buttons, and anything typed into: iPhones zoom the page into a field under 16px. */
  button: 1,
  /** Names and card headings, in the pixel face. It draws small, so this is as low as it goes. */
  name: 1.25,
  title: 1.625,
  /** The one number a screen is about. */
  big: 2.25,
} as const;
export type TextStep = keyof typeof TEXT;

export const MIN_TEXT_PX = 12;
/** The pixel face (Jersey 10) is about two thirds the height of Inter at one size. */
export const MIN_PIXEL_FACE_PX = 20;

/** Sizes in CSS px. These don't follow Text size: a thumb stays the same, and boxes grow with their words. */
export const SIZE = {
  /** The least a finger is given to hit, each way. */
  tap: 48,
  /** The main button of a screen. */
  thumb: 56,
  /** Between two things you can tap, so a near miss hits neither. */
  gap: 8,
  /** From the edge of the screen, on top of the notch and the home bar. */
  edge: 12,
} as const;

/** Night: panels over the village and the lists. Paper: notices, slips and the hiring board. */
export const NIGHT = {
  ink: '#141a2c',
  panel: '#1f2942',
  raised: '#2d3a5a',
  /** Rules between things. Too faint to be the only edge of something you tap. */
  line: '#435378',
  /** The edge of something you tap. */
  edge: '#8494bd',
  text: '#f5ecd7',
  soft: '#b9c2d8',
  gold: '#f4c653',
  onGold: '#2a1c10',
  good: '#9df28a',
  bad: '#ffb0a4',
  mixed: '#ffd48a',
} as const;
export type Colour = keyof typeof NIGHT;

/** The same names on parchment, so one part works on both. */
export const PAPER: Readonly<Record<Colour, string>> = {
  ink: '#d6bf9e',
  panel: '#ead9b8',
  raised: '#f5ead2',
  line: '#b99c74',
  edge: '#7d5f3f',
  text: '#3a2418',
  soft: '#5f4330',
  gold: '#f4c653',
  onGold: '#2a1c10',
  good: '#24591f',
  bad: '#8c211b',
  mixed: '#6b4708',
};

export const SURFACES = { night: NIGHT, paper: PAPER } as const;
export type Surface = keyof typeof SURFACES;
