// Houses that run themselves for whole seasons, against the real competitions and the real hiring board, to
// see whether the money works. Each has a village: a keep, a barracks, a field and a pell yard to begin with, and whoever
// isn't riding uses it. Crowns come from there and from riding, and go on wages, entry fees, hiring and building. Used by house.test.ts; for the tables, run:
//   HOUSE_SURVEY=200 npx vite-node tests/knights/houseBots.ts
import { inTown, VILLAGE_H, VILLAGE_ROADS, VILLAGE_W } from '../../src/art/knights/village/layout';
import { newContract, signingFee } from '../../src/knights/contracts';
import { applyResult, askingWage, atHome, buildAt, change, endWeek, hire, letGo, newHouse, openTown, overallOf, questsStep, resign, send, sendOnQuest, spend, turnOf, villageOf, villageStep, wageBill, type HasTown, type HouseKnight, type HouseState, type Outcome, type Town } from '../../src/knights/house';
import { addRoom, homeEarly, hosted, keepSteps, newKeep, whyNotRoom, hasRoom, roomCost, type HasKeep, type Keep, type Rode, type RoomId } from '../../src/knights/keep';
import { addWays, nextWeek, openBoard, type Ways } from '../../src/knights/people';
import { bestFirst, chanceFor, questDef, startQuests, type QuestState } from '../../src/knights/quests';
import { COMPETITION_NUMBERS, COMPETITIONS, enter, rating, refusal, rideOut, rivalHouses, seasonCalendar, settle, withMoves, type Offer, type RivalHouse } from '../../src/knights/tourney';
import { suggestSpot, TRADES } from '../../src/knights/village';
import type { BuildingId } from '../../src/art/knights/village/catalogue';

export interface Style {
  /** Enter a knight whose rating is no further than this below the company. */
  dare: number;
  /** Hire only if this many weeks of the new wage bill would be left. Infinity never hires. */
  cushion: number;
  /** Watches what the last 12 weeks earned: keeps the wage bill inside this share of it, and lets somebody go after three weeks in debt. */
  within?: number;
  /** Puts up the next building if this many weeks of wages would be left. Without it, never builds. */
  builds?: number;
  /** Sends whoever is left at home on quests they will probably manage, keeping two back. */
  quests?: boolean;
  /** Puts these rooms in the keep, in this order, once the town is finished and `builds` weeks of wages would be left. */
  rooms?: readonly RoomId[];
}
export const STYLES = {
  /** Enters what suits, and grows only as far as its earnings will carry. */
  sensible: { dare: 8, cushion: 4, within: 0.9, builds: 4 },
  /** The same, and answers quests with whoever isn't riding. */
  questing: { dare: 8, cushion: 4, within: 0.9, builds: 4, quests: true },
  /** The same, but the four it starts with are enough. */
  small: { dare: 8, cushion: Infinity, builds: 4 },
  /** Sensible, and turns its keep into somewhere. Two sets of four rooms, to see whether both are worth it. */
  roomy: { dare: 8, cushion: 4, within: 0.9, builds: 4, rooms: ['maps', 'guests', 'hall', 'library'] },
  homely: { dare: 8, cushion: 4, within: 0.9, builds: 4, rooms: ['costumes', 'baths', 'trophies', 'press'] },
  smallRoomy: { dare: 8, cushion: Infinity, builds: 4, rooms: ['maps', 'guests', 'hall', 'library'] },
  /** Hires whenever there is a little put by, whatever the wages come to. */
  hopeful: { dare: 8, cushion: 5, builds: 5 },
  /** Hires anyone it has the crowns for that day. */
  spendthrift: { dare: 8, cushion: 0, builds: 0 },
  /** Never rides at all. */
  idle: { dare: -Infinity, cushion: Infinity },
} as const satisfies Record<string, Style>;

interface Game extends HasTown { quests: QuestState }
const LAND = { w: VILLAGE_W, h: VILLAGE_H, rows: VILLAGE_ROADS };
/** The first town from the storyboard, then one of everything, yards beside their partners. */
const FIRST: readonly { id: BuildingId; gx: number; gy: number }[] = ([{ id: 'keep', gx: 7, gy: 0 }, { id: 'barracks', gx: 12, gy: 2 }, { id: 'field', gx: 1, gy: 5 }, { id: 'pellYard', gx: 11, gy: 5 }] as const).map(inTown);
const NEXT: readonly BuildingId[] = ['sparringRing', 'market', 'mill', 'armoury', 'smithy', 'tiltyard', 'stables', 'archeryButts', 'fletcher', 'tavern', 'messHall', 'chapel', 'statue', 'banner', 'garden'];

