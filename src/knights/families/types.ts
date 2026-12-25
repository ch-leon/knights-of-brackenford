// src/knights/families/types.ts — the shapes the families work in. The state is plain data, so a save can hold all of it.
import type { HouseId } from '../../art/knights/palette';
import type { Face } from '../../art/knights/people/face';
import type { PlotGround, PlotId } from '../../art/knights/village/plots';
import type { Looks } from '../../art/knights/village/villagers';
import type { YardId } from '../../art/knights/village/homes';
import type { BuildingId } from '../../art/knights/village/catalogue';
import type { NeighbourId } from '../neighbours/content';
import type { AffairId } from './affairs';
import type { FamilyId } from './content';

/** What somebody spends the day at. The village shows it: src/knights/ui/daily.ts. */
export type Trade = 'farm' | 'herd' | 'chop' | 'smith' | 'drill' | 'potter' | 'play' | 'sell';
export interface Soul {
  name: string;
  /** What they do, or what everybody says about them. */
  job: string;
  look: Looks;
  works: Trade;
  /** What they say when you tap them. */
  says: string;
}

export interface Family {
  /** As it reads in the middle of a sentence: "the Tulls", "Bess Harrow". */
  name: string;
  /** Leave out for a family of several. It picks "has" over "have". */
  one?: true;
  /** Whoever does the talking at court, and what they are. */
  head: string;
  role: string;
  face: Omit<Face, 'mark'>;
  /** Who they are and why they came. */
  from: string;
  /** What they say when they ask for work, and when they ask for land. 190 characters at most. */
  asks: string;
  settles: string;
  /** What happens when you take them on, when you turn them away, and what you hear of them a few weeks after that. */
  stays: string;
  goes: string;
  heard: string;
  /** For the card. */
  brings: string;
  wants: string;
  ground: PlotGround | 'any';
  friend: FamilyId | null;
  foe: FamilyId | null;
  /** Which neighbour would take them in. `anybody` goes to whoever has the most crowns, and null to nobody. */
  taker: NeighbourId | 'anybody' | null;
  /** A building in the village that makes them likelier to come. */
  draw?: BuildingId;
  /** They only come while this knight is in the house, and the knight remembers how you treat them. */
  kin?: string;
  /** They come in the snow, in trouble, and ask for land at once. */
  winter?: true;
  /** Their cottage: one of three shapes, the colour of the door, and what is lying about outside. */
  home: { shape: 0 | 1 | 2; door: number; yard: YardId };
  souls: readonly Soul[];
}

export interface Settler {
  id: FamilyId;
  /** The turn they came to work. */
  since: number;
  /** Where they live, or null while they sleep in the barn. */
  plot: PlotId | null;
  /** The turn they were given it. */
  settled?: number;
  /** The last turn you asked them to wait another season. */
  waited?: number;
}
export type GoneWhy = 'refused' | 'noPlot' | 'unheard' | 'sentAway' | 'unhappy';
export interface Leaver {
  id: FamilyId;
  /** The turn they first came, and the turn they went. */
  since: number;
  left: number;
  /** The house that took them in, if one did. */
  to: HouseId | null;
  why: GoneWhy;
}
export interface FamiliesState {
  /** Everybody on your land, first come first. */
  here: readonly Settler[];
  gone: readonly Leaver[];
  /** What has been settled at court: when, and the chapter it leads to, if it leads to one. Nothing comes up twice. */
  told?: Readonly<Partial<Record<AffairId, Told>>>;
  /** Families a friend has already asked you to fetch home. */
  askedBack?: readonly FamilyId[];
}
export interface Told { turn: number; next: string | null }
