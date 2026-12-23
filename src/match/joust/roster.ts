// src/match/joust/roster.ts — the named knights as jousters.
import { HOUSE_IDS, HOUSES, type HouseId } from '../../art/knights/palette';
import { KNIGHTS, type KnightId } from '../../art/knights/roster';
import type { Jouster } from './types';

export function jouster(id: KnightId, house: HouseId = KNIGHTS[id].house): Jouster {
  const { name, stats: s } = KNIGHTS[id];
  return { id, name, house, stats: { strength: s.strength, speed: s.speed, defense: s.defense, melee: s.melee, nerve: s.piety } };
}

/** The colours a rival wears: their own, or the next house along if that would match the other rider. */
export const rivalHouse = (rival: KnightId, taken: HouseId): HouseId => awayColours(KNIGHTS[rival].house, taken);
/** The same for anyone, by the colours they turned up in. */
export function awayColours(own: HouseId, taken: HouseId): HouseId {
  return own === taken || HOUSES[own].cloth === HOUSES[taken].cloth ? HOUSE_IDS[(HOUSE_IDS.indexOf(own) + 1) % HOUSE_IDS.length]! : own;
}