function build<G extends HasTown>(game: G, { builds }: Style): G {
  const up = game.village.buildings, id = NEXT[up.length - FIRST.length];
  if (builds === undefined || !id || game.house.crowns - TRADES[id].cost < builds * wageBill(game.house)) return game;
  const spot = suggestSpot(villageOf(game), id, { x: up[up.length - 1]!.gx, y: up[up.length - 1]!.gy }), done = spot && buildAt(game, id, spot.x, spot.y);
  return done?.ok ? done.game : game;
}

type Kept = Game & HasTown & HasKeep;
function furnish(game: Kept, { builds = 0, rooms = [] }: Style): Kept {
  const id = rooms.find((r) => !hasRoom(game.keep, r));
  if (!id || NEXT[game.village.buildings.length - FIRST.length] || whyNotRoom(game, id) || game.house.crowns - roomCost(game.keep, id) < builds * wageBill(game.house)) return game;
  const done = addRoom(game, id);
  return done.ok ? done.game : game;
}

const must = (o: Outcome): HouseState => { if (!o.ok) throw new Error(o.message); return o.house; };

/** This week's competitions: the best paid first, each with the best knights still free who are up to it. How it went is added to `rode`, and how the rivals won to `ways`, which earns them their moves. */
export function compete(h: HouseState, year: readonly Offer[], rivals: readonly RivalHouse[], { dare }: Style, keep: Keep = newKeep(), rode: Rode[] = [], ways: Record<string, Ways> = {}): HouseState {
  const today = year.filter((o) => o.week === h.week)
    .sort((a, b) => COMPETITION_NUMBERS[b.competition].prizes[0]!.crowns - COMPETITION_NUMBERS[a.competition].prizes[0]!.crowns);
  for (const offer of today) {
    const { level, enter: [fewest, most] } = COMPETITION_NUMBERS[offer.competition], who = { house: h.colours, crowns: h.crowns, renown: h.renown, disguised: hasRoom(keep, 'costumes') };
    const able = atHome(h).filter((k) => rating(k) >= level - dare).sort((a, b) => rating(b) - rating(a));
    let team: HouseKnight[] = [];
    if (fewest > 1) team = able.slice(0, fewest);
    else for (const k of able) if (team.length < most && !refusal(offer, who, [...team, k])) team.push(k);
    const entry = team.length ? enter(offer, who, team.map((k) => ({ ...k, house: h.colours })), withMoves(rivals, ways)) : null;
    if (!entry?.ok) continue;
    const title = COMPETITIONS[offer.competition].title;
    h = must(send(must(spend(h, entry.fee, title)), team.map((k) => k.id), { kind: 'competition', id: offer.id, title }));
    const result = settle(rideOut(entry.competition));
    for (const [id, won] of Object.entries(result.ways)) if (!team.some((k) => k.id === id)) ways[id] = addWays(ways[id] ?? {}, won);
    h = homeEarly(keep, applyResult(h, result, title), team.map((k) => k.id));
    rode.push({ competition: offer.competition, place: Math.min(...result.finishes.map((f) => f.place)) });
  }
  return h;
}

function answerQuests(game: Game): Game {
  for (const { id, questId } of game.quests.offers) {
    const free = bestFirst(questId, atHome(game.house)), [fewest] = questDef(questId).party, party = free.slice(0, fewest);
    if (free.length < fewest + 2 || chanceFor(questId, party) < 0.6) continue;
    const gone = sendOnQuest(game, id, party.map((k) => k.id));
    if (gone.ok) game = gone.game;
  }
  return game;
}

export interface Career {
  house: HouseState;
  village: Town;
  keep: Keep;
  /** At the end of each season: knights, this week's wages, crowns, average overall. */
  seasons: { knights: number; bill: number; crowns: number; overall: number; earned: number; renown: number; rooms: number }[];
  weeks: number;
  /** Weeks that ended with wages owed, and the longest run of them. */
  owing: number; longest: number;
}

/** Everybody whose contract has just run out signs for two more seasons, at what they are worth. Talking about it is the whole game's business (gameBots.ts). */
const signAll = (h: HouseState): HouseState => h.knights.filter((k) => k.contract.until < turnOf(h)).reduce((now, k) => {
  const wage = askingWage(k);
  return resign(change(now, { crowns: -Math.min(now.crowns, signingFee(wage, 2)) }, 'Signed again'), k.id, newContract(turnOf(h), 2), wage, 'Signed again');
}, h);

