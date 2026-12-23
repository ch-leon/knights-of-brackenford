// src/knights/people/looks.ts — dresses a knight for hire from the art kit's parts. Only picks
// names of parts: the drawing is in src/art/knights/.
import type { Beard, Expression, Face, HairColour, HairStyle, Headgear, Mark } from '../../art/knights/people/face';
import { EXPRESSIONS, HAIR_COLOURS, HAIR_STYLES, IRISES, MARKS, SKINS } from '../../art/knights/people/face';
import type { Build, Emblem, Look, Metal, Mount, Shield, Weapon } from '../../art/knights/roster';
import type { Rng } from '../../utils/rng';
import { HORSES } from './names';
import { chance, weighted, type Odds } from './roll';
import { LOOK_AGES, LOOK_ODDS, type Order } from './tuning';

/** Who may wear a beard goes by how they are styled: nobody called Dame or Sister has one. */
export interface Wearer { order: Order; age: number; beardless: boolean }

interface Wardrobe {
  build: Odds<Build>;
  /** Picks the clothes under the head: plate, or `hood` for leathers and `cap` for a page's tunic. */
  clothes: Look['head'];
  metal: Odds<Metal>;
  weapon: Odds<Weapon>;
  shield: Odds<Shield | 'none'>;
  emblem: Odds<Emblem>;
  headgear: Odds<Headgear>;
  /** Share who wear a cape. */
  cape?: number;
  extras?: Pick<Look, 'creamSurcoat' | 'fur' | 'quiver' | 'robe'>;
  mood?: Odds<Expression>;
  marks?: Odds<Mark>;
  hair?: Odds<HairStyle>;
  raises?: Look['raises'];
}

const WARDROBE: Readonly<Record<Order, Wardrobe>> = {
  Paladin: {
    build: { balanced: 4, nimble: 2, heavy: 2 }, clothes: 'winged', metal: { silver: 5, steel: 2 }, weapon: { longsword: 4, broadsword: 2, mace: 1 },
    shield: { round: 3, kite: 2, heater: 2 }, emblem: { wing: 3, star: 2, sun: 2, cross: 1 }, cape: 0.6,
    headgear: { winglet: 4, circlet: 3, none: 3, crested: 2, sallet: 2, coif: 1, bascinet: 1, chaplet: 1 }, mood: { bright: 3, stern: 2, wry: 1, sleepy: 1 },
  },
  Squire: {
    build: { compact: 4, nimble: 2 }, clothes: 'cap', metal: { steel: 1 }, weapon: { dagger: 3, shortsword: 3 },
    shield: { buckler: 4, round: 1, none: 1 }, emblem: { star: 3, leaf: 2, cross: 1, claw: 1 },
    headgear: { none: 5, cap: 3, pot: 2, wrap: 2, kettle: 1, coif: 1, nasal: 1 }, mood: { bright: 4, wry: 2, sleepy: 2, stern: 1 }, marks: { freckles: 3, plaster: 2 },
  },
  Archer: {
    build: { nimble: 4, balanced: 2, compact: 1 }, clothes: 'hood', metal: { steel: 1 }, weapon: { shortsword: 3, dagger: 2 },
    shield: { none: 1 }, emblem: { leaf: 4, claw: 1, wing: 1, star: 1 }, extras: { quiver: true },
    headgear: { hood: 4, none: 3, cap: 2, wrap: 2, chaplet: 1, antlers: 1, kettle: 1 }, mood: { wry: 3, bright: 2, stern: 2, sleepy: 1 },
  },
  Templar: {
    build: { balanced: 4, heavy: 3 }, clothes: 'greatHelm', metal: { steel: 4, iron: 1 }, weapon: { longsword: 4, mace: 2, broadsword: 2 },
    shield: { kite: 4, heater: 2, tower: 1 }, emblem: { cross: 4, sun: 3, lion: 1 }, extras: { creamSurcoat: true }, cape: 0.35,
    headgear: { coif: 4, greathelm: 3, kettle: 2, nasal: 2, none: 2, sallet: 1 }, mood: { stern: 4, sleepy: 1, wry: 1, fierce: 1 },
  },
  Crusader: {
    build: { heavy: 4, balanced: 2 }, clothes: 'bascinet', metal: { steel: 4, iron: 2 }, weapon: { broadsword: 4, longsword: 1, axe: 2 },
    shield: { tower: 3, kite: 2, heater: 2 }, emblem: { cross: 3, lion: 2, claw: 1, sun: 1 },
    headgear: { nasal: 4, sallet: 3, kettle: 2, coif: 2, none: 2, bascinet: 2, crested: 1 }, mood: { stern: 3, fierce: 2, wry: 1, bright: 1 },
  },
  Berserker: {
    build: { heavy: 4, balanced: 2, nimble: 1 }, clothes: 'horned', metal: { iron: 4, steel: 1 }, weapon: { axe: 5, mace: 2, broadsword: 1 },
    shield: { none: 1 }, emblem: { claw: 4, lion: 1, leaf: 1 }, extras: { fur: true },
    headgear: { none: 4, horned: 3, antlers: 3, wrap: 1, nasal: 1 }, mood: { fierce: 5, bright: 1, sleepy: 1, wry: 1 }, marks: { paint: 4, scar: 3, patch: 1 },
    hair: { shaggy: 3, long: 2, braids: 3, topknot: 3, bald: 1, curls: 1 },
  },
  Cleric: {
    build: { balanced: 3, compact: 2, heavy: 1, nimble: 1 }, clothes: 'tonsure', metal: { steel: 1 }, weapon: { mace: 4, dagger: 1 },
    shield: { none: 1 }, emblem: { cross: 4, sun: 2, star: 1, leaf: 1 }, extras: { robe: true },
    headgear: { none: 6, hood: 3, coif: 1, chaplet: 2, circlet: 1 }, mood: { sleepy: 2, bright: 2, stern: 2, wry: 2 },
    hair: { tonsure: 4, bald: 2, crop: 2, bob: 2, bun: 2, curls: 1, braids: 1 },
  },
  Commander: {
    build: { balanced: 4, heavy: 2 }, clothes: 'crowned', metal: { steel: 3, silver: 2 }, weapon: { longsword: 4, broadsword: 2 },
    shield: { heater: 3, kite: 1, none: 1 }, emblem: { lion: 4, claw: 1, sun: 1, star: 1 }, cape: 1, raises: 'banner',
    headgear: { crested: 4, circlet: 3, none: 3, sallet: 2, winglet: 1, bascinet: 1 }, mood: { stern: 3, wry: 2, bright: 1, fierce: 1 }, marks: { scar: 3, patch: 2 },
  },
};

