// src/knights/game/competitions.ts — the season's competitions as the house lives them: what is on this
// week, entering, riding one, and being paid once. The rules of each are in src/knights/tourney/.
import { inTemper, type Figure, type HouseId } from '../../art/knights';
import type { Call, JoustMatch, Kit } from '../../match/joust';
import { applyResult, atHome, knightIn, send, spend, whereabouts, type HouseKnight, type HouseState } from '../house';
import { hasRoom, homeEarly } from '../keep';
import { enterUnder, feeUnder, fewestUnder, outlookUnder, prizesUnder, refusalUnder, resultUnder, seatsUnder } from '../liege';
import { addWays, makeRecruit, type Ways } from '../people';
import { branch } from '../people/roll';
import { callOut, STYLES, temperOf, type RivalNews } from '../rivals';
import {
  COMPETITION_IDS, COMPETITION_NUMBERS, chooseJob, fieldFor, onTheirLegs, invite, isOver, isPassing, isStranger, kitOn, makeCall, nextJoust, numbersOf, playCall, raceTable, refusal, rideNext, rideOut, seasonCalendar, settle, skipToMine, suitability, tentNow, tireFrom, textOf, uninvited, withMoves,
  type Applicant, type Competition, type CompetitionId, type CompetitionResult, type Entrant, type Legs, type LiveBout, type Offer, type Outlook, type RaceRow, type RivalHouse, type SportId, type Tent, type TentJob,
} from '../tourney';
import type { Bill, HorseNews } from '../armoury';
import { geared, inTheirGear, sentOut, settleGear, wantsGear, type Asked } from './armoury';
import { betterArrows, calledUnfit, helps, ignoredHer } from './brings';
import { asKnown } from './ready';
import { afterThem, rivalsGeared } from './rivalGear';
import { asSeen, settleHats } from './hats';
import { settleHorses } from './horses';
import { heavy, legsIn, tiredRiders } from './legs';
import { rivalsOf } from './houses';
import { rememberResult } from './memory';
import { isOpen } from './opening';
import { remember } from './rivals';
import { afterStranger, strangerFigure } from './stranger';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

/** A finished competition, small enough to keep all season. */
export type Finished = Pick<CompetitionResult, 'id' | 'week' | 'crowns' | 'renown' | 'hurts' | 'finishes'> & { /** What it broke, if it broke anything. */ bill?: Bill; /** One of the horses died there, so nobody parades. */ mourns?: true };

export interface CompetitionsState {
  season: number;
  /** Everything on this season, fixed on its first day, so an update to the game can't change it halfway through. */
  calendar: readonly Offer[];
  /** The one being ridden now. */
  running: Competition | null;
  /** This week's, once finished: the Crier wants to know everything. */
  ridden: readonly Competition[];
  /** This season's, oldest first. */
  finished: readonly Finished[];
  /** How the rivals have won, all career, by rider: what their signature moves are earned from. */
  rivalWays?: Readonly<Record<string, Ways>>;
}

/** Sports with a screen to play them on. All but the joust need an opener in src/knights/ui/screens/contest.ts. */
const ON_SCREEN: readonly SportId[] = ['joust', 'popinjay', 'melee', 'castle', 'pies', 'dragons', 'poetry', 'hats'];
export const sportFor = (id: CompetitionId): SportId => COMPETITION_NUMBERS[id].sport ?? 'joust';
/** Whether there is a screen to play it on. The rest stay off the calendar until there is. */
export const playable = (id: CompetitionId): boolean => ON_SCREEN.includes(sportFor(id));
const PLAYABLE = COMPETITION_IDS.filter(playable);

const freshSeason = (house: HouseState): CompetitionsState => ({ season: house.season, calendar: seasonCalendar(house.seed, house.season, PLAYABLE), running: null, ridden: [], finished: [] });

type Done = { ok: true; game: Game } | { ok: false; message: string };
const with_ = (game: Game, house: HouseState, change: Partial<CompetitionsState>): Game => ({ ...game, house, competitions: { ...game.competitions, ...change } });

