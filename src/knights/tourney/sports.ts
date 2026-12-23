// src/knights/tourney/sports.ts — what is played at a competition. A shape says who meets whom; a sport
// says what happens when they do. Everything the rest of this folder knows about jousting is in here.
//
// To add one, write its rules in a folder of their own, describe them here, and name it in a row of
// tuning.ts. The calendar, the entry desk, the draw, the prizes and reloading then work as they are.
import { CALLS, fullCallOf, isCall, ridePass, startJoust, type FullCall, type Jouster, type JoustMatch } from '../../match/joust';
import { asArcher, marksmanship, shoot, skipTo, STANDS, startPopinjay, type Popinjay, type Stand } from '../archery';
import { CONTEST_NUMBERS, contestOver, mishapsOf, MOVES, playRound, ranking, startContest, type Contest, type ContestId, type Move } from '../contest';
import { joustEffects, moveEffects, wayWon, type Way } from '../people';
import type { Entrant, Offer, Standing } from './types';

type Rated = Pick<Entrant, 'stats'>;

/** The day a bout is part of: which competition, and what each rider has already spent of anything that only works so often. */
export interface Day { offer: Offer; used(riderId: string): readonly string[] }

interface Rules<M, C extends string> {
  /** What one bout is called: "Joust 2 of 6". */
  noun: string;
  /** What you can call. The first rider's calls are the only ones a save keeps. */
  calls: readonly C[];
  /** Whether this is a call, if there are more than `calls` lists: a joust's can carry a signature move. */
  isCall?(call: string): boolean;
  /** How good a rider is at this, from 0 to 100. The field, the entry rules and the order of the bridge go by it. */
  rating(rider: Rated): number;
  /** Ready for the first rider's first call. The match is plain data, and the same seed gives the same one. */
  start(seed: number, riders: readonly Entrant[], day?: Day): M;
  /** Take the first rider's call, then play on until they must choose again or it is over. With no call, they choose for themselves. */
  play(m: M, call?: C): M;
  /** Every call the first rider has made, their own choices included. Playing them again from the start gives this match. */
  callsOf(m: M): readonly C[];
}

/** Two riders, one winner. Runs in every shape but `contest`. */
export interface PairSport<M = unknown, C extends string = string> extends Rules<M, C> {
  kind: 'pair';
  /** Null until it is over. */
  result(m: M): PairResult | null;
}
export interface PairResult {
  winner: 'left' | 'right';
  /** How, in the sport's own words: "unhorsing". */
  by: string;
  score: Readonly<{ left: number; right: number }>;
  /** Who came off worst and might be hurt, if anyone did. */
  fallen: 'left' | 'right' | null;
  /** How the winner did it, in a joust: what earns a signature move. */
  way?: Way;
  /** Everything each has spent by the end, today's earlier bouts included. The next bout is told through `Day.used`. */
  used?: Partial<Readonly<Record<'left' | 'right', readonly string[]>>>;
}

/** Everybody in one bout. Runs in the `contest` shape, with your knights first: a side is everyone in the same colours. */
export interface FieldSport<M = unknown, C extends string = string> extends Rules<M, C> {
  kind: 'field';
  /** Null until it is over. */
  result(m: M): FieldResult | null;
}
export interface FieldResult {
  /** Everyone, best first. */
  places: readonly Standing[];
  /** For each of your knights at least: the turns they took, which is what they learn from, and the times it went wrong. */
  did: Readonly<Record<string, { turns: number; mishaps: number }>>;
  /** The chance that each mishap means a week in the infirmary. */
  hurt: number;
}
export type Sport<M = unknown, C extends string = string> = PairSport<M, C> | FieldSport<M, C>;

/** A rider as the joust knows them, in this week and with this much already spent today. Archery stays at home. */
export function asJouster({ id, name, house, stats: s, traits = [], move }: Entrant, day: Partial<Pick<Offer, 'week'>> = {}, used: readonly string[] = []): Jouster {
  // The move goes first: a knight who has asked for it shouldn't use up Iron Seat on the same lance.
  const effects = [...moveEffects(move), ...joustEffects(traits, day.week)];
  return {
    id, name, house, stats: { strength: s.strength, speed: s.speed, defense: s.defense, melee: s.melee, nerve: s.piety },
    ...(effects.length ? { effects } : {}), ...(used.length ? { start: { used } } : {}),
  };
}

