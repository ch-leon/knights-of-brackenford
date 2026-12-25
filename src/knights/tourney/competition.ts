// src/knights/tourney/competition.ts — a competition from the entry desk to the prize-giving.
//
// Every step takes a competition and returns a new one. The bout being ridden is never stored: it is
// ridden again from its dice and your calls so far, so reloading can't change a pass you have called.
// What is being played is up to the sport (sports.ts), so nothing here knows how to joust or eat a pie.
import type { HouseId } from '../../art/knights/palette';
import { withAsk, type Call, type JoustMatch } from '../../match/joust';
import type { Popinjay, Stand } from '../archery';
import { CONTEST_IDS, type Contest, type Move } from '../contest';
import type { Muster } from '../melee';
import { addWays, type Ways } from '../people/moves';
import type { Storm } from '../siege';
import { branch, chance } from '../people/roll';
import { barred, drawFor, fieldFor, isPassing, type RivalHouse } from './field';
import { legsHurt, onTheirLegs } from './legs';
import { numbersOf } from './offer';
import { RUNNING, type Pairing } from './shapes';
import { sportOf, type FieldResult, type PairSport, type SportId, type SPORTS } from './sports';
import { bagOf, pointless, squiresJob, wearOf } from './tent';
import { TOURNEY_TUNING as T, type CompetitionNumbers } from './tuning';
import type { Bout, Competition, CompetitionResult, Entrant, JoustRecord, Offer, Prize, Spare, Standing, TentJob, Wear } from './types';

/** What the entry desk asks about the house. */
export interface Applicant { house: HouseId; crowns: number; renown: number; /** Nobody asks these knights their class, or how good they are. */ disguised?: boolean }
export type Entry = { ok: true; fee: number; competition: Competition } | { ok: false; message: string };

/** Why these knights can't enter, or null if they can. Only offer knights who are at home, fit and not riding elsewhere this week. */
export function refusal(offer: Offer, who: Applicant, knights: readonly Pick<Entrant, 'id' | 'name' | 'order' | 'stats'>[]): string | null {
  const numbers = numbersOf(offer), [fewest, most] = numbers.enter;
  if ((numbers.renown ?? 0) > who.renown) return `Your house needs ${numbers.renown} renown to be asked`;
  if (!who.disguised) for (const k of knights) { const why = barred(numbers, k); if (why) return why; }
  if (new Set(knights.map((k) => k.id)).size < knights.length) return 'A knight can only enter once';
  if (knights.length < fewest) return fewest === 1 ? 'Choose a knight' : `Choose ${fewest} knights`;
  if (knights.length > most) return most === 1 ? 'Only one knight can enter' : `No more than ${most} knights can enter`;
  return knights.length * numbers.fee > who.crowns ? `It costs ${knights.length * numbers.fee} crowns to enter` : null;
}

export function enter(offer: Offer, who: Applicant, knights: readonly Entrant[], rivals: readonly RivalHouse[]): Entry {
  const message = refusal(offer, who, knights);
  if (message) return { ok: false, message };
  const { riders, fee } = numbersOf(offer);
  const yours = knights.map((k) => onTheirLegs({ ...k, house: who.house })), others = fieldFor(offer, rivals, riders - yours.length, who.house);
  return { ok: true, fee: fee * yours.length, competition: { offer, entrants: drawFor(offer, yours, others), mine: yours.map((k) => k.id), bouts: [], calls: [] } };
}

const rowOf = (c: Competition): CompetitionNumbers => numbersOf(c.offer);
const sportIn = (c: Competition): SportId => rowOf(c).sport ?? 'joust';
/** The sport, when it is one that is played in twos. */
const pairSport = (c: Competition): PairSport | null => { const s = sportOf(rowOf(c)); return s.kind === 'pair' ? s : null; };
/** How the bouts run, or null when everybody is in the same one. */
const shapeOf = (c: Competition): (typeof RUNNING)['knockout'] | null => { const { shape } = rowOf(c); return shape === 'contest' ? null : RUNNING[shape]; };
const drawOf = (c: Competition): string[] => c.entrants.map((e) => e.id);
const find = (c: Competition, id: string): Entrant => c.entrants.find((e) => e.id === id)!;

/** `yours` is a bout you make the calls in. Two of your own knights settle it between themselves. */
export interface NextJoust extends Pairing { yours: boolean }
/** The next bout of two, whatever the sport, with your knight always on the left. Null once it is all over, and always in a `contest`. */
export function nextJoust(c: Competition): NextJoust | null {
  const pair = shapeOf(c)?.next(drawOf(c), c.bouts, sportOf(rowOf(c)).noun);
  if (!pair) return null;
  const left = c.mine.includes(pair.left), right = c.mine.includes(pair.right);
  return right && !left ? { ...pair, left: pair.right, right: pair.left, yours: true } : { ...pair, yours: left !== right };
}

