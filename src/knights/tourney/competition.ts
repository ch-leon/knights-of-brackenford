// src/knights/tourney/competition.ts — a competition from the entry desk to the prize-giving.
//
// Every step takes a competition and returns a new one. The joust being ridden is never stored: it is
// ridden again from its dice and your calls so far, so reloading can't change a pass you have called.
import type { HouseId } from '../../art/knights/palette';
import { ridePass, simulateJoust, startJoust, SIDES, type Call, type Jouster, type JoustMatch } from '../../match/joust';
import { branch, chance } from '../people/roll';
import { asJouster, barred, drawFor, fieldFor, type RivalHouse } from './field';
import { RUNNING, type Pairing } from './shapes';
import { outOfTheTent, pointless, squiresJob, wearOf } from './tent';
import { COMPETITION_NUMBERS, TOURNEY_TUNING as T } from './tuning';
import type { Bout, Competition, CompetitionResult, Entrant, JoustRecord, Offer, Prize, TentJob, Wear } from './types';

/** What the entry desk asks about the house. */
export interface Applicant { house: HouseId; crowns: number; renown: number }
export type Entry = { ok: true; fee: number; competition: Competition } | { ok: false; message: string };

/** Why these knights can't enter, or null if they can. Only offer knights who are at home, fit and not riding elsewhere this week. */
export function refusal(offer: Offer, who: Applicant, knights: readonly Pick<Entrant, 'id' | 'name' | 'order' | 'stats'>[]): string | null {
  const numbers = COMPETITION_NUMBERS[offer.competition], [fewest, most] = numbers.enter;
  if ((numbers.renown ?? 0) > who.renown) return `Your house needs ${numbers.renown} renown to be asked`;
  for (const k of knights) { const why = barred(numbers, k); if (why) return why; }
  if (new Set(knights.map((k) => k.id)).size < knights.length) return 'A knight can only enter once';
  if (knights.length < fewest) return fewest === 1 ? 'Choose a knight' : `Choose ${fewest} knights`;
  if (knights.length > most) return most === 1 ? 'Only one knight can enter' : `No more than ${most} knights can enter`;
  return knights.length * numbers.fee > who.crowns ? `It costs ${knights.length * numbers.fee} crowns to enter` : null;
}

export function enter(offer: Offer, who: Applicant, knights: readonly Entrant[], rivals: readonly RivalHouse[]): Entry {
  const message = refusal(offer, who, knights);
  if (message) return { ok: false, message };
  const { riders, fee } = COMPETITION_NUMBERS[offer.competition];
  const yours = knights.map((k) => ({ ...k, house: who.house })), others = fieldFor(offer, rivals, riders - yours.length, who.house);
  return { ok: true, fee: fee * yours.length, competition: { offer, entrants: drawFor(offer, yours, others), mine: yours.map((k) => k.id), bouts: [], calls: [] } };
}

const shapeOf = (c: Competition): (typeof RUNNING)['knockout'] => RUNNING[COMPETITION_NUMBERS[c.offer.competition].shape];
const drawOf = (c: Competition): string[] => c.entrants.map((e) => e.id);
const find = (c: Competition, id: string): Entrant => c.entrants.find((e) => e.id === id)!;

/** `yours` is a joust you make the calls in. Two of your own knights settle it between themselves. */
export interface NextJoust extends Pairing { yours: boolean }
/** The next joust, with your knight always on the left, or null once it is all over. */
export function nextJoust(c: Competition): NextJoust | null {
  const pair = shapeOf(c).next(drawOf(c), c.bouts);
  if (!pair) return null;
  const left = c.mine.includes(pair.left), right = c.mine.includes(pair.right);
  return right && !left ? { ...pair, left: pair.right, right: pair.left, yours: true } : { ...pair, yours: left !== right };
}
export const isOver = (c: Competition): boolean => nextJoust(c) === null;

/** What a rider has already spent today. Each bout carries the whole list, so the last one has it all. */
const usedBy = (c: Competition, id: string): readonly string[] => [...c.bouts].reverse().find((b) => b.used?.[id])?.used![id] ?? [];
function setupFor(c: Competition, p: Pairing): Parameters<typeof startJoust>[0] {
  const rider = (id: string): Jouster => outOfTheTent(c, p, asJouster(find(c, id), c.offer.week, usedBy(c, id)));
  return { seed: branch(c.offer.seed, `joust ${c.bouts.length}`).int(0, 0x7fffffff), left: rider(p.left), right: rider(p.right) };
}