const BEARDS_WORN: Odds<Beard> = { none: 7, stubble: 3, moustache: 2, goatee: 2, full: 3, long: 1, forked: 1 };
const COATS: readonly Mount['coat'][] = ['bay', 'dun', 'grey', 'black', 'chestnut', 'white', 'roan', 'palomino'];
const YOUNG_HAIR: readonly HairColour[] = HAIR_COLOURS.filter((c) => c !== 'grey' && c !== 'white');

export function dress(rng: Rng, { order, age, beardless }: Wearer): Look & { face: Face } {
  const w = WARDROBE[order];
  // Rolled whether or not they can be used, so the rest of the look doesn't hang on age or style.
  const beard = weighted(rng, BEARDS_WORN), grey = chance(rng, LOOK_ODDS.grey), marked = chance(rng, LOOK_ODDS.mark);
  const face: Face = {
    skin: rng.pick(SKINS),
    hair: w.hair ? weighted(rng, w.hair) : rng.pick(HAIR_STYLES.filter((h) => h !== 'tonsure')),
    hairColour: age >= LOOK_AGES.grey && grey ? rng.pick(['grey', 'white'] as const) : rng.pick(YOUNG_HAIR),
    beard: beardless || age < LOOK_AGES.beard ? 'none' : beard,
    expression: w.mood ? weighted(rng, w.mood) : rng.pick(EXPRESSIONS),
    iris: rng.pick(IRISES),
    mark: marked ? (w.marks ? weighted(rng, w.marks) : rng.pick(MARKS.filter((m) => m !== 'none' && m !== 'paint'))) : 'none',
    headgear: weighted(rng, w.headgear),
    ...(age >= LOOK_AGES.lined ? { lined: true as const } : {}),
  };
  const shield = weighted(rng, w.shield), cape = chance(rng, w.cape ?? 0);
  return {
    build: weighted(rng, w.build), head: w.clothes, face, metal: weighted(rng, w.metal), weapon: weighted(rng, w.weapon), emblem: weighted(rng, w.emblem),
    ...(shield === 'none' ? {} : { shield }), ...(cape ? { cape: true as const } : {}), ...w.extras, raises: w.raises ?? 'weapon',
  };
}

export function saddle(rng: Rng): Mount {
  const coat = rng.pick(COATS), name = rng.pick(HORSES);
  return chance(rng, LOOK_ODDS.horseNamed) ? { name, coat } : { coat };
}

/** The first thing you see from across the yard: the hat, or the hair if there isn't one. */
export const silhouette = ({ headgear, hair }: Face): string => (headgear === 'none' ? hair : headgear);