const applicant = ({ house: h, keep }: Game): Applicant => ({ house: h.colours, crowns: h.crowns, renown: h.renown, disguised: hasRoom(keep, 'costumes') });
/** One of yours at this event, on the legs they have, and with better arrows if somebody makes them. */
const entrantOf = (game: Game, k: HouseKnight, offer: Offer): Entrant => { const { house: h, legs } = game, arrows = betterArrows(game, numbersOf(offer).sport); return { id: k.id, name: k.name, house: h.colours, order: k.order, stats: arrows ? { ...k.stats, archery: Math.min(99, k.stats.archery + arrows) } : k.stats, ...(k.traits.length ? { traits: k.traits } : {}), ...(k.move ? { move: k.move } : {}), ...heavy(legs, k.id) }; };
/** How good they would be at this one today, on the legs they have. */
export const ratedFor = (game: Game, offer: Offer, k: HouseKnight): number => suitability(numbersOf(offer), onTheirLegs(entrantOf(game, k, offer)));

/** The seven rival houses as they ride today, with every signature move they have earned, on the legs they have, in what they own. */
export const ridersNow = (game: Game): RivalHouse[] => rivalsGeared(game, tiredRiders(game.legs, withMoves(rivalsOf(game), game.competitions.rivalWays ?? {})));

/** The race to the Grand Tourney as it stands, best first. It moves on as each week ends. */
export const raceIn = (game: Game): RaceRow[] => raceTable(game.circuit, rivalsOf(game), game.house.colours, game.house.knights);

/** The same houses for the entry desk, with whoever you have a Matter of Honour with marked, and whoever earned a place in the Grand Tourney. */
function comers(game: Game, offer: Offer, ids: readonly string[]): RivalHouse[] {
  const rivals = callOut(ridersNow(game), game.rivals, game.house.season);
  return offer.competition === 'grand' ? invite(rivals, raceIn(game), ids) : rivals;
}
/** Why these knights have no place in the Grand Tourney, or null if they have. */
const noPlace = (game: Game, offer: Offer, ids: readonly string[]): string | null => (offer.competition === 'grand' ? uninvited(raceIn(game), ids, atHome(game.house).map((k) => k.id)) : null);

export const offerIn = (game: Game, id: string): Offer | undefined => game.competitions.calendar.find((o) => o.id === id);
/** What is on this week, the main event first. */
export const onThisWeek = (game: Game): Offer[] => game.competitions.calendar.filter((o) => o.week === game.house.week);
export const finishedIn = (game: Game, offerId: string): Finished | undefined => game.competitions.finished.find((f) => f.id === offerId);

/** What each knight costs to enter this week, his lordship's ideas included. Show this, not the number in the tuning file. */
export const feeFor = (game: Game, offer: Offer): number => feeUnder(game.liege, offer);
/** What it pays this season, and the fewest and most knights it takes, with the same warning. */
export const prizesFor = (game: Game, offer: Offer): ReturnType<typeof prizesUnder> => prizesUnder(game.liege, offer);
export const seatsFor = (game: Game, offer: Offer): readonly [fewest: number, most: number] => seatsUnder(game.liege, offer);

/** Whether anybody at home could enter it, which is what a red dot means. */
export function canEnter(game: Game, offer: Offer): boolean {
  if (game.competitions.running || finishedIn(game, offer.id)) return false;
  const free = game.house.knights.filter((k) => whyNot(game, offer, k.id) === null);
  const { renown = 0 } = numbersOf(offer), fewest = fewestUnder(game.liege, offer);
  return fewest !== null && free.length >= fewest && game.house.renown >= renown && game.house.crowns >= feeFor(game, offer) * fewest;
}

/** Why this one knight can't go, or null: hurt, busy, or the wrong sort of knight. Says nothing about the fee. */
export function whyNot(game: Game, offer: Offer, id: string): string | null {
  const { house } = game, k = knightIn(house, id);
  if (!k) return 'Not one of yours';
  const at = whereabouts(house, id);
  if (at.at === 'hurt') return `Hurt for ${at.weeks === 1 ? 'this week' : `${at.weeks} weeks`}`;
  if (at.at === 'busy') return `Busy: ${at.errand.title}`;
  const { orders, noBetterThan } = numbersOf(offer);
  const unplaced = noPlace(game, offer, [id]);
  if (unplaced) return unplaced;
  if (!orders && noBetterThan === undefined) return null;
  // The entry desk's own words, asked with a full purse and a famous house so only the knight can be refused.
  const why = refusal(offer, { ...applicant(game), crowns: Infinity, renown: Infinity }, [entrantOf(game, k, offer)]);
  return why && why.startsWith(k.name) ? why : null;
}

