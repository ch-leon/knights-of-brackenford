// src/art/knights/village/index.ts — the medieval dressing for the inherited isometric grounds.
import type { PixelBuffer } from '../../pixel';
import { livery, type HouseId } from '../palette';
import { buildingArt } from './buildings';
import { BUILDING_IDS } from './catalogue';

export * from './catalogue';
export * from './decor';
export * from './layout';
export { buildingArt } from './buildings';
export type { LotArt, Moving } from './parts';

/** Every building in a house's colours as { key, buf }, the same shape as groundsTextures(). */
export function villageTextures(house: HouseId): { key: string; buf: PixelBuffer }[] {
  return BUILDING_IDS.map((id) => ({ key: `village-${house}-${id}`, buf: buildingArt(id, livery(house)).buf }));
}
export { emptyRoomArt, ROOM_ART, roomArt } from './rooms';
