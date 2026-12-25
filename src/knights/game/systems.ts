// src/knights/game/systems.ts — the one list where a system joins the game. To add one: a field on Game,
// and a line in SYSTEMS. Its save section, its week and its screens all follow from that line.
import type { Armoury } from '../armoury';
import type { DutiesState, HouseState, Town } from '../house';
import type { EstateState } from '../estate';
import type { FamiliesState } from '../families';
import type { FeastState } from '../feast';
import type { Keep } from '../keep';
import type { LiegeState } from '../liege';
import type { Memory } from '../memory';
import type { NeighboursState } from '../neighbours';
import type { QuestState } from '../quests';
import type { HousesState } from '../houses';
import type { Hosting } from '../hosting';
import type { RivalLedger, StrangerState, HatRack } from '../rivals';
import { ageing, type AgeingState } from './ageing';
import { armoury } from './armoury';
import { brings, type BringsState } from './brings';
import { banner, type BannerState } from './banner';
import type { Circuit } from '../tourney';
import { circuit } from './circuit';
import { competitions, type CompetitionsState } from './competitions';
import { contracts, type ContractsState } from './contracts';
import { court, type CourtState } from './court';
import { crier, type CrierState } from './crier';
import { duties } from './duties';
import { estate } from './estate';
import { families } from './families';
import { feast } from './feast';
import { hosting } from './hosting';
import { keep } from './keep';
import { keepsakes, type KeepsakesState } from './keepsakes';
import { legs, type LegsState } from './legs';
import { liege } from './liege';
import { memory } from './memory';
import { neighbours } from './neighbours';
import { quests } from './quests';
import { lodgers, type LodgersState } from './lodgers';
import { hiring, type HiringState } from './hiring';
import { hats } from './hats';
import { houses } from './houses';
import { rivals } from './rivals';
import { steward, type StewardState } from './steward';
import { stranger } from './stranger';
import { HOUSE_SCREENS } from './screens';
import { supper, type SupperState } from './supper';
import type { ScreenDef, System } from './system';
import { village } from './village';

export interface Game {
  house: HouseState;
  village: Town;
  lodgers: LodgersState;
  competitions: CompetitionsState;
  circuit: Circuit;
  /** How tired everybody is, yours and the rivals'. The circuit moves it on as each week ends. */
  legs: LegsState;
  /** The horses and gear the house owns. */
  armoury: Armoury;
  hosting: Hosting;
  crier: CrierState;
  keepsakes: KeepsakesState;
  quests: QuestState;
  neighbours: NeighboursState;
  hiring: HiringState;
  houses: HousesState;
  /** Who has said they will retire, and how good everybody once was. */
  ageing: AgeingState;
  rivals: RivalLedger;
  hats: HatRack;
  steward: StewardState;
  liege: LiegeState;
  supper: SupperState;
  duties: DutiesState;
  keep: Keep;
  banner: BannerState;
  stranger: StrangerState;
  feast: FeastState;
  memory: Memory;
  court: CourtState;
  /** Who lives on your land, and who has gone elsewhere. */
  families: FamiliesState;
  /** The dues, the grain, and who has said they will leave. */
  estate: EstateState;
  /** What everybody on your land has done for you, and the old knights among them. */
  brings: BringsState;
  /** Knights whose contracts ran out, and who are looking for a house. */
  contracts: ContractsState;
}

/** Any one of the systems. `house` is not among them: it is what they all stand on. */
type AnySystem = { [K in Exclude<keyof Game, 'house'>]: System<Game, K> }[Exclude<keyof Game, 'house'>];

/** Steps that share a place in the week run in this order. Mornings run the other way, so the Crier reads what the competitions did before they clear it, and the keep adds to a new season's calendar once there is one. The court's comes after nearly everybody's, so that whoever comes to see you comes about the new week. */
export const SYSTEMS: readonly AnySystem[] = [memory, court, village, keep, competitions, hosting, circuit, legs, armoury, crier, keepsakes, quests, neighbours, houses, ageing, contracts, rivals, steward, supper, liege, duties, stranger, lodgers, hiring, hats, banner, feast, families, estate, brings];

/** Every screen there is. The house's own come first. */
export const SCREENS: readonly ScreenDef<Game>[] = [...HOUSE_SCREENS, ...SYSTEMS.flatMap((s) => s.screens ?? [])];