/** Why these knights can't be entered, or null if they can. */
export function whyNotEnter(game: Game, offer: Offer, ids: readonly string[]): string | null {
  const { house, competitions: { running } } = game;
  if (running) return 'Finish the one you are in first';
  if (offer.week !== house.week || offer.season !== house.season) return 'That one is not on this week';
  if (finishedIn(game, offer.id)) return 'That one is over';
  const knights = ids.map((id) => knightIn(house, id));
  for (const id of ids) { const why = whyNot(game, offer, id); if (why) return why; }
  return noPlace(game, offer, ids) ?? refusalUnder(game.liege, offer, applicant(game), knights.map((k) => entrantOf(game, k!, offer)));
}

/** Pay the fee, send them off and take the field. `asked` is what each of them was told to wear, for whoever was told. */
export function enterCompetition(game: Game, offerId: string, ids: readonly string[], asked?: Asked): Done {
  const offer = offerIn(game, offerId);
  if (!offer) return { ok: false, message: 'That one is not on the calendar' };
  const message = whyNotEnter(game, offer, ids);
  if (message) return { ok: false, message };
  const { house } = game, { title } = textOf(offer);
  const entry = enterUnder(game.liege, offer, applicant(game), geared(game, offer, ids.map((id) => entrantOf(game, knightIn(house, id)!, offer)), asked), comers(game, offer, ids));
  if (!entry.ok) return entry;
  const sent = send(house, ids, { kind: 'competition', id: offer.id, title });
  if (!sent.ok) return sent;
  const paid = spend(sent.house, entry.fee, `Entry: ${title}`);
  if (!paid.ok) return paid;
  // Somebody at home may mind what they ride out in, so the house is whatever that leaves.
  const out = ignoredHer(sentOut({ ...game, house: paid.house }, offer, ids, asked), unfit(game, ids));
  return { ok: true, game: with_(out, out.house, { running: entry.competition }) };
}

/** Whoever Orla Quince has said shouldn't go, of these. */
export const unfit = (game: Game, ids: readonly string[]): HouseKnight[] => calledUnfit(game, ids, (id) => legsIn(game, id) === 'spent');

/** One rival at a joust, exactly as they will ride. */
export interface Tip { id: string; name: string; house: HouseId; kit: Kit; /** How everybody in that house rides. */ habit: string | null }
const tips = new WeakMap<Game, Map<string, Tip | null>>();
/** What Jory Finch has found out: the best rival who will be there, and what they are really bringing. Null if he has nothing for this one. */
export function tipFor(game: Game, offer: Offer): Tip | null {
  if (!wantsGear(offer) || offer.competition === 'stranger' || !helps(game, 'finch')) return null;
  let all = tips.get(game);
  if (!all) tips.set(game, all = new Map());
  const had = all.get(offer.id);
  if (had !== undefined) return had;
  const houses = comers(game, offer, []), numbers = numbersOf(offer), field = fieldFor(offer, houses, numbers.riders - seatsFor(game, offer)[0], game.house.colours).filter((e) => !isPassing(e) && e.kit);
  const best = field.sort((a, b) => suitability(numbers, b) - suitability(numbers, a))[0], style = best && houses.find((h) => h.riders.some((r) => r.id === best.id))?.style;
  const tip = best ? { id: best.id, name: best.name, house: best.house, kit: best.kit!, habit: style ? STYLES[style].habit : null } : null;
  all.set(offer.id, tip);
  return tip;
}