export function playHouse(seed: number, seasons: number, style: Style, start: HouseState = newHouse({ seed, name: 'Bot', colours: 'lastlight-teal' })): Career {
  let house = start, village = openTown(start, { land: LAND, buildings: FIRST }), board = openBoard(seed), quests = startQuests(seed), keep = newKeep(), run = 0, rivals: readonly RivalHouse[] = [], year: readonly Offer[] = [];
  const ways: Record<string, Ways> = {}, earned: number[] = [], all = (h: HouseState): number => h.tally.earned + h.seasons.reduce((n, s) => n + s.earned, 0);
  const out: Career = { house, village, keep, seasons: [], weeks: seasons * 12, owing: 0, longest: 0 };
  for (let i = 0; i < out.weeks; i++) {
    if (!i || house.week === 1) { rivals = rivalHouses(seed, house.season, house.colours); year = seasonCalendar(seed, house.season); }
    year = hosted(keep, house, year);
    const before = all(house);
    const rode: Rode[] = [];
    house = compete(house, year, rivals, style, keep, rode, ways);
    const lately = earned.slice(-12), afford = style.within ? (style.within * lately.reduce((n, e) => n + e, 0)) / Math.max(1, lately.length) : Infinity;
    const wanted = board.candidates.filter(({ recruit: r }) => house.crowns - r.fee >= style.cushion * (wageBill(house) + r.wage) && wageBill(house) + r.wage <= afford).sort((a, b) => b.recruit.potential - a.recruit.potential)[0];
    const joined = wanted && hire(house, wanted.recruit);
    if (joined?.ok) { house = joined.house; board = { ...board, candidates: board.candidates.filter((c) => c !== wanted) }; }
    if (style.within && run >= 3 && house.knights.length > 4) {
      const spare = atHome(house).sort((a, b) => rating(b) - rating(a)).slice(3).sort((a, b) => b.wage - a.wage)[0];
      if (spare) house = must(letGo(house, spare.id));
    }
    if (style.quests) ({ house, village, quests } = answerQuests({ house, village, quests }));
    const steps = [villageStep<Kept>(), ...keepSteps<Kept>(() => rode), ...(style.quests ? [questsStep<Kept>()] : [])];
    ({ house, village, quests, keep } = endWeek(furnish({ ...build({ house, village }, style), quests, keep }, style), steps)); earned.push(all(house) - before); board = nextWeek(board);
    run = house.owed ? run + 1 : 0; out.owing += house.owed ? 1 : 0; out.longest = Math.max(out.longest, run);
    if (house.week === 1) house = signAll(house);
    if (house.week === 1) out.seasons.push({
      knights: house.knights.length, bill: wageBill(house), crowns: house.crowns, renown: house.renown, rooms: keep.rooms.length, earned: house.seasons[house.seasons.length - 1]!.earned,
      overall: house.knights.reduce((n, k) => n + overallOf(k), 0) / house.knights.length,
    });
  }
  if (turnOf(house) !== turnOf(start) + out.weeks) throw new Error('A week went missing');
  return { ...out, house, village, keep };
}

export const middle = (all: readonly number[], at = 0.5): number => [...all].sort((a, b) => a - b)[Math.min(all.length - 1, Math.floor(all.length * at))]!;

const asked = Number(process.env['HOUSE_SURVEY'] ?? 0);
if (asked) {
  const years = Number(process.env['HOUSE_SEASONS'] ?? 6);
  for (const [name, style] of Object.entries(STYLES).filter(([n]) => (process.env['HOUSE_STYLES'] ?? n).includes(n))) {
    const all = Array.from({ length: asked }, (_, i) => playHouse(i * 7919 + 1, years, style));
    const three = (of: (c: Career) => number): string => [0.1, 0.5, 0.9].map((p) => Math.round(middle(all.map(of), p))).join('/').padStart(17);
    console.log(`\n${name}: weeks owing ${Math.round((100 * all.reduce((n, c) => n + c.owing, 0)) / all.reduce((n, c) => n + c.weeks, 0))}%, ever owed ${Math.round((100 * all.filter((c) => c.owing).length) / asked)}%, longest run ${Math.max(...all.map((c) => c.longest))}`);
    console.log(`season${['knights', 'overall', 'week of wages', 'earned', 'crowns', 'weeks in hand', 'renown', 'rooms'].map((s) => s.padStart(17)).join('')}   (10%/middle/90%)`);
    for (let y = 0; y < years; y++) console.log(String(y + 1).padStart(6) + [
      (c: Career) => c.seasons[y]!.knights, (c: Career) => c.seasons[y]!.overall, (c: Career) => c.seasons[y]!.bill,
      (c: Career) => c.seasons[y]!.earned, (c: Career) => c.seasons[y]!.crowns, (c: Career) => c.seasons[y]!.crowns / c.seasons[y]!.bill,
      (c: Career) => c.seasons[y]!.renown, (c: Career) => c.seasons[y]!.rooms,
    ].map(three).join(''));
  }
}
