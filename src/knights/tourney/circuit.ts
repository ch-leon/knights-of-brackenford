// src/knights/tourney/circuit.ts — the race to the Grand Tourney. Every contest gives its riders points,
// the ones you skip are ridden without you, and the top of the table rides in week 12.
//
// One place in the Grand Tourney is always kept for a local hero. If none of your knights has earned a
// place, that is one of yours, so a bad season still has a last week. Otherwise it is somebody passing.
import type { HouseId } from '../../art/knights/palette';
import { ordinal } from '../../utils/ordinal';
import { branch } from '../people/roll';
import { isOver, placings, rideOut } from './competition';
import type { CompetitionId } from './content';
import { drawFor, fieldFor, isRival, type RivalHouse } from './field';
import { legsCost } from './legs';
import { rating } from './sports';
import { COMPETITION_NUMBERS, TOURNEY_TUNING as T } from './tuning';
import type { Competition, Entrant, Offer } from './types';

/** The season's points so far. Plain data, for the save. */
export interface Circuit {
  season: number;
  /** By rider id, yours and theirs. Nobody is in here until they have ridden. */
  points: Readonly<Record<string, number>>;
  /** Competitions already added up, so none counts twice. */
  counted: readonly string[];
}
export const newCircuit = (season: number): Circuit => ({ season, points: {}, counted: [] });

/** How much a competition counts for, from 1 to 3. The Grand Tourney counts for nothing, being what the race is for. */
export function starsOf(competition: CompetitionId): number {
  if (competition === 'grand') return 0;
  return 1 + (T.circuit.most.includes(competition) ? T.circuit.stars.length : T.circuit.stars.filter((from) => COMPETITION_NUMBERS[competition].level >= from).length);
}

/** What each named rider takes from a finished competition. Your own tourney counts for nothing: nobody marks their own homework. The Masked Stranger never gets any, because the table would say who they are. */
export function pointsFrom(c: Competition, stars = c.offer.hosted ? 0 : starsOf(c.offer.competition)): Record<string, number> {
  if (!isOver(c)) throw new Error('This competition is still going');
  const { competition } = c.offer, { rode, wins, contest } = T.circuit, out: Record<string, number> = {};
  if (!stars) return out;
  const places = COMPETITION_NUMBERS[competition].shape === 'contest' ? placings(c) : [], upTo = (list: readonly number[], i: number): number => list[Math.min(i, list.length - 1)]!;
  for (const e of c.entrants) {
    if (!c.mine.includes(e.id) && (!isRival(e) || competition === 'stranger')) continue;
    const jousts = c.bouts.filter((b) => b.left === e.id || b.right === e.id), place = places.find((p) => p.id === e.id)?.place;
    // Whoever was still in the queue for the bridge when it fell never rode.
    if (jousts.length || place) out[e.id] = rode + stars * (place ? upTo(contest, place - 1) : upTo(wins, jousts.filter((b) => b.winner === e.id).length));
  }
  return out;
}

const add = (circuit: Circuit, id: string, points: Readonly<Record<string, number>>): Circuit => (circuit.counted.includes(id) ? circuit : {
  ...circuit, counted: [...circuit.counted, id],
  points: { ...circuit.points, ...Object.fromEntries(Object.entries(points).map(([who, n]) => [who, (circuit.points[who] ?? 0) + n])) },
});

/** Add a finished competition to the table. Adding it again changes nothing. */
export const score = (circuit: Circuit, c: Competition): Circuit => (c.offer.season === circuit.season ? add(circuit, c.offer.id, pointsFrom(c)) : circuit);

/** A competition you kept out of, ridden to the end. `away` is whoever is riding elsewhere this week. Null for the Masked Stranger, who only comes for you. */
export function rideWithout(offer: Offer, rivals: readonly RivalHouse[], yours: HouseId, away: ReadonlySet<string> = new Set()): Competition | null {
  if (offer.competition === 'stranger') return null;
  const { shape, riders } = COMPETITION_NUMBERS[offer.competition];
  const free = rivals.map((h) => ({ ...h, riders: h.riders.filter((r) => !away.has(r.id)) }));
  let others: Entrant[];
  if (shape === 'house') {
    const whole = free.filter((h, i) => h.riders.length === rivals[i]!.riders.length), from = whole.length > 1 ? whole : rivals;
    const first = fieldFor(offer, from, riders / 2, yours);
    others = [...first, ...fieldFor(offer, from.filter((h) => h.house !== first[0]!.house), riders / 2, yours)];
  } else others = fieldFor(offer, free, riders, yours);
  // Somebody has to hold the bridge, and it is whoever suits it best.
  const entrants = shape === 'bridge' ? drawFor(offer, others.slice(0, 1), others.slice(1)) : drawFor(offer, [], others);
  return rideOut({ offer, entrants, mine: [], bouts: [], calls: [] });
}

/**
 * The rest of a week, once your own competitions are in: what you skipped is ridden without you, and the
 * best of whoever is left over rides in the next county, and `elsewhere` is that. Only the rested go. The same week always goes the same way.
 */
