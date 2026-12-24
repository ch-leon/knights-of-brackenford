// src/knights/game/memory.ts — what the house game writes in the long memory, and the only place it does: main events,
// wages, and knights who go. The record itself, and how to ask it things, is src/knights/memory/.
import { isHouseId } from '../../art/knights';
import { atHome, knightIn, letGo, turnOf, type WeekStep } from '../house';
import { MAIN_EVENTS, newMemory, record, WEIGHTS, type Fact, type Party } from '../memory';
import { answerLetter, type Answered, type LetterId } from '../neighbours';
import type { CompetitionResult, Offer } from '../tourney';
import { canEnter, finishedIn, onThisWeek, whyNot } from './competitions';
import { heavy } from './legs';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

/** Your house, or these people in it. */
export const ours = ({ house }: Game, ...people: string[]): Party => ({ house: house.colours, people });
/** Write these down. `were` is the game with everybody still in it, for when one of them has just gone. */
export const putOnRecord = (game: Game, facts: readonly Omit<Fact, 'turn'>[], were: Game = game): Game => ({ ...game, memory: record(game.memory, turnOf(game.house), facts, were.house.knights) });

/** What this matters as a main event, or undefined if it isn't one. One held at your own place never is. */
const mainEvent = (o: Offer): (typeof MAIN_EVENTS)[Offer['competition']] => (o.hosted ? undefined : MAIN_EVENTS[o.competition]);

/** How your knights did at a main event, one fact each. `finish` calls this as it pays them. */
export function rememberResult(game: Game, offer: Offer, { finishes }: Pick<CompetitionResult, 'finishes'>): Game {
  const main = mainEvent(offer);
  return main ? putOnRecord(game, finishes.map(({ knightId, place }) => {
    const what = place === 1 ? 'won' : 'lost';
    return { what, by: ours(game, knightId), to: ours(game), about: offer.competition, weight: main[what] };
  })) : game;
}

/** The house before these knights set off, because who has a place in the Grand Tourney depends on who was there to take it. */
function beforeThey(went: readonly string[], game: Game): Game {
  const without = <T>(from: Readonly<Record<string, T>>): Record<string, T> => Object.fromEntries(Object.entries(from).filter(([id]) => !went.includes(id)));
  return { ...game, house: { ...game.house, busy: without(game.house.busy), hurt: without(game.house.hurt) } };
}

/**
 * Whoever could have ridden in the main event and sat at home with nothing on. It counts when nobody was sent too, unless the house
 * couldn't have entered. Knights who were hurt, away, tired, uninvited or riding in something else weren't left out.
 */
const leftOut: WeekStep<Game> = {
  // The memory is first in SYSTEMS, so this comes before the village's takings or anybody coming home can change who could have gone.
  id: 'memory-left-out', when: 'village', run: (game) => onThisWeek(game).reduce((g, offer) => {
    const main = mainEvent(offer), { running } = g.competitions;
    if (!main) return g;
    const went = running?.offer.id === offer.id ? running.mine : finishedIn(g, offer.id)?.finishes.map((f) => f.knightId);
    if (!went && !canEnter({ ...g, competitions: { ...g.competitions, running: null } }, offer)) return g;
    const then = beforeThey(went ?? [], g), rode = new Set([...g.competitions.ridden, ...(running ? [running] : [])].flatMap((c) => c.mine));
    const sat = atHome(g.house).map((k) => k.id).filter((id) => !rode.has(id) && !heavy(g.legs, id).legs && whyNot(then, offer, id) === null);
    return sat.length ? putOnRecord(g, [{ what: 'leftOut', by: ours(g), to: ours(g, ...sat), ...(went ? { other: ours(g, ...went) } : {}), about: offer.competition, weight: main.leftOut }]) : g;
  }, game),
};

/** A week that ended with wages owing, for everybody who was owed them. */
const unpaid: WeekStep<Game> = {
  id: 'memory-unpaid', when: 'wages', run: (game) => (game.house.owed ? putOnRecord(game, [{ what: 'unpaid', by: ours(game), to: ours(game, ...game.house.knights.map((k) => k.id)), weight: WEIGHTS.unpaid }]) : game),
};

/** Send a knight on their way, and remember that you did. Screens use this, never `letGo`. */
export function sendAway(game: Game, id: string): { ok: true; game: Game } | { ok: false; message: string } {
  const gone = letGo(game.house, id);
  return gone.ok ? { ok: true, game: putOnRecord({ ...game, house: gone.house }, [{ what: 'letGo', by: ours(game), to: ours(game, id), weight: WEIGHTS.letGo }], game) } : gone;
}

/** Answer a neighbour's letter, and remember it if that sold them a knight. Screens use this, never `answerLetter`. */
export function answerPost(game: Game, letter: LetterId, choice: number): Answered<Game> {
  const post = game.neighbours.post.find((p) => p.letter === letter), done = answerLetter(game, letter, choice), id = post?.offer?.knightId;
  if (!done.ok || !post || !id || knightIn(done.game.house, id)) return done;
  return { ...done, game: putOnRecord(done.game, [{ what: 'sold', by: ours(game), to: ours(game, id), other: { house: post.house, people: [] }, weight: WEIGHTS.sold }], game) };
}

const isParty = (p: unknown): boolean => isRecord(p) && isHouseId(p.house) && Array.isArray(p.people) && p.people.every((id) => typeof id === 'string');
// A kind this version doesn't know is left alone: it may be from a newer one.
const isFact = (f: unknown): boolean => isRecord(f) && typeof f.what === 'string' && Number.isInteger(f.turn) && (f.turn as number) >= 1 && isParty(f.by) && isParty(f.to)
  && (f.other === undefined || isParty(f.other)) && (f.about === undefined || typeof f.about === 'string') && (f.knows === undefined || (Array.isArray(f.knows) && f.knows.every(isParty)))
  && Number.isInteger(f.weight) && f.weight !== 0 && Math.abs(f.weight as number) <= 3;

export const memory: System<Game, 'memory'> = {
  id: 'memory',
  fresh: newMemory,
  check: (v) => (isRecord(v) ? firstProblem([Array.isArray(v.facts) && v.facts.every(isFact), 'something remembered makes no sense'], [isRecord(v.names) && Object.values(v.names).every((n) => typeof n === 'string'), 'names have been forgotten']) : 'not an object'),
  steps: [leftOut, unpaid],
};
