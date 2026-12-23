// src/art/knights/village/catalogue.ts — every building type in bible section 8, plus the keep.
//
// This is the art's catalogue, not the economy's: footprints and names only. What a building
// costs or pays is a game decision still to be made, so it is not guessed at here.
export const GROUPS = ['keep', 'training', 'living', 'making', 'earning', 'fine'] as const;
export type Group = (typeof GROUPS)[number];
export const GROUP_NAMES: Readonly<Record<Group, string>> = {
  keep: 'The keep', training: 'Training', living: 'Living', making: 'Making', earning: 'Earning', fine: 'Fine things',
};

export interface BuildingDef {
  name: string;
  group: Group;
  /** Footprint in tiles, along the grid's x and y. */
  w: number;
  h: number;
  /** One line for the lab's inspector. */
  blurb: string;
}

export const BUILDINGS = {
  keep: { name: 'Keep', group: 'keep', w: 4, h: 4, blurb: 'Seat of the house. The village grows around it.' },
  tiltyard: { name: 'Tiltyard', group: 'training', w: 6, h: 3, blurb: 'Lists and a tilt rail for practising the joust.' },
  sparringRing: { name: 'Sparring ring', group: 'training', w: 2, h: 2, blurb: 'A roped ring for sword work.' },
  archeryButts: { name: 'Archery butts', group: 'training', w: 3, h: 2, blurb: 'Straw targets at the end of a short range.' },
  pellYard: { name: 'Pell yard', group: 'training', w: 2, h: 2, blurb: 'Posts and straw men that never hit back.' },
  barracks: { name: 'Barracks', group: 'living', w: 3, h: 2, blurb: 'Bunks for the household.' },
  chapel: { name: 'Chapel', group: 'living', w: 2, h: 3, blurb: 'Quiet, coloured glass and one loud bell.' },
  infirmary: { name: 'Infirmary', group: 'living', w: 2, h: 2, blurb: 'Where the melee ends for some.' },
  messHall: { name: 'Mess hall', group: 'living', w: 3, h: 2, blurb: 'Long tables, two chimneys.' },
  smithy: { name: 'Smithy', group: 'making', w: 2, h: 2, blurb: 'Forge, anvil and an open front.' },
  armoury: { name: 'Armoury', group: 'making', w: 2, h: 2, blurb: 'Stone walls round the good steel.' },
  stables: { name: 'Stables', group: 'making', w: 3, h: 2, blurb: 'Stalls for the horses that carry the lances.' },
  fletcher: { name: 'Fletcher', group: 'making', w: 2, h: 2, blurb: 'Bows, arrows and a great many feathers.' },
  field: { name: 'Wheat field', group: 'earning', w: 2, h: 2, blurb: 'Ripe rows and one scarecrow.' },
  market: { name: 'Market stalls', group: 'earning', w: 2, h: 2, blurb: 'Striped awnings on a cobbled pitch.' },
  tavern: { name: 'Tavern', group: 'earning', w: 2, h: 2, blurb: 'Warm windows and a hanging sign.' },
  mill: { name: 'Mill', group: 'earning', w: 2, h: 2, blurb: 'Turns the wheat into flour.' },
  garden: { name: 'Garden', group: 'fine', w: 2, h: 2, blurb: 'Clipped hedges round a small fountain.' },
  statue: { name: 'Statue', group: 'fine', w: 1, h: 1, blurb: 'Somebody’s grandfather, probably.' },
  banner: { name: 'Banner', group: 'fine', w: 1, h: 1, blurb: 'The house colours on a tall pole.' },
} as const satisfies Record<string, BuildingDef>;

export type BuildingId = keyof typeof BUILDINGS;
export const BUILDING_IDS = Object.keys(BUILDINGS) as BuildingId[];
export const building = (id: BuildingId): BuildingDef => BUILDINGS[id];
