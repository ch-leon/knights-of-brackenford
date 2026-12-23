// src/knights/keep/keep.ts — the keep's rooms: putting one in, pulling one down, and the rule each one changes.
//
// Most rooms do their work in keepSteps(), at the end of the week. Three are asked while the week goes on:
// homeEarly() and disguised by whoever runs the competitions, and hosted() by whoever keeps the calendar.
import { branch } from '../people/roll';
import { makeRecruit } from '../people';
import { STAT_LIMITS } from '../people/tuning';
import { STAT_IDS } from '../../art/knights/roster';
import { change, giveXp, HOUSE, hire, note, spend, turnOf, wageBill, type HouseState, type Moment, type WeekStep } from '../house';
import { COMPETITION_NUMBERS, COMPETITIONS, type CompetitionId, type Offer } from '../tourney';
import { KEEP_WORDS as WORDS, ROOM_IDS, ROOMS, type RoomId } from './content';
import { KEEP, ROOM_COSTS } from './tuning';
import type { HasKeep, Keep, Rode } from './types';

export const newKeep = (): Keep => ({ rooms: [], built: 0, cheese: 0, cups: [] });
export const hasRoom = (keep: Keep, id: RoomId): boolean => keep.rooms.includes(id);

// ── Building ───────────────────────────────────────────────────────────────

/** What a room costs today. */
export const roomCost = (keep: Keep, id: RoomId): number => Math.round(ROOM_COSTS[id] * (1 + KEEP.dearer * keep.built));

/** Why this room can't go in, in a few words, or null if it can. */
export function whyNotRoom({ house, keep }: HasKeep, id: RoomId): string | null {
  if (hasRoom(keep, id)) return WORDS.no.twice;
  if (keep.rooms.length >= KEEP.spaces) return WORDS.no.full;
  const short = roomCost(keep, id) - house.crowns;
  return short > 0 ? WORDS.no.poor(short) : null;
}

type Done<G> = { ok: true; game: G } | { ok: false; message: string };

export function addRoom<G extends HasKeep>(game: G, id: RoomId): Done<G> {
  const { house, keep } = game, message = whyNotRoom(game, id);
  if (message) return { ok: false, message };
  const paid = spend(house, roomCost(keep, id), WORDS.bought(ROOMS[id].name));
  return paid.ok ? { ok: true, game: { ...game, house: paid.house, keep: { ...keep, rooms: [...keep.rooms, id], built: keep.built + 1 } } } : paid;
}

/** Nothing comes back for it. The cups are kept in a box, in case the shelf returns. */
export function pullDown<G extends HasKeep>(game: G, id: RoomId): Done<G> {
  const { keep } = game;
  return hasRoom(keep, id) ? { ok: true, game: { ...game, keep: { ...keep, rooms: keep.rooms.filter((r) => r !== id) } } } : { ok: false, message: WORDS.no.gone };
}

// ── While the week goes on ─────────────────────────────────────────────────

/** Map room: these knights are back from a competition, so they have the rest of the week. The hurt stay in bed. */
export function homeEarly(keep: Keep, house: HouseState, ids: readonly string[]): HouseState {
  if (!hasRoom(keep, 'maps')) return house;
  return { ...house, busy: Object.fromEntries(Object.entries(house.busy).filter(([id, b]) => !(ids.includes(id) && b.kind === 'competition'))) };
}

const hostedId = (season: number): string => `s${season}-w${KEEP.hostWeek}-hosted`;
/** Guest wing: this season's calendar with your own Quarter-Day on it, or without. One that has started stays. */
export function hosted(keep: Keep, house: Pick<HouseState, 'seed' | 'season' | 'week'>, calendar: readonly Offer[]): readonly Offer[] {
  const { seed, season, week } = house, id = hostedId(season), there = calendar.some((o) => o.id === id), wanted = hasRoom(keep, 'guests');
  if (there === wanted || week > KEEP.hostWeek) return calendar;
  if (there) return calendar.filter((o) => o.id !== id);
  return [...calendar, { id, competition: 'quarterday', season, week: KEEP.hostWeek, seed: branch(seed, `hosted ${season}`).int(0, 0x7fffffff) }];
}

// ── As the week ends ───────────────────────────────────────────────────────

/** The renown for coming first, and for coming where you did. */
const renownAt = (id: CompetitionId, place: number): number => COMPETITION_NUMBERS[id].prizes.find((p) => place <= p.place)?.renown ?? 0;

/** Once a season: the first week you can't pay, or else the last week, when the crowns the house has just handed over come back. */
function payInCheese<G extends HasKeep>(game: G, { lastOfSeason }: Moment): G {
  const { house, keep } = game;
  if (!hasRoom(keep, 'cheese') || keep.cheese === house.season) return game;
  if (!house.owed) {
    if (!lastOfSeason) return game;
    return { ...game, keep: { ...keep, cheese: house.season }, house: change(house, { crowns: wageBill(house) }, WORDS.cheeseWeek, 'wages') };
  }
  return { ...game, keep: { ...keep, cheese: house.season }, house: note({ ...house, owed: 0 }, { what: 'wages', text: WORDS.cheese(house.owed) }) };
}