function record(c: Competition, p: Pairing, m: JoustMatch): Competition {
  const verdict = m.verdict!, last = m.passes[m.passes.length - 1]!, id = (side: 'left' | 'right'): string => p[side];
  const bout: Bout = { label: p.label, left: p.left, right: p.right, winner: id(verdict.winner), by: verdict.by, score: m.score, fallen: last.fallen && id(last.fallen) };
  const used = SIDES.flatMap((side) => { const spent = m.condition[side].used; return spent?.length ? [[p[side], spent] as const] : []; });
  if (used.length) bout.used = Object.fromEntries(used);
  const worn = SIDES.flatMap((side) => { const { cracks, spurs } = m.condition[side]; return cracks || spurs ? [[p[side], { cracks, spurs }] as const] : []; });
  if (worn.length) bout.worn = Object.fromEntries(worn);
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
  if (!next?.yours || c.calls.length || !c.bouts.some((b) => b.left === next.left || b.right === next.left)) return null;
  const wear = wearOf(c, next.left), rivalWear = wearOf(c, next.right);
  return { knight: find(c, next.left), rival: find(c, next.right), label: next.label, wear, rivalWear, rivalJob: squiresJob(rivalWear), chosen: c.tent?.job ?? null, squire: squiresJob(wear) };
}
/** Spend the time on this. Save what comes back. If you never choose, the squire does the most pressing repair. */
export function chooseJob(c: Competition, job: TentJob): Competition {
  const tent = tentNow(c);
  if (!tent) throw new Error('There is no time for that now');
  const why = pointless(job, tent.wear);
  if (why) throw new Error(why);
  return { ...c, tent: { knight: tent.knight.id, job } };
}

/** The joust you are riding, as it stands. */
export function currentJoust(c: Competition): JoustMatch | null {
  const next = nextJoust(c);
  return next?.yours ? c.calls.reduce((m, left) => ridePass(m, { left }), startJoust(setupFor(c, next))) : null;
}

/** Make your call and ride the pass. Save what comes back before showing `joust`. */
export function makeCall(c: Competition, call: Call): { competition: Competition; joust: JoustMatch } {
  const before = currentJoust(c);
  if (!before) throw new Error('None of your knights is riding now');
  const joust = ridePass(before, { left: call });
  return { competition: joust.verdict ? record(c, nextJoust(c)!, joust) : { ...c, calls: [...c.calls, call] }, joust };
}

/** Let the next joust, or the rest of the one you are in, be ridden without you. */
export function rideNext(c: Competition): Competition {
  const next = nextJoust(c);
  if (!next) return c;
  return record(c, next, simulateJoust(setupFor(c, next), { left: c.calls }));
}
/** Ride everyone else's jousts until it is your turn, or it is over. */
export function skipToMine(c: Competition): Competition {
  let at = c;
  for (let next = nextJoust(at); next && !next.yours; next = nextJoust(at)) at = rideNext(at);
  return at;
}
/** Ride all of it without you. */
export function rideOut(c: Competition): Competition {
  let at = c;
  while (!isOver(at)) at = rideNext(at);
  return at;
}

export function prizeFor(offer: Offer, place: number): Prize | null {
  return COMPETITION_NUMBERS[offer.competition].prizes.find((p) => place <= p.place) ?? null;
}

/** The prize-giving. The same competition always gives the same result, so the house can check `id` and apply it once. */
export function settle(c: Competition): CompetitionResult {
  if (!isOver(c)) throw new Error('This competition is still going');
  const record: Record<string, JoustRecord> = {}, xp: Record<string, number> = {}, hurts: { knightId: string; weeks: number }[] = [];
  for (const id of c.mine) {
    const rode = c.bouts.filter((b) => b.left === id || b.right === id), won = rode.filter((b) => b.winner === id);
    const unhorsings = won.filter((b) => b.fallen).length;
    record[id] = { ridden: rode.length, won: won.length, unhorsings };
    xp[id] = rode.length * T.xp.ridden + won.length * T.xp.won + unhorsings * T.xp.unhorsing;
    let weeks = 0;
    c.bouts.forEach((b, i) => {
      if (b.fallen !== id) return;
      const dice = branch(c.offer.seed, `fall ${i}`);
      if (chance(dice, T.hurt.chance)) weeks = Math.max(weeks, dice.int(...T.hurt.weeks));
    });
    if (weeks) hurts.push({ knightId: id, weeks });
  }
  const finishes = shapeOf(c).places(drawOf(c), c.bouts).filter((s) => c.mine.includes(s.id)).sort((a, b) => a.place - b.place)
    .map(({ id, place }) => ({ knightId: id, place, for: prizeFor(c.offer, place)?.for ?? 'Went home early' }));
  // A house rides as one, so it is paid as one.
  const paid = (COMPETITION_NUMBERS[c.offer.competition].shape === 'house' ? finishes.slice(0, 1) : finishes).map((f) => prizeFor(c.offer, f.place));
  const total = (what: 'crowns' | 'renown'): number => paid.reduce((n, p) => n + (p?.[what] ?? 0), 0);
  return { id: c.offer.id, week: c.offer.week, crowns: total('crowns'), renown: total('renown'), xp, hurts, record, finishes };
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
  const fee = COMPETITION_NUMBERS[offer.competition].fee * mine.length;
  return { win: sum.win / tries, crowns: sum.crowns / tries - fee, renown: sum.renown / tries, hurt: sum.hurt / tries };
}