/** How good a jouster is, in one number: the average of the five stats the joust reads. */
export function rating({ stats: s }: Rated): number {
  return Math.round((s.strength + s.speed + s.defense + s.melee + s.piety) / 5);
}

const joust: PairSport<JoustMatch, FullCall> = {
  kind: 'pair', noun: 'joust', calls: CALLS, rating,
  isCall: (call) => isCall(call.split('+')[0]),
  start: (seed, [left, right], day) => {
    const rider = (r: Entrant): Jouster => asJouster(r, day?.offer, day?.used(r.id));
    return startJoust({ seed, left: rider(left!), right: rider(right!) });
  },
  play: (m, left) => ridePass(m, left ? { left } : {}),
  callsOf: (m) => m.passes.map((p) => fullCallOf(p, 'left')),
  result: (m) => {
    const { verdict, score, passes, condition: { left, right } } = m;
    return verdict && { winner: verdict.winner, by: verdict.by, score, fallen: passes[passes.length - 1]!.fallen, way: wayWon(m)!, used: { left: left.used ?? [], right: right.used ?? [] } };
  },
};

/** Once your knight is out there is nothing left to choose, so the rest is played to the end. */
function toYourTurn(c: Contest): Contest {
  let at = c;
  while (at.standings[at.riders[0]!.id]!.out && !contestOver(at)) at = playRound(at);
  return at;
}
const myTurns = (c: Contest): Contest['rounds'][number]['turns'] => c.rounds.flatMap((r) => r.turns.filter((t) => t.id === c.riders[0]!.id));
const odd = (id: ContestId): FieldSport<Contest, Move> => ({
  kind: 'field', noun: 'round', calls: MOVES,
  // The average of the stats its three moves use.
  rating: ({ stats }) => Math.round(MOVES.reduce((n, m) => n + stats[CONTEST_NUMBERS[id].moves[m].stat], 0) / MOVES.length),
  start: (seed, riders) => startContest(id, seed, riders),
  play: (c, move) => toYourTurn(playRound(c, move ? { [c.riders[0]!.id]: move } : {})),
  callsOf: (c) => myTurns(c).map((t) => t.move),
  result: (c) => (contestOver(c) ? { places: ranking(c), did: { [c.riders[0]!.id]: { turns: myTurns(c).length, mishaps: mishapsOf(c, c.riders[0]!.id) } }, hurt: CONTEST_NUMBERS[id].hurt } : null),
});

/** Archers take turns in an order of their own, so this remembers which of them is yours. */
interface MyPopinjay { me: string; game: Popinjay }
const myShots = ({ me, game }: MyPopinjay): Popinjay['shots'] => game.shots.filter((s) => s.archer === me);
const popinjay: FieldSport<MyPopinjay, Stand> = {
  kind: 'field', noun: 'arrow', calls: STANDS,
  rating: ({ stats }) => marksmanship(stats),
  start: (seed, riders) => ({ me: riders[0]!.id, game: skipTo(startPopinjay({ seed, archers: riders.map(asArcher) }), riders[0]!.id) }),
  play: ({ me, game }, stand) => ({ me, game: skipTo(shoot(game, stand), me) }),
  callsOf: (m) => myShots(m).map((s) => s.stand),
  // Nobody was ever hurt by missing a wooden parrot.
  result: (m) => m.game.verdict && { places: m.game.verdict.places, did: { [m.me]: { turns: myShots(m).length, mishaps: 0 } }, hurt: 0 },
};

export const SPORTS = { joust, pies: odd('pies'), dragons: odd('dragons'), poetry: odd('poetry'), hats: odd('hats'), popinjay };
export type SportId = keyof typeof SPORTS;
export const SPORT_IDS = Object.keys(SPORTS) as SportId[];

/** The sport of a row. Jousting unless it says otherwise. */
export const sportOf = (row: { sport?: SportId }): Sport => SPORTS[row.sport ?? 'joust'] as Sport;

/** How good a rider is at this one. */
export const suitability = (row: { sport?: SportId }, rider: Rated): number => sportOf(row).rating(rider);