function supper(keep: Keep, house: HouseState, rode: readonly Rode[]): HouseState {
  if (!hasRoom(keep, 'hall') || !rode.some((r) => r.place === 1)) return house;
  return house.knights.reduce((h, k) => giveXp(h, k.id, KEEP.supperXp, WORDS.supper, 'supper'), house);
}

function press(keep: Keep, house: HouseState, rode: readonly Rode[]): HouseState {
  if (!hasRoom(keep, 'press')) return house;
  return rode.reduce((h, { competition: id, place }) => {
    const more = renownAt(id, 1) - renownAt(id, place);
    return more > 0 ? change(h, { renown: more }, WORDS.press(COMPETITIONS[id].title)) : h;
  }, house);
}

function shelve<G extends HasKeep>(game: G, rode: readonly Rode[]): G {
  let { house, keep } = game;
  if (!hasRoom(keep, 'trophies')) return game;
  for (const { competition: id, place } of rode) {
    if (place !== 1 || keep.cups.includes(id)) continue;
    keep = { ...keep, cups: [...keep.cups, id] };
    house = change(house, { renown: renownAt(id, 1) * (KEEP.cupRenown - 1) }, WORDS.cup(COMPETITIONS[id].title));
  }
  return { ...game, house, keep };
}

/** The weeks somebody hurt this week will really miss, once the baths have had them at the week's end. */
export const afterBaths = (keep: Keep, weeks: number): number => (hasRoom(keep, 'baths') ? Math.min(weeks, KEEP.bathWeeks) : weeks);

function soak(keep: Keep, house: HouseState): HouseState {
  // Hurt this week and missing one whole week after it is what `hurt()` calls one week.
  const latest = turnOf(house) + 1 + KEEP.bathWeeks, late = house.knights.filter((k) => (house.hurt[k.id] ?? 0) > latest);
  if (!hasRoom(keep, 'baths') || !late.length) return house;
  return note({ ...house, hurt: { ...house.hurt, ...Object.fromEntries(late.map((k) => [k.id, latest])) } }, ...late.map((k) => ({ what: 'news' as const, knightId: k.id, weeks: KEEP.bathWeeks, text: WORDS.baths(k.name) })));
}

function read(keep: Keep, house: HouseState): HouseState {
  if (!hasRoom(keep, 'library')) return house;
  const most = STAT_LIMITS[1], stuck = (k: HouseState['knights'][number]): typeof STAT_IDS[number][] => STAT_IDS.filter((s) => k.stats[s] >= k.ceilings[s] && k.ceilings[s] < most);
  const readers = house.knights.filter((k) => stuck(k).length);
  const knights = house.knights.map((k) => ({ ...k, ceilings: { ...k.ceilings, ...Object.fromEntries(stuck(k).map((s) => [s, Math.min(most, k.ceilings[s] + KEEP.chapter)])) } }));
  return note({ ...house, knights }, ...readers.map((k) => ({ what: 'news' as const, knightId: k.id, text: WORDS.chapter(k.name) })));
}

function takeIn(keep: Keep, house: HouseState): HouseState {
  if (!hasRoom(keep, 'pages')) return house;
  if (house.knights.length >= HOUSE.most) return note(house, { what: 'news', text: WORDS.noBed });
  const dice = branch(house.seed, `page ${house.season}`);
  let page = makeRecruit(dice.int(0, 0x7fffffff), { tier: 'prospect' });
  while (house.knights.some((k) => k.id === page.id || k.name === page.name)) page = makeRecruit(dice.int(0, 0x7fffffff), { tier: 'prospect' });
  const joined = hire(house, { ...page, fee: 0 });
  // Nobody moves in with a house that owes wages.
  return joined.ok ? note(joined.house, { what: 'news', knightId: page.id, text: WORDS.page(page.title) }) : note(house, { what: 'news', text: joined.message });
}

/** The keep's share of the week. `rode` is every competition the house finished this week. */
export function keepSteps<G extends HasKeep>(rode: (game: G) => readonly Rode[]): WeekStep<G>[] {
  return [
    // After the house has paid what it can.
    { id: 'keep-cheese', when: 'wages', run: payInCheese },
    // Last of all, once every competition is over and everybody is home.
    { id: 'keep-rooms', when: 'season', run: (game: G, at: Moment): G => {
      const week = rode(game), { keep } = game;
      const next = shelve({ ...game, house: soak(keep, press(keep, supper(keep, game.house, week), week)) }, week);
      return at.lastOfSeason ? { ...next, house: takeIn(keep, read(keep, next.house)) } : next;
    } },
  ];
}

// ── Saving ─────────────────────────────────────────────────────────────────

/** What is wrong with a saved keep, or null. */
export function checkKeep(v: unknown): string | null {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return 'not an object';
  const { rooms, built, cheese, cups } = v as Record<string, unknown>, isCount = (n: unknown): boolean => Number.isInteger(n) && (n as number) >= 0;
  if (!Array.isArray(rooms) || rooms.length > KEEP.spaces || new Set(rooms).size < rooms.length || !rooms.every((r) => ROOM_IDS.includes(r as RoomId))) return 'a room makes no sense';
  if (!isCount(built) || (built as number) < rooms.length || !isCount(cheese)) return 'has lost count';
  return Array.isArray(cups) && cups.every((c) => String(c) in COMPETITION_NUMBERS) ? null : 'a cup nobody has heard of';
}
