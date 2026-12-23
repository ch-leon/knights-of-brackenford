// src/art/knights/people/face.ts — what makes one hired knight's head theirs: the parts and their
// colours. The eight named knights keep the hand-drawn heads in ../heads.ts and have no Face.
import { livery, SILVER, SKIN, STEEL, IRON, TAN, type HouseId, type Livery, type Ramp } from '../palette';
import type { Metal } from '../roster';

export const SKINS = ['pale', 'fair', 'rosy', 'tan', 'olive', 'brown', 'deep', 'umber'] as const;
export type Skin = (typeof SKINS)[number];
export const HAIR_COLOURS = ['black', 'brown', 'chestnut', 'ginger', 'blonde', 'ash', 'grey', 'white'] as const;
export type HairColour = (typeof HAIR_COLOURS)[number];
export const HAIR_STYLES = ['bald', 'tonsure', 'crop', 'shaggy', 'bob', 'long', 'braids', 'bun', 'curls', 'topknot'] as const;
export type HairStyle = (typeof HAIR_STYLES)[number];
export const BEARDS = ['none', 'stubble', 'moustache', 'goatee', 'full', 'long', 'forked'] as const;
export type Beard = (typeof BEARDS)[number];
export const EXPRESSIONS = ['bright', 'stern', 'fierce', 'sleepy', 'wry'] as const;
export type Expression = (typeof EXPRESSIONS)[number];
export const IRISES = ['brown', 'green', 'blue', 'grey', 'amber'] as const;
export type Iris = (typeof IRISES)[number];
export const MARKS = ['none', 'freckles', 'scar', 'patch', 'paint', 'plaster'] as const;
export type Mark = (typeof MARKS)[number];
export const HEADGEAR = [
  'none', 'hood', 'cap', 'coif', 'kettle', 'nasal', 'sallet', 'crested', 'horned', 'antlers', 'winglet',
  'circlet', 'chaplet', 'wrap', 'pot', 'greathelm', 'bascinet',
] as const;
export type Headgear = (typeof HEADGEAR)[number];

/** How a rival feels about you. It takes over their usual expression, and nobody is born with one: see `inTemper`. */
export const TEMPERS = ['bruised', 'smug', 'nervous', 'furious'] as const;
export type Temper = (typeof TEMPERS)[number];

export interface Face {
  skin: Skin;
  hair: HairStyle;
  hairColour: HairColour;
  beard: Beard;
  expression: Expression;
  iris: Iris;
  mark: Mark;
  headgear: Headgear;
  /** Old enough to show it. Portraits only: a sprite has no room for wrinkles. */
  lined?: true;
  /** The hat was somebody else's: it keeps their house's colours and their metal. See trophy.ts. */
  hatHouse?: HouseId;
  hatMetal?: Metal;
  temper?: Temper;
}

/** The same person in this temper, or as they usually are. Nothing else about them changes, and the original is left alone. */
export function inTemper<T extends { look: { face?: Face } }>(who: T, temper: Temper | null): T {
  const { face } = who.look;
  if (!face || (face.temper ?? null) === temper) return who;
  const { temper: _was, ...usual } = face;
  return { ...who, look: { ...who.look, face: temper ? { ...usual, temper } : usual } };
}

/** Nothing of the person shows, so two of these are told apart by their colours alone. */
export const CLOSED: ReadonlySet<Headgear> = new Set<Headgear>(['greathelm', 'bascinet']);

/** How much of the hair a hat leaves showing: all of it, only what hangs below the brim, or none. */
export const HAIR_UNDER: Readonly<Record<Headgear, 'all' | 'below' | 'none'>> = {
  none: 'all', circlet: 'all', chaplet: 'all', wrap: 'all', cap: 'below', kettle: 'below', nasal: 'below', sallet: 'below', crested: 'below',
  horned: 'below', antlers: 'below', winglet: 'below', pot: 'below', hood: 'none', coif: 'none', greathelm: 'none', bascinet: 'none',
};
/** Styles with a bare scalp to draw. */
export const SHAVEN: ReadonlySet<HairStyle> = new Set<HairStyle>(['bald', 'tonsure', 'topknot']);
/** Styles with enough at the sides to show under a brim. */
export const HANGS: ReadonlySet<HairStyle> = new Set<HairStyle>(['bob', 'long', 'curls', 'tonsure']);

export const SKIN_TONES: Readonly<Record<Skin, Ramp>> = {
  pale: [0x7e4a50, 0xcb8a7c, 0xf2bfa4, 0xffdcc4, 0xfff0e0],
  fair: SKIN,
  rosy: [0x7c3a3a, 0xcc7460, 0xf0a288, 0xffc6ac, 0xffe2d0],
  tan: TAN,
  olive: [0x5a3a2c, 0x97683f, 0xc4935c, 0xe3b983, 0xf6dbae],
  brown: [0x4a2630, 0x83452f, 0xad6b43, 0xd0905f, 0xecb98a],
  deep: [0x331b28, 0x5f3029, 0x874c36, 0xab6c4b, 0xd09a72],
  umber: [0x241522, 0x432426, 0x633a30, 0x875442, 0xb07f63],
};

export const HAIR_TONES: Readonly<Record<HairColour, Ramp>> = {
  black: [0x14121e, 0x232031, 0x373246, 0x544d62, 0x827a92],
  brown: [0x2f1a1a, 0x55301f, 0x7d4a29, 0xa9693a, 0xd29a5e],
  chestnut: [0x33141c, 0x5e2424, 0x8c3a2a, 0xb85a38, 0xe08f5c],
  ginger: [0x6a2a1c, 0xa8481f, 0xdb7327, 0xf59f45, 0xffcf85],
  blonde: [0x6f4a22, 0xb0802f, 0xe0b34a, 0xf7d678, 0xfff1b8],
  ash: [0x453c3a, 0x73665c, 0xa19381, 0xc9bca4, 0xe9dfc8],
  grey: [0x4a4658, 0x75718a, 0xa09cb0, 0xc6c3d0, 0xe8e6ee],
  white: [0x6d6a80, 0xa9a8ba, 0xd7d6e0, 0xf3f2f6, 0xffffff],
};

export const IRIS_TONES: Readonly<Record<Iris, number>> = {
  brown: 0x6b3d28, green: 0x3f7a4a, blue: 0x3878b8, grey: 0x6d7a8c, amber: 0xb87420,
};

export const METAL_TONES: Readonly<Record<Metal, Ramp>> = { steel: STEEL, iron: IRON, silver: SILVER };
/** The colours and metal to draw their hat in: their own, unless they won it. */
export const hatPaint = ({ hatHouse, hatMetal }: Face, own: { c: Livery; metal: Ramp }): { c: Livery; metal: Ramp } =>
  ({ c: hatHouse ? livery(hatHouse) : own.c, metal: hatMetal ? METAL_TONES[hatMetal] : own.metal });
export const BONE: Ramp = [0x6b5648, 0xa8917a, 0xdccbaa, 0xf4e8cd, 0xffffff];