/** The odds for these knights, or null if they can't enter. The rivals are in what you would expect of them, not what they will bring. */
export function chances(game: Game, offer: Offer, ids: readonly string[], tries = 100, asked?: Asked): Outlook | null {
  const { house } = game, knights = ids.map((id) => knightIn(house, id)).filter((k) => k !== undefined);
  const entry = enterUnder(game.liege, offer, applicant(game), geared(game, offer, knights.map((k) => entrantOf(game, k, offer)), asked), asKnown(game, comers(game, offer, ids), tipFor(game, offer)?.id));
  return entry.ok ? outlookUnder(game.liege, entry.competition, tries) : null;
}

const running = (game: Game): Competition => {
  const c = game.competitions.running;
  if (!c) throw new Error('Nobody is competing');
  return c;
};
/** Every joust ridden comes through here, so a hat changes heads the moment it is won. */
const carryOn = (game: Game, c: Competition): Game => settleHats(with_(game, game.house, { running: c }), running(game).bouts.length);

/** Ride everybody else's jousts, up to your next one or the end. */
export const toMine = (game: Game): Game => carryOn(game, skipToMine(running(game)));
/** Let your knight ride the next joust, or the rest of this one, without you. */
export const leaveThemToIt = (game: Game): Game => carryOn(game, rideNext(running(game)));
/** The tent before your knight's next joust, or null when there is no job to choose. */
export const tentIn = (game: Game): Tent | null => { const c = game.competitions.running; return c && tentNow(c); };
/** Spend the time between two jousts on this. Save the game that comes back. */
export const doJob = (game: Game, job: TentJob): Game => carryOn(game, chooseJob(running(game), job));
/** Make your call, and spend `move` on it if you give one. Save the game that comes back before showing the pass. */
export function rideCall(game: Game, call: Call, move?: string): { game: Game; joust: JoustMatch } {
  const { competition, joust } = makeCall(running(game), call, move);
  return { game: carryOn(game, competition), joust };
}
/** `rideCall` for any sport. */
export function callIn(game: Game, call: string): { game: Game; bout: LiveBout } {
  const { competition, bout } = playCall(running(game), call);
  return { game: carryOn(game, competition), bout };
}

/** Winning at home is still winning, but nobody names you after a Quarter-Day you held yourself. */
const homeResult = ({ competition: _, ...rest }: CompetitionResult): Omit<CompetitionResult, 'competition'> => rest;

/** Prize-giving: the house is paid, the rivals remember it, and the competition is put away: all or none. A settled feud's extra renown is in `news`, not `result`. */
export function finish(game: Game): { game: Game; result: CompetitionResult; news: readonly RivalNews[]; bill: Bill; horses: readonly HorseNews[] } {
  const c = running(game), result = resultUnder(game.liege, settle(c)), { id, week, crowns, renown, hurts, finishes } = result, { ridden, finished } = game.competitions;
  const paid = remember(applyResult(game.house, c.offer.hosted ? homeResult(result) : result, textOf(c.offer).title), game.rivals, c);
  const { house, stranger, news } = afterStranger(paid.house, game, c);
  const rivalWays = { ...game.competitions.rivalWays };
  for (const [who, ways] of Object.entries(result.ways)) if (!c.mine.includes(who)) rivalWays[who] = addWays(rivalWays[who] ?? {}, ways);
  // The smith's bill comes once the prize is in, so that the lances can be paid for out of it.
  const { game: mended, bill } = settleGear({ ...game, house }, c, result), { game: home, horses } = settleHorses(mended, c);
  const over = with_({ ...home, rivals: paid.ledger, stranger, legs: { tiredness: tireFrom(game.legs.tiredness, c) } }, homeEarly(game.keep, home.house, c.mine), { rivalWays, running: null, ridden: [...ridden, c], finished: [...finished, { id, week, crowns, renown, hurts, finishes, ...(bill.length ? { bill } : {}), ...(horses.some((h) => h.what === 'died') ? { mourns: true as const } : {}) }] });
  return { result, bill, horses, news: [...paid.news, ...news], game: rememberResult(afterThem(over, c), c, result) };
}

export { isOver, nextJoust };

