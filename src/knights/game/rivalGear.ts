// src/knights/game/rivalGear.ts — the seven rival houses' things in the house game: what they ride in this week, what an event does to
// it, and what has changed since you last looked. The rules are in src/knights/houses/gear.ts, and their week in game/houses.ts.
import type { HouseId } from '../../art/knights';
import { EMPTY, type Armoury, type HorseNews } from '../armoury';
import { turnOf } from '../house';
import { gearAfter, kitsNow, watched, type Books, type Got } from '../houses';
import { numbersOf, type Competition, type RivalHouse } from '../tourney';
import { rivalHorsesDied } from './horses';
import { houseOfRider } from './houses';
import type { Game } from './systems';

/** What the rivals ride with this week, out of what each house owns. */
export const rivalsGeared = (game: Pick<Game, 'house' | 'houses'>, houses: readonly RivalHouse[]): RivalHouse[] => houses.map((h) => {
  const kits = kitsNow(game.houses.books[h.house]!.gear, h.riders, turnOf(game.house));
  return { ...h, riders: h.riders.map((r) => ({ ...r, kit: kits[r.id]! })) };
});

/** Everything the house this rival rides for owns. Nothing, for somebody passing through. */
export const theirThings = (game: Pick<Game, 'houses'>, riderId: string): Armoury => { const house = houseOfRider(game, riderId); return house ? game.houses.books[house]!.gear.armoury : EMPTY; };

/** An event is over, yours or one ridden without you: every house with somebody in it sees to what broke, pays for its lances, and remembers what your riders brought. */
export function afterThem(game: Game, c: Competition): Game {
  if ((numbersOf(c.offer).sport ?? 'joust') !== 'joust') return game;
  const turn = turnOf(game.house), there = new Map<HouseId, string[]>(), died: HorseNews[] = [], yours = c.entrants.filter((e) => c.mine.includes(e.id));
  for (const { id } of c.entrants) { const house = c.mine.includes(id) ? null : houseOfRider(game, id); if (house) there.set(house, [...(there.get(house) ?? []), id]); }
  if (!there.size) return game;
  const books: Partial<Record<HouseId, Books>> = { ...game.houses.books };
  for (const [house, ids] of there) { const b = books[house]!, { gear, crowns, news } = gearAfter(watched(b.gear, yours, turn), c, ids, turn); books[house] = { ...b, purse: Math.max(0, b.purse - crowns), gear }; died.push(...news); }
  return rivalHorsesDied({ ...game, houses: { ...game.houses, books } }, c, died);
}

/** What this rider's house has bought or had made better since that turn, the latest last. Nobody would tell you which of them it is for. */
export const gotSince = (game: Pick<Game, 'houses'>, riderId: string, turn: number): readonly Got[] => { const house = houseOfRider(game, riderId); return house ? game.houses.books[house]!.gear.got.filter((g) => g.turn >= turn) : []; };