/** A bout as it stands: check `sport` to know what kind of match it is. */
export type LiveBout = { [K in SportId]: { sport: K; match: ReturnType<(typeof SPORTS)[K]['start']> } }[SportId];
const live = (c: Competition, match: unknown): LiveBout => ({ sport: sportIn(c), match }) as LiveBout;

const seedFor = (c: Competition, bout: string): number => branch(c.offer.seed, bout).int(0, 0x7fffffff);
/** Played again from its dice and the calls so far. */
function replay(c: Competition, p: Pairing | null): unknown {
  const sport = sportOf(rowOf(c));
  const start = p ? sport.start(seedFor(c, `${sportIn(c)} ${c.bouts.length}`), [find(c, p.left), find(c, p.right)], c) : sport.start(seedFor(c, 'contest'), c.entrants);
  return c.calls.reduce((m, call) => sport.play(m, call), start);
}

/** The bout you make the calls in, as it stands. In a `contest` it is still there once it is over, to be looked at. */
export function currentBout(c: Competition): LiveBout | null {
  if (!shapeOf(c)) return live(c, replay(c, null));
  const next = nextJoust(c);
  return next?.yours ? live(c, replay(c, next)) : null;
}
/** The joust you are riding, as it stands. */
export function currentJoust(c: Competition): JoustMatch | null {
  const bout = sportIn(c) === 'joust' ? currentBout(c) : null;
  return bout?.sport === 'joust' ? bout.match : null;
}
/** The odd contest as it stands, or null if this isn't one. Everyone but your knight chooses for themselves. */
export function currentContest(c: Competition): Contest | null {
  const id = sportIn(c);
  return (CONTEST_IDS as readonly string[]).includes(id) ? (currentBout(c)!.match as Contest) : null;
}
/** The Popinjay as it stands, and which archer is yours. Null if this isn't one. */
export function currentPopinjay(c: Competition): { me: string; game: Popinjay } | null {
  const bout = sportIn(c) === 'popinjay' ? currentBout(c) : null;
  return bout?.sport === 'popinjay' ? bout.match : null;
}

/** The melee as it stands, or null if this isn't one. Until your four are placed, nobody has fought. */
export function currentMelee(c: Competition): Muster | null {
  const bout = sportIn(c) === 'melee' ? currentBout(c) : null;
  return bout?.sport === 'melee' ? bout.match : null;
}

/** The siege of the wooden castle as it stands, or null if this isn't one. Until you have given out the jobs, nobody has knocked. */
export function currentStorm(c: Competition): Storm | null {
  const bout = sportIn(c) === 'castle' ? currentBout(c) : null;
  return bout?.sport === 'castle' ? bout.match : null;
}

export const isOver = (c: Competition): boolean => (shapeOf(c) ? nextJoust(c) === null : sportOf(rowOf(c)).result(replay(c, null)) !== null);

/** The competition with this match played as far as it has got. A finished bout of two is written down, and its calls and the tent before it forgotten. */
function kept(c: Competition, p: Pairing | null, match: unknown): Competition {
  const sport = pairSport(c), done = p && sport?.result(match);
  if (!p || !done) return { ...c, calls: sportOf(rowOf(c)).callsOf(match) };
  const bout: Bout = { label: p.label, left: p.left, right: p.right, winner: p[done.winner], by: done.by, score: done.score, fallen: done.fallen && p[done.fallen], ...(done.way ? { way: done.way } : {}), ...done.after, ...(c.tent?.job === 'swap' ? { swapped: c.tent.knight } : {}) };
  const { tent: _done, ...rest } = c;
  return { ...rest, bouts: [...c.bouts, bout], calls: [] };
}

