// src/knights/game/houses.ts — the seven rival houses in the house game. Everything that wants a rival asks
// here, never the seed: `rivalsOf(game)` for everybody, `houseOfRider(game, id)` for where one of them rides.
// What they do with their week is src/knights/houses/week.ts, and this hands them the week and tidies up after it.
import type { HouseId } from '../../art/knights';
import { checkHouses, comingsAndGoings, foundHouses, houseOf, newPlans, payPrizes, takeIn, weekOfHouses, whoWants, type HouseOf, type HousesState } from '../houses';
import { overallOf, turnOf, type HouseKnight } from '../house';
import { askingWage } from '../house/knight';
import { AGEING, hiringFee, overallAs, reachOf } from '../people';
import { moveRival, recordOf, retireRival, sentHome } from '../rivals';
import { isOver, isPassing, numbersOf, placings, type Competition, type Rival, type RivalHouse } from '../tourney';
import type { System } from './system';
import type { Game } from './systems';

type Known = Pick<Game, 'houses'>;

/** The village asks for every frame, so who is where is only worked out once. */
const known = new WeakMap<HousesState, HouseOf>();

/** The seven rival houses this season, always in the same order. */
export const rivalsOf = ({ houses }: Known): readonly RivalHouse[] => houses.houses;
/** Looks up which house a rider is in today. The rules in src/knights/rivals/ take one of these. */
export function lookUp({ houses }: Known): HouseOf {
  let of = known.get(houses);
  if (!of) known.set(houses, of = houseOf(houses.houses));
  return of;
}
/** The house a rider rides for today, or null for your own knights and anybody passing through. */
export const houseOfRider = (game: Known, id: string): HouseId | null => lookUp(game)(id);

/** Riders who can't be moved: whoever is in their last season, and whoever is under the Masked Stranger's mask. */
const staying = ({ ageing, stranger }: Game): Set<string> => new Set([...Object.keys(ageing.notices), ...(stranger.who ? [stranger.who] : [])]);

/** Somebody no house has any more: feuds end, a hat they had won goes home, and nothing else waits for them. */
export function farewell(game: Game, gone: readonly Rival[]): { game: Game; back: ReturnType<typeof sentHome>['home'] } {
  let { rivals, hats } = game;
  const rivalWays = { ...game.competitions.rivalWays }, back: ReturnType<typeof sentHome>['home'][number][] = [];
  for (const r of gone) {
    const home = sentHome(hats, r.id);
    hats = home.rack; back.push(...home.home); rivals = retireRival(rivals, r.id, r.house); delete rivalWays[r.id];
  }
  return { game: gone.length ? { ...game, rivals, hats, competitions: { ...game.competitions, rivalWays } } : game, back };
}

/** Whoever has changed house since `was` leaves what you learnt of the old one behind. */
function settledIn(was: Game, now: Game): Game {
  const then = lookUp(was), today = lookUp(now);
  const rivals = Object.keys(now.rivals.rivals).reduce((ledger, id) => { const from = then(id), to = today(id); return from && to && from !== to ? moveRival(ledger, id, from) : ledger; }, now.rivals);
  return rivals === now.rivals ? now : { ...now, rivals };
}

// ── Your knights in their colours ──────────────────────────────────────────

/** One of yours as a rival rider: the same id, name, face, horse, traits and move, and what they did for you kept with them. */
function asRival(k: HouseKnight, turn: number): Omit<Rival, 'house' | 'style'> {
  const { id, name, title, order, look, mount, stats, ceilings, traits, byname = '', background = '', move, record, joined, ways, deeds, finds, namesAnswered } = k;
  const age = k.age ?? AGEING.unknown, overall = overallOf(k), potential = overallAs(reachOf({ stats, ceilings, age }), order);
  return {
    id, seed: 0, tier: overall >= 63 ? 'star' : overall >= 43 ? 'solid' : 'prospect', order, name, surname: title.split(' ').pop()!, title, byname, age, stats, ceilings, overall, potential, traits, background, tale: -1,
    fee: hiringFee({ overall, potential, age, traits }), wage: askingWage(k), look, mount, ...(move ? { move } : {}),
    yours: { record, joined, since: turn, ...(ways ? { ways } : {}), ...(deeds ? { deeds } : {}), ...(finds ? { finds } : {}), ...(namesAnswered ? { namesAnswered } : {}) },
  };
}

