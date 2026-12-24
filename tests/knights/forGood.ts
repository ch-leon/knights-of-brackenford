// For tests about something else: everybody signed for good, so that nobody's contract runs out halfway through.
import type { HouseState } from '../../src/knights/house';

export const signedForGood = <G extends { house: HouseState }>(game: G): G => ({ ...game, house: { ...game.house, knights: game.house.knights.map((k) => ({ ...k, contract: { signed: 1, until: 99 * 12 } })) } });
