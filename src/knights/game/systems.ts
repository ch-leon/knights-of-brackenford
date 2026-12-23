// src/knights/game/systems.ts — the one list where a system joins the game. To add one: a field on Game,
// and a line in SYSTEMS. Its save section, its week and its screens all follow from that line.
import type { HouseState, Town } from '../house';
import type { LiegeState } from '../liege';
import type { NeighboursState } from '../neighbours';
import type { RivalLedger } from '../rivals';
import type { Circuit } from '../tourney';
import { circuit } from './circuit';
import { competitions, type CompetitionsState } from './competitions';
import { crier, type CrierState } from './crier';
import { liege } from './liege';
import { neighbours } from './neighbours';
import { rivals } from './rivals';
import { steward, type StewardState } from './steward';
import { HOUSE_SCREENS } from './screens';
import type { ScreenDef, System } from './system';
import { village } from './village';

export interface Game {
  house: HouseState;
  village: Town;
  competitions: CompetitionsState;
  circuit: Circuit;
  crier: CrierState;
  neighbours: NeighboursState;
  rivals: RivalLedger;
  steward: StewardState;
  liege: LiegeState;
}

/** Any one of the systems. `house` is not among them: it is what they all stand on. */
type AnySystem = { [K in Exclude<keyof Game, 'house'>]: System<Game, K> }[Exclude<keyof Game, 'house'>];

/** Steps that share a place in the week run in this order. Mornings run the other way, so the Crier reads what the competitions did before they clear it. */
export const SYSTEMS: readonly AnySystem[] = [village, competitions, circuit, crier, neighbours, rivals, steward, liege];

/** Every screen there is. The house's own come first. */
export const SCREENS: readonly ScreenDef<Game>[] = [...HOUSE_SCREENS, ...SYSTEMS.flatMap((s) => s.screens ?? [])];