/** Your knight's tent before their next joust. */
export interface Tent {
  knight: Entrant;
  rival: Entrant;
  /** "Semi-final". */
  label: string;
  /** How each of them came back from their last joust, before any job is done. */
  wear: Wear;
  rivalWear: Wear;
  /** What your knight could swap in, if they packed anything. */
  bag: Spare | null;
  /** What the rival's squire is doing about it. */
  rivalJob: TentJob | null;
  /** The job already chosen. It can be changed until the first call. */
  chosen: TentJob | null;
  /** The job that gets done if you never choose. */
  squire: TentJob | null;
}
/** The tent, if you have a job to choose: your knight has ridden today, is up next, and has not been called yet. */
export function tentNow(c: Competition): Tent | null {
  const next = nextJoust(c);
  if (sportIn(c) !== 'joust' || !next?.yours || c.calls.length || !c.bouts.some((b) => b.left === next.left || b.right === next.left)) return null;
  const wear = wearOf(c, next.left), rivalWear = wearOf(c, next.right);
  return { knight: find(c, next.left), rival: find(c, next.right), label: next.label, wear, rivalWear, bag: bagOf(c, next.left), rivalJob: squiresJob(rivalWear), chosen: c.tent?.job ?? null, squire: squiresJob(wear) };
}
/** Spend the time on this. Save what comes back. If you never choose, the squire does the most pressing repair. */
export function chooseJob(c: Competition, job: TentJob): Competition {
  const tent = tentNow(c);
  if (!tent) throw new Error('There is no time for that now');
  const why = pointless(job, tent.wear, tent.bag);
  if (why) throw new Error(why);
  return { ...c, tent: { knight: tent.knight.id, job } };
}

/** Make your call, whatever the sport, and play on until your next one. Save what comes back before showing `bout`. */
export function playCall(c: Competition, call: string): { competition: Competition; bout: LiveBout } {
  const before = currentBout(c), sport = sportOf(rowOf(c));
  if (!before || sport.result(before.match)) throw new Error('None of your knights has a call to make now');
  if (!(sport.isCall?.(call) ?? sport.calls.includes(call))) throw new Error(`"${call}" is not a call in this one`);
  const match = sport.play(before.match, call);
  return { competition: kept(c, nextJoust(c), match), bout: live(c, match) };
}
/** `playCall` for a joust. Give `move` the id of something `askable` offers to spend it on this pass. Save what comes back before showing `joust`. */
export function makeCall(c: Competition, call: Call, move?: string): { competition: Competition; joust: JoustMatch } {
  if (sportIn(c) !== 'joust') throw new Error('This is not a joust');
  const { competition, bout } = playCall(c, withAsk(call, move));
  return { competition, joust: bout.match as JoustMatch };
}
/** `playCall` for an odd contest. Save what comes back before showing `contest`. */
export function makeMove(c: Competition, move: Move): { competition: Competition; contest: Contest } {
  const { competition, bout } = playCall(c, move);
  return { competition, contest: bout.match as Contest };
}
/** `playCall` for the Popinjay. Save what comes back before showing `game`. */
export function makeShot(c: Competition, stand: Stand): { competition: Competition; game: Popinjay } {
  const { competition, bout } = playCall(c, stand);
  if (bout.sport !== 'popinjay') throw new Error('This is not a Popinjay');
  return { competition, game: bout.match.game };
}

function playOn(c: Competition, p: Pairing | null): Competition {
  const sport = sportOf(rowOf(c));
  let match = replay(c, p);
  while (!sport.result(match)) match = sport.play(match);
  return kept(c, p, match);
}
/** Let the next bout, or the rest of the one you are in, be ridden without you. In a `contest`, as far as your knight's next turn. */
export function rideNext(c: Competition): Competition {
  if (isOver(c)) return c;
  if (shapeOf(c)) return playOn(c, nextJoust(c));
  return kept(c, null, sportOf(rowOf(c)).play(replay(c, null)));
}
/** Ride everyone else's bouts until it is your turn, or it is over. */
export function skipToMine(c: Competition): Competition {
  let at = c;
  for (let next = nextJoust(at); next && !next.yours; next = nextJoust(at)) at = rideNext(at);
  return at;
}
/** Ride all of it without you. */
export function rideOut(c: Competition): Competition {
  if (!shapeOf(c)) return playOn(c, null);
  let at = c;
  while (!isOver(at)) at = rideNext(at);
  return at;
}

export function prizeFor(offer: Offer, place: number): Prize | null {
  return numbersOf(offer).prizes.find((p) => place <= p.place) ?? null;
}

/** Where everybody finished, yours or not, in no order. Holding a bridge only places whoever held it. */
export function placings(c: Competition): readonly Standing[] {
  if (!isOver(c)) throw new Error('This competition is still going');
  const sport = sportOf(rowOf(c));
  return sport.kind === 'field' ? sport.result(replay(c, null))!.places : shapeOf(c)!.places(drawOf(c), c.bouts);
}