/** Anyone who can turn up at a competition, with all it takes to draw them. */
export interface Rider extends Figure { id: string; name: string; title: string; house: HouseId; /** Only if they are tired enough for it to matter. */ legs?: Legs }
export const riderIn = (game: Game, c: Competition, id: string): Rider => {
  const e = c.entrants.find((o) => o.id === id)!, kit = kitOn(c, id);
  return riderAs(game, c.offer, kit ? { ...e, kit } : e, c.mine.includes(id));
};

/** Someone at this competition as they look on the day: rivals in the hats that have changed heads, and wearing what they think of you. */
function riderAs(game: Game, offer: Offer, e: Entrant, mine: boolean): Rider {
  const { id } = e, { house } = game;
  if (isStranger(e)) return { id, name: e.name, title: e.name, house: e.house, ...inTheirGear(game, strangerFigure(game), id, e.kit, mine) };
  const known = (mine && knightIn(house, id)) || rivalsOf(game).flatMap((h) => h.riders).find((r) => r.id === id);
  // Somebody passing through: the draw only kept their name, so their face comes from the same dice every time.
  const person = known || { ...makeRecruit(branch(offer.seed, `face ${id}`).int(0, 0x7fffffff), { order: e.order }), title: e.name };
  // The Masked Stranger leaves any hat they won at home: it would give the game away. `temperOf` keeps their face straight too.
  const { look, mount } = offer.competition === 'stranger' && !mine ? person : inTemper(asSeen(game, { ...person, id }), mine ? null : temperOf(game.rivals, offer, e));
  return { id, name: e.name, title: person.title, house: e.house, ...inTheirGear(game, { look, mount }, id, e.kit, mine), ...(e.traits ? { traits: e.traits } : {}), ...(e.legs ? { legs: e.legs } : {}) };
}

/** Who else will be there if you send these knights: the same people, looking the same, that entering brings. */
export function othersAt(game: Game, offer: Offer, ids: readonly string[]): Rider[] {
  const places = numbersOf(offer).riders - Math.max(ids.length, seatsFor(game, offer)[0]);
  return fieldFor(offer, asKnown(game, comers(game, offer, ids), tipFor(game, offer)?.id), places, game.house.colours).map((e) => riderAs(game, offer, e, false));
}

export function checkCompetitions(v: unknown): string | null {
  if (!isRecord(v)) return 'not an object';
  const offers = Array.isArray(v.calendar) ? v.calendar : [], known = (o: unknown): boolean => isRecord(o) && typeof o.id === 'string' && Number.isInteger(o.week) && Number.isInteger(o.seed) && String(o.competition) in COMPETITION_NUMBERS;
  const c = v.running;
  return firstProblem(
    [Number.isInteger(v.season), 'no season'], [offers.length > 0 && offers.every(known), 'no calendar, or something unknown on it'],
    [Array.isArray(v.ridden) && Array.isArray(v.finished), 'no results'],
    [v.rivalWays === undefined || (isRecord(v.rivalWays) && Object.values(v.rivalWays).every(isRecord)), 'the rivals\' wins are broken'],
    [c === null || (isRecord(c) && known(c.offer) && ['entrants', 'mine', 'bouts', 'calls'].every((k) => Array.isArray(c[k]))), 'the competition being ridden is broken'],
  );
}

export const competitions: System<Game, 'competitions'> = {
  id: 'competitions',
  fresh: freshSeason,
  check: checkCompetitions,
  // Walk out halfway through and your knights finish it without you.
  steps: [{ id: 'competitions', when: 'competitions', run: (game) => (game.competitions.running ? finish(carryOn(game, rideOut(running(game)))).game : game) }],
  morning: (game) => (game.competitions.season === game.house.season ? with_(game, game.house, { ridden: [] }) : with_(game, game.house, freshSeason(game.house))),
  screens: [
    { id: 'calendar', label: 'Calendar', place: 'home', when: (game) => isOpen(game, 'calendar'), hello: 'calendar', load: () => import('../ui/screens/calendar') },
    { id: 'entry', label: 'Enter', place: 'inside', load: () => import('../ui/screens/entry') },
    { id: 'contest', label: 'Competition', place: 'inside', load: () => import('../ui/screens/contest') },
  ],
};