/**
 * Somebody who has just left your house rides for a rival from now on. Take them out of `game.house` first, and hand them over as they
 * were. Without `to`, the house that wants them most has them. `crowns` is what that house paid you, if it did. Null if nobody has a
 * bed for them, which takes seven full houses. Their id, and so every fact and record about them, stays theirs.
 */
export function joinRivals(game: Game, knight: HouseKnight, to?: HouseId, crowns = 0): { game: Game; house: HouseId } | null {
  const { house: { season, colours } } = game, turn = turnOf(game.house), who = asRival(knight, turn), first = rivalsOf(game)[0]!;
  const house = to ?? whoWants(game.houses, { ...who, house: first.house, style: first.style });
  if (!house || house === colours || houseOfRider(game, knight.id)) return null;
  const { state, gone } = takeIn(game.houses, { ...who, house, style: rivalsOf(game).find((h) => h.house === house)!.style }, house, turn, season, staying(game), crowns);
  const { ways } = knight, moved = { ...game, houses: state, competitions: { ...game.competitions, ...(ways ? { rivalWays: { ...game.competitions.rivalWays, [knight.id]: ways } } : {}) } };
  return { game: farewell(settledIn(game, moved), gone).game, house };
}

// ── Their week ─────────────────────────────────────────────────────────────

/** What each rival house's riders won in these, in crowns. The circuit calls this with everything ridden this week, yours and theirs. */
export function prizesWon(game: Game, competitions: readonly Competition[]): Game {
  const won: Partial<Record<HouseId, number>> = {}, houseOfThem = lookUp(game);
  for (const c of competitions) {
    if (!isOver(c)) continue;
    const { prizes, asHouse } = numbersOf(c.offer), paid = new Set<HouseId>();
    for (const { id, place } of placings(c)) {
      const house = houseOfThem(id), crowns = prizes.find((p) => place <= p.place)?.crowns ?? 0;
      // A house is paid once when it rides as a house. A stranger's prize goes wherever strangers go.
      if (!house || isPassing({ id }) || (asHouse && paid.has(house))) continue;
      paid.add(house); won[house] = (won[house] ?? 0) + crowns;
    }
  }
  return Object.keys(won).length ? { ...game, houses: payPrizes(game.houses, won) } : game;
}

const theirWeek = (game: Game, at: { turn: number; season: number; week: number; lastOfSeason: boolean }): Game => {
  const { house, hiring } = game, leaving = hiring.candidates.filter((c) => c.weeksLeft <= 1).map((c) => c.recruit);
  const { state, taken, gone } = weekOfHouses(game.houses, { ...at, seed: house.seed, leaving, retiring: new Set(Object.keys(game.ageing.notices)), stays: game.stranger.who, known: [...house.knights, ...house.waiting].map((k) => k.name) });
  const after = farewell(settledIn(game, { ...game, houses: state }), gone).game;
  return taken.length ? { ...after, hiring: { ...hiring, candidates: hiring.candidates.filter((c) => !taken.includes(c.recruit.id)) } } : after;
};

/** The Crier's column about the week just gone. */
export const elsewhere = (game: Game): string[] => comingsAndGoings(game.houses.moves, rivalsOf(game), turnOf(game.house) - 1, game.house.seed, (id) => recordOf(game.rivals, id).met > 0);

/** They have their birthdays, and hang up their lances, in ageing.ts, which comes after their last week of the season. */
export const houses: System<Game, 'houses'> = {
  id: 'houses',
  fresh: (house) => foundHouses(house.seed, house.season, house.colours),
  check: checkHouses,
  steps: [{ id: 'houses', when: 'season', run: theirWeek }],
  // Before the Crier's morning, so that a new season's plans are in its first paper: they count as last week's news.
  morning: (game) => (game.house.week === 1 && game.house.season > 1 ? { ...game, houses: newPlans(game.houses, turnOf(game.house) - 1) } : game),
};
