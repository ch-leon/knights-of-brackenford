// src/knights/game/feast.ts — the feast in the house game: who can come, laying the table, and what the
// evening changes. The rules of the table are in src/knights/feast/.
import { atTheTable, feelingBetween } from '../bonds';
import { change, giveXp, bonded, knightIn, note, spend, turnOf, whereabouts, type HouseState } from '../house';
import {
  changesAt, checkFeast, FEAST, knightGuest, LIEGE_GUEST, LODGER_GUESTS, LORD_SHORT, LORDS, newFeast, otherGuest, sittings, SPREAD_TEXT, SPREADS, tell, WORDS, worth,
  type Changes, type Guest, type Report, type Seats, type Sitting, type SpreadId, type Ties,
} from '../feast';
import { please } from '../liege';
import { LODGER_TEXT, type LodgerId } from '../lodgers';
import { feelingOf, NEIGHBOURS, warm, type NeighbourId } from '../neighbours';
import { diceFor } from '../quests/dice';
import { feastCost } from './brings';
import { isOpen } from './opening';
import { hasSaid } from './steward';
import type { System } from './system';
import type { Game } from './systems';

type Done = { ok: true; game: Game } | { ok: false; message: string };

export interface Invited { guest: Guest; /** Why they won't come to this one, or null. */ why: string | null }
/** Everybody you could ask, your own first, and whether they would come for this food. */
export function guestList({ house, neighbours, lodgers }: Game, spread: SpreadId): Invited[] {
  const food = SPREADS[spread];
  return [
    // The hurt are carried down in their blankets, and whoever rode today is back by supper.
    ...house.knights.map((k): Invited => { const w = whereabouts(house, k.id); return { guest: knightGuest(k), why: w.at === 'busy' && w.errand.kind === 'quest' ? WORDS.no.quest : null }; }),
    ...lodgers.here.map(({ id }): Invited => ({ guest: otherGuest(`lodger:${id}`, LODGER_TEXT[id].short, LODGER_GUESTS[id]), why: null })),
    ...neighbours.neighbours.map((n): Invited => ({ guest: otherGuest(`lord:${n.who}`, LORD_SHORT[n.who], LORDS[n.who]), why: !food.feuding && feelingOf(n) === 'feud' ? WORDS.no.feud : null })),
    { guest: otherGuest('liege', LIEGE_GUEST.name, LIEGE_GUEST), why: food.liege ? null : WORDS.no.liege },
  ];
}
const tiesIn = (house: HouseState): Ties => (a, b) => { const x = knightIn(house, a), y = knightIn(house, b); return x && y ? feelingBetween(x, y) : null; };

/** Whoever is in each chair. Somebody who can't come any more has left an empty one. */
export function seatsNow(game: Game): Seats {
  const { spread, seats } = game.feast, coming = spread ? guestList(game, spread).filter((g) => !g.why).map((g) => g.guest) : [];
  return seats.map((id) => coming.find((g) => g.id === id) ?? null);
}
export interface Table { seats: Seats; sat: readonly Sitting[]; changes: Changes }
/** The table as it stands, and how the evening would go. It is also how it will go. */
export function tableNow(game: Game): Table {
  const { spread } = game.feast, seats = seatsNow(game), ties = tiesIn(game.house);
  return { seats, sat: sittings(seats, ties, spread), changes: changesAt(seats, ties, spread, (id) => !knightIn(game.house, id)?.bond) };
}

/** This season's, once it has been held. */
export const feastHeld = ({ house, feast }: Game): Report | null => (feast.last?.season === house.season ? feast.last : null);

/** Choose the food, or go back to choosing with null. Chairs stay as they were, less anybody who won't come for it. */
export function chooseFood(game: Game, spread: SpreadId | null): Game {
  const next = { ...game, feast: { ...game.feast, spread } };
  return spread ? { ...next, feast: { ...next.feast, seats: seatsNow(next).map((g) => g?.id ?? null) } } : next;
}
/** Put a guest in a chair. Whoever was in it takes the chair the guest came from, if there was one. Null empties it. */
export function seat(game: Game, chair: number, id: string | null): Game {
  const { feast } = game, from = id === null ? -1 : feast.seats.indexOf(id), was = feast.seats[chair] ?? null;
  return { ...game, feast: { ...feast, seats: feast.seats.map((s, i) => (i === chair ? id : i === from ? was : s)) } };
}

