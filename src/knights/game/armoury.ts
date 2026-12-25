// src/knights/game/armoury.ts — the armoury in the house game: who rides out in what, and what comes back broken.
// The rules are in src/knights/armoury/, and what gear does in a joust is in src/match/joust/kit.ts.
import type { Figure } from '../../art/knights';
import type { Kit } from '../../match/joust';
import { afterEvent, ARMOURY_TUNING, checkArmoury, dealerAt, dressed, dressFor, dueNow, kitOf, lentCoat, moveIn, onlyFor, spareOf, takeOut, thingIn, workDone, type Armoury, type Bill, type Seen, type Wearing } from '../armoury';
import { change, turnOf } from '../house';
import { isPassing, numbersOf, textOf, type Competition, type CompetitionResult, type Entrant, type Offer } from '../tourney';
import { horseWeek } from './horses';
import { minded } from './minds';
import { theirThings } from './rivalGear';
import { armouryStep } from './smith';
import type { System } from './system';
import type { Game } from './systems';

/** What each rider was told to put on. Leave a rider out and they wear what they last did. */
export type Asked = Readonly<Record<string, Wearing>>;

/** Whether you have been put in charge of what everybody wears yet. */
export const armouryOpen = (game: Pick<Game, 'house'>): boolean => turnOf(game.house) >= ARMOURY_TUNING.opens;
/** So far, only the joust reads any of it. */
export const wantsGear = (offer: Offer): boolean => (numbersOf(offer).sport ?? 'joust') === 'joust';

/** Whether anybody could ride twice here, which is when there is a tent to swap a spare in. */
export const packsSpares = (offer: Offer): boolean => ['knockout', 'table', 'bridge'].includes(numbersOf(offer).shape);

/** What these knights would ride out in today, by knight: each thing on one of them, and nothing that's broken, away or already been out. `spares` is for an event where they can pack one. */
export const setsFor = (game: Pick<Game, 'armoury' | 'house'>, ids: readonly string[], asked: Asked = {}, spares = false): Record<string, Wearing> =>
  dressFor(game.armoury, ids, turnOf(game.house), game.house.knights.map((k) => k.id), asked, spares);

/** Your riders with their gear on, for the entry desk's odds and for the day itself. */
export function geared(game: Game, offer: Offer, riders: readonly Entrant[], asked?: Asked): Entrant[] {
  if (!wantsGear(offer)) return [...riders];
  const sets = setsFor(game, riders.map((r) => r.id), asked, packsSpares(offer));
  return riders.map((r) => { const spare = spareOf(game.armoury, sets[r.id], r.id); return { ...r, kit: kitOf(game.armoury, sets[r.id], r.id), ...(spare ? { spare } : {}) }; });
}
/** They have entered, so what they are wearing has gone with them. */
export function sentOut(game: Game, offer: Offer, ids: readonly string[], asked: Asked = {}): Game {
  if (!wantsGear(offer)) return game;
  const sets = setsFor(game, ids, asked, packsSpares(offer));
  return minded({ ...game, armoury: takeOut(game.armoury, sets, turnOf(game.house), asked) }, game, sets, offer);
}

/** Somebody at an event as they look in what they brought. */
export function inTheirGear<F extends Figure>(game: Game, who: F, id: string, kit: Kit | undefined, mine: boolean): F {
  if (!kit) return who;
  if (mine) return dressed(who, kit, { coat: thingIn(game.armoury, kit.horse?.id)?.horse?.coat ?? lentCoat(game.house.seed, id) });
  // The horse they were seen on may have been sold since, or they may have.
  const theirs = thingIn(theirThings(game, id), kit.horse?.id), coat = theirs?.kind === kit.horse?.kind ? theirs?.horse?.coat : undefined;
  return dressed(who, kit, coat ? { coat } : {});
}

/** What everybody else had on, remembered for next time. Somebody passing through is never the same person twice. */
function nowSeen(game: Game, c: Competition): Readonly<Record<string, Seen>> {
  const at = textOf(c.offer).title, turn = turnOf(game.house), here = new Set(game.houses.houses.flatMap((h) => h.riders.map((r) => r.id)));
  const new_ = c.entrants.filter((e) => e.kit && !c.mine.includes(e.id) && !isPassing(e)).map((e) => [e.id, { turn, at, kit: e.kit! }] as const);
  // Riders who have retired are forgotten here.
  return Object.fromEntries([...Object.entries(game.armoury.seen ?? {}), ...new_].filter(([id]) => here.has(id)));
}

/** The event is over: break what broke, and pay for the lances as far as the purse goes. */
export function settleGear(game: Game, c: Competition, { finishes }: Pick<CompetitionResult, 'finishes'>): { game: Game; bill: Bill } {
  const { title } = textOf(c.offer), won = finishes.filter((f) => f.place === 1).map((f) => f.knightId);
  const { armoury, bill } = afterEvent(game.armoury, c, { turn: turnOf(game.house), at: title, won }), due = dueNow(bill);
  return { bill, game: { ...game, armoury: wantsGear(c.offer) ? { ...armoury, seen: nowSeen(game, c) } : armoury, house: due ? change(game.house, { crowns: -due }, `Lances: ${title}`) : game.house } };
}

export const armoury: System<Game, 'armoury'> = {
  id: 'armoury',
  // The same for a new house and an old save: the knights bring in the horses they already have, once. Nobody brings anything after that.
  fresh: (house): Armoury => moveIn(house.knights, turnOf(house)),
  check: checkArmoury,
  steps: [horseWeek, armouryStep],
  morning: (game) => ({ ...game, armoury: workDone(onlyFor(game.armoury, game.house.knights.map((k) => k.id)), turnOf(game.house)) }),
  screens: [{
    id: 'armoury', label: 'Armoury', place: 'home', at: ['armoury', 'stables', 'smithy', 'fletcher'], when: armouryOpen, hello: 'armoury',
    // Only until you have been to look at them.
    notice: (game) => (armouryOpen(game) && dealerAt(turnOf(game.house)) !== null && game.armoury.dealt?.visit !== dealerAt(turnOf(game.house)) ? 'Horses for sale' : null),
    load: () => import('../ui/screens/armoury'),
  }],
};