interface Tally { places: readonly Standing[]; record: Record<string, JoustRecord>; xp: Record<string, number>; hurts: { knightId: string; weeks: number }[] }
/** Everybody in one bout. */
function fieldTally(c: Competition, { places, did, hurt }: FieldResult): Tally {
  const record: Tally['record'] = {}, xp: Tally['xp'] = {}, hurts: Tally['hurts'] = [];
  let mishap = 0;
  for (const id of c.mine) {
    const { turns, mishaps } = did[id]!, won = places.some((p) => p.id === id && p.place === 1);
    record[id] = { ridden: 0, won: 0, unhorsings: 0 };
    xp[id] = turns * T.contestXp.round + (won ? T.contestXp.won : 0);
    if (Array.from({ length: mishaps }, () => chance(branch(c.offer.seed, `mishap ${mishap++}`), hurt * legsHurt(find(c, id).legs))).some(Boolean)) hurts.push({ knightId: id, weeks: 1 });
  }
  return { places, record, xp, hurts };
}

function pairTally(c: Competition): Tally {
  const record: Tally['record'] = {}, xp: Tally['xp'] = {}, hurts: Tally['hurts'] = [], jousting = sportIn(c) === 'joust';
  for (const id of c.mine) {
    const rode = c.bouts.filter((b) => b.left === id || b.right === id), won = rode.filter((b) => b.winner === id);
    const unhorsings = won.filter((b) => b.fallen).length;
    record[id] = jousting ? { ridden: rode.length, won: won.length, unhorsings } : { ridden: 0, won: 0, unhorsings: 0 };
    xp[id] = rode.length * T.xp.ridden + won.length * T.xp.won + unhorsings * T.xp.unhorsing;
    let weeks = 0;
    c.bouts.forEach((b, i) => {
      if (b.fallen !== id) return;
      const dice = branch(c.offer.seed, `fall ${i}`);
      if (chance(dice, T.hurt.chance * legsHurt(find(c, id).legs))) weeks = Math.max(weeks, dice.int(...T.hurt.weeks));
    });
    if (weeks) hurts.push({ knightId: id, weeks });
  }
  return { places: shapeOf(c)!.places(drawOf(c), c.bouts), record, xp, hurts };
}

/** How everybody won their jousts. Somebody passing through is somebody else next time, so only people you will meet again are in here. */
function waysIn(c: Competition): Record<string, Ways> {
  const ways: Record<string, Ways> = {};
  for (const { winner, way } of c.bouts) if (way && !isPassing({ id: winner })) ways[winner] = addWays(ways[winner] ?? {}, { [way]: 1 });
  return ways;
}

/** The prize-giving. The same competition always gives the same result, so the house can check `id` and apply it once. */
export function settle(c: Competition): CompetitionResult {
  if (!isOver(c)) throw new Error('This competition is still going');
  const sport = sportOf(rowOf(c)), { places, record, xp, hurts } = sport.kind === 'field' ? fieldTally(c, sport.result(replay(c, null))!) : pairTally(c);
  const finishes = places.filter((s) => c.mine.includes(s.id)).sort((a, b) => a.place - b.place)
    .map(({ id, place }) => ({ knightId: id, place, for: prizeFor(c.offer, place)?.for ?? 'Went home early' }));
  // A house rides as one, so it is paid as one.
  const paid = (rowOf(c).asHouse ? finishes.slice(0, 1) : finishes).map((f) => prizeFor(c.offer, f.place));
  const total = (what: 'crowns' | 'renown'): number => paid.reduce((n, p) => n + (p?.[what] ?? 0), 0);
  return { id: c.offer.id, competition: c.offer.competition, week: c.offer.week, crowns: total('crowns'), renown: total('renown'), xp, hurts, record, ways: waysIn(c), finishes };
}

export interface Outlook {
  /** The chance that one of these knights finishes first. */
  win: number;
  /** What it brings in on average, after the fee. */
  crowns: number;
  renown: number;
  /** The chance that somebody comes home hurt. */
  hurt: number;
}
/** An honest guess before you enter: the same riders, over and over, with other dice than the real ones. */
export function outlook(competition: Competition, tries = 200): Outlook {
  const { offer, mine } = competition, { tent: _none, ...entered } = competition, fresh = { ...entered, bouts: [], calls: [] }, sum = { win: 0, crowns: 0, renown: 0, hurt: 0 };
  for (let i = 0; i < tries; i++) {
    const r = settle(rideOut({ ...fresh, offer: { ...offer, seed: branch(offer.seed, `outlook ${i}`).int(0, 0x7fffffff) } }));
    sum.win += r.finishes[0]!.place === 1 ? 1 : 0; sum.crowns += r.crowns; sum.renown += r.renown; sum.hurt += r.hurts.length ? 1 : 0;
  }
  const fee = numbersOf(offer).fee * mine.length;
  return { win: sum.win / tries, crowns: sum.crowns / tries - fee, renown: sum.renown / tries, hurt: sum.hurt / tries };
}