/** Why there can't be a feast this week at all, or null. */
export function whyNoFeast(game: Game): string | null {
  const { house, competitions: { calendar } } = game;
  if (feastHeld(game)) return WORDS.no.again;
  if (house.owed) return WORDS.no.owing;
  // The guest wing's Quarter-Day, and any other tourney of your own, says so in its id.
  return calendar.some((o) => o.week === house.week && o.id.includes('-hosted')) ? WORDS.no.hosting : null;
}
/** What this food costs you. Show this, not the number in the tuning file. */
export const spreadCost = (game: Game, spread: SpreadId): number => feastCost(game, SPREADS[spread].cost);
/** Why the bell can't be rung yet, or null. */
export function whyNotRing(game: Game): string | null {
  const { spread } = game.feast, seated = seatsNow(game).filter((g) => g).length, why = whyNoFeast(game);
  if (why || !spread) return why ?? WORDS.no.food;
  const short = spreadCost(game, spread) - game.house.crowns;
  return short > 0 ? WORDS.no.poor(short) : seated < FEAST.fewest ? WORDS.no.few(FEAST.fewest - seated) : null;
}

const signed = (n: number): string => (n < 0 ? `−${-n}` : `+${n}`);
/** What somebody's evening comes to, for the page and the story. Nothing for a bad night among your own: they get over it. */
export function comesTo({ guest, points }: Sitting): string | undefined {
  const [kind] = guest.id.split(':');
  if (!points) return undefined;
  if (kind === 'lord') return `${signed(worth(FEAST.lord, points))} good feeling`;
  if (kind === 'liege') return `${signed(worth(FEAST.liege, points))} favour`;
  if (kind === 'lodger') return `${signed(worth(FEAST.lodger, points))} crowns`;
  return points > 0 ? `+${worth(FEAST.knight, points)} experience` : undefined;
}

/** Ring the bell: pay, eat, and take what comes of it, all at once. */
export function ringBell(game: Game): Done {
  const message = whyNotRing(game), { spread } = game.feast;
  if (message || !spread) return { ok: false, message: message ?? WORDS.no.food };
  const paid = spend(game.house, spreadCost(game, spread), WORDS.paid(SPREAD_TEXT[spread].name));
  if (!paid.ok) return paid;
  const { sat, changes } = tableNow(game), { season, week, seed } = game.house, turn = turnOf(game.house);
  const report = tell(sat, changes, spread, season, week, comesTo);
  let { neighbours, liege } = game, house = note(paid.house, { what: 'feast', text: WORDS.done(report.happy, report.seated) });
  for (const { guest, points } of sat) {
    const [kind, who] = guest.id.split(':');
    if (kind === 'knight' && points > 0) house = giveXp(house, guest.knightId!, worth(FEAST.knight, points), WORDS.xp, 'feast');
    if (kind === 'lodger' && points) house = change(house, { crowns: worth(FEAST.lodger, points) }, (points > 0 ? WORDS.left : WORDS.broke)(LODGER_TEXT[who as LodgerId].short));
    if (kind === 'liege') liege = please(liege, worth(FEAST.liege, points)).liege;
    const lord = kind === 'lord' ? neighbours.neighbours.find((n) => n.who === who) : undefined;
    if (lord && points) neighbours = warm(neighbours, lord.house, worth(FEAST.lord, points));
  }
  if (report.renown) house = change(house, { renown: report.renown }, WORDS.talk);
  const ids = ([a, b]: readonly [Guest, Guest]): [string, string] => [a.knightId!, b.knightId!];
  house = bonded(house, atTheTable(house.knights, {
    mended: changes.mended.map(({ a, b }) => ids([a, b])), friends: changes.friends && ids(changes.friends), quarrel: changes.quarrel && ids(changes.quarrel),
  }, turn, diceFor(seed, turn, 'feast')));
  return { ok: true, game: { ...game, house, neighbours, liege, feast: { ...newFeast(), last: report } } };
}

/** In full, for the top of a card: "Lord Fabian Lull". */
export function fullName(guest: Guest): string {
  const [kind, who] = guest.id.split(':');
  return kind === 'lord' ? NEIGHBOURS[who as NeighbourId].name : kind === 'lodger' ? LODGER_TEXT[who as LodgerId].name : guest.name[0]!.toUpperCase() + guest.name.slice(1);
}

export const feast: System<Game, 'feast'> = {
  id: 'feast',
  fresh: newFeast,
  check: checkFeast,
  screens: [{ id: 'feast', label: 'Hold a feast', place: 'inside', at: 'keep', when: (game) => isOpen(game, 'feast'), hello: 'feast',
    notice: (game) => (isOpen(game, 'feast') && !hasSaid(game, 'feast') ? 'A table for eight' : null), load: () => import('../ui/screens/feast') }],
};
