// src/art/knights/village/index.ts — the medieval dressing for the inherited isometric grounds.
import type { PixelBuffer } from '../../pixel';
import { livery, type HouseId } from '../palette';
import { buildingArt } from './buildings';
import { BUILDING_IDS } from './catalogue';
import type { Season } from './seasons';

export * from './catalogue';
export * from './decor';
export * from './field';
export * from './keepsakes';
export * from './layout';
export * from './plots';
export * from './water';
export {
  BUNTING_STAGES, buntingOf, duskAt, duskTint, glowOf, groundTiles, haloArt, SEASON_NAMES, seasonOf, SEASONS, sunsetOf, weekOfYear, YEAR_WEEKS, type GroundTiles, type Season,
} from './seasons';
export { buildingArt, litColours } from './buildings';
export * from './homes';
export * from './lodgers';
export * from './villagers';
export type { LotArt, Moving } from './parts';

/** Every building in a house's colours as { key, buf }, the same shape as groundsTextures(). */
export function villageTextures(house: HouseId, season: Season = 'summer'): { key: string; buf: PixelBuffer }[] {
  return BUILDING_IDS.map((id) => ({ key: `village-${house}-${id}${season === 'summer' ? '' : `-${season}`}`, buf: buildingArt(id, livery(house), season).buf }));
}
export { SHOWGROUND, showgroundArt, type Showground } from './showground';
export { emptyRoomArt, ROOM_ART, roomArt } from './rooms';
export { FEAST_ART, feastArt } from './feast';