export function finishWeek(circuit: Circuit, week: WeekOut): { circuit: Circuit; missed: Competition[]; elsewhere: Competition | null } {
  const { seed, number, offers, ridden, rivals, yours } = week, away = new Set<string>(), missed: Competition[] = [];
  let at = circuit;
  const seen = (c: Competition): void => { for (const e of c.entrants) away.add(e.id); at = score(at, c); };
  ridden.forEach(seen);
  for (const offer of offers) {
    const c = ridden.some((r) => r.offer.id === offer.id) ? null : rideWithout(offer, rivals, yours, away);
    if (c) { missed.push(c); seen(c); }
  }
  const { sizes, stars } = T.circuit.elsewhere, id = `s${circuit.season}-w${number}-elsewhere`;
  // Nobody makes a tired rider go all that way, so in a hard month it is a smaller day out, or there isn't one.
  const idle = rivals.flatMap((h) => h.riders).filter((r) => !away.has(r.id) && !legsCost(r.legs)).sort((a, b) => rating(b) - rating(a));
  const competition = sizes.find((size) => COMPETITION_NUMBERS[size].riders <= idle.length);
  let elsewhere: Competition | null = null;
  if (number < T.season.weeks && competition) {
    // Nobody is paid and nobody here sees it.
    const offer: Offer = { id, competition, season: circuit.season, week: number, seed: branch(seed, id).int(0, 0x7fffffff) };
    elsewhere = rideOut({ offer, entrants: drawFor(offer, [], idle.slice(0, COMPETITION_NUMBERS[competition].riders)), mine: [], bouts: [], calls: [] });
    at = add(at, id, pointsFrom(elsewhere, stars));
  }
  return { circuit: at, missed, elsewhere };
}
export interface WeekOut {
  /** The house's seed, for the dice in the next county. */
  seed: number;
  /** Which week of the season. */
  number: number;
  /** Everything on the calendar this week. */
  offers: readonly Offer[];
  /** The ones you rode, finished. */
  ridden: readonly Competition[];
  /** For the Grand Tourney's week, passed through `invite` first. */
  rivals: readonly RivalHouse[];
  yours: HouseId;
}

export interface RaceRow {
  id: string;
  name: string;
  house: HouseId;
  points: number;
  /** From 1. No two riders share one. */
  place: number;
  yours: boolean;
  /** Who a tie goes to: the lower one. Yours come before every rival, in the order they are in the house. */
  tie: number;
  /** Riding in the Grand Tourney, if the season ended now. */
  through: boolean;
}

/** The whole table, best first: every rival, and every knight in your house. */
export function raceTable(circuit: Circuit, rivals: readonly RivalHouse[], house: HouseId, knights: readonly { id: string; name: string }[]): RaceRow[] {
  const row = ({ id, name }: { id: string; name: string }, colours: HouseId, yours: boolean): Omit<RaceRow, 'place' | 'tie' | 'through'> => ({ id, name, house: colours, points: circuit.points[id] ?? 0, yours });
  // Yours go first, and sorting keeps the order of a tie, so a tie goes to you. The clerk drinks at your tavern.
  const all = [...knights.map((k) => row(k, house, true)), ...rivals.flatMap((h) => h.riders.map((r) => row(r, h.house, false)))].map((r, tie) => ({ ...r, tie }));
  return all.sort((a, b) => b.points - a.points || a.tie - b.tie).map((r, i) => ({ ...r, place: i + 1, through: i < T.circuit.places && r.points > 0 }));
}

/** Points this rider still needs for a place, or 0 if they have one. */
export function pointsShort(table: readonly RaceRow[], id: string): number {
  const me = table.find((r) => r.id === id), last = table[T.circuit.places - 1];
  if (!me || me.through) return 0;
  return Math.max(1, (last?.points ?? 0) + (last && me.tie < last.tie ? 0 : 1) - me.points);
}


/**
 * Why these knights can't have a place in the Grand Tourney, or null if they can. `free` is every knight
 * of yours who could ride this week: the hero's place is only yours while none of them has earned one.
 */
export function uninvited(table: readonly RaceRow[], entering: readonly string[], free: readonly string[]): string | null {
  const earned = (id: string): boolean => table.some((r) => r.id === id && r.through), heroes = entering.filter((id) => !earned(id));
  if (!heroes.length) return null;
  const me = table.find((r) => r.id === heroes[0]);
  if (free.some(earned)) return `${me?.name ?? 'That knight'} is ${me ? ordinal(me.place) : 'nowhere'} in the race, and only the first ${T.circuit.places} ride`;
  return entering.length > 1 ? 'There is only one place for a local hero' : null;
}

/** The rival houses for `enter`, with everyone who has a place in the Grand Tourney marked. If somebody who earned one stays away, it goes to the next in the table. */
export function invite(rivals: readonly RivalHouse[], table: readonly RaceRow[], entering: readonly string[]): RivalHouse[] {
  const hero = entering.some((id) => !table.some((r) => r.id === id && r.through));
  const spots = COMPETITION_NUMBERS.grand.riders - entering.length - (hero ? 0 : 1);
  const going = table.filter((r) => !r.yours && r.points > 0).slice(0, spots).map((r) => r.id);
  return rivals.map((h) => ({ ...h, riders: h.riders.map((r) => ({ ...r, invited: going.includes(r.id) })) }));
}
