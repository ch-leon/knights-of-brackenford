// src/knights/game/memory.ts — what the house game writes in the long memory: main events, wages, exhaustion, promises, wishes
// granted, and knights who go. Writing a fact is also the only thing that moves a knight's loyalty, so every change has a reason.
// The record itself, and how to ask it things, is src/knights/memory/. What each fact does to loyalty is src/knights/loyalty/.
import { isHouseId } from '../../art/knights';
import { feelingBetween } from '../bonds';
import { admirersOf, captainOf, lookUp, shared } from '../captain';
import { atHome, bonded, knightIn, letGo, note, SEASON, turnOf, type HouseKnight, type Line, type WeekStep } from '../house';
import { afterFacts, AMBITIONS, because, granted, LOYALTY, loyaltyWord, NEXT, TURNED, type AmbitionId } from '../loyalty';
import { MAIN_EVENTS, newMemory, record, tell, WEIGHTS, type Fact, type Party } from '../memory';
import { answerLetter, type Answered, type LetterId } from '../neighbours';
import { FAMILIES, FAMILY_IDS } from '../families';
import { EARNED_NAMES } from '../people';
import type { Competition, CompetitionResult, Offer } from '../tourney';
import { canEnter, finishedIn, onThisWeek, ratedFor, whyNot } from './competitions';
import { joinRivals, rivalsOf } from './houses';
import { heavy } from './legs';
import { brokenNews, brokenWord } from './promises';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

/** Your house, or these people in it. A family on your land goes in by its own id. */
export const ours = ({ house }: Game, ...people: string[]): Party => ({ house: house.colours, people });
const FAMILY_NAMES = FAMILY_IDS.map((id) => ({ id, name: FAMILIES[id].name }));
const say = (text: string, k: Pick<HouseKnight, 'name'>): string => text.split('{name}').join(k.name);

/**
 * Write these down, and let everybody they happened to feel it. Anything that ought to move a knight's loyalty goes through here:
 * give the fact a row in src/knights/loyalty/tuning.ts. `were` is the game with everybody still in it, for when one has just gone: whoever
 * looked up to them feels that too. Then whatever moved the captain, or somebody's hero, reaches whoever feels it with them.
 */
export function putOnRecord(game: Game, facts: readonly Omit<Fact, 'turn'>[], were: Game = game): Game {
  if (!facts.length) return game;
  const { house } = game, turn = turnOf(house), gone = were.house.knights.filter((k) => !knightIn(house, k.id));
  const missed = gone.flatMap((k): Omit<Fact, 'turn'>[] => {
    const left = admirersOf(k.id, were.house.knights).filter((o) => knightIn(house, o.id)).map((o) => o.id);
    return left.length ? [{ what: 'heroLeft', by: ours(game, k.id), to: ours(game, ...left), weight: WEIGHTS.heroLeft }] : [];
  });
  const move = (knights: readonly HouseKnight[], by: readonly Omit<Fact, 'turn'>[]): HouseKnight[] => {
    const dated = by.map((f) => ({ turn, ...f }));
    return knights.map((k) => { const loyalty = afterFacts(k.loyalty, k.id, dated, house.colours); return loyalty === k.loyalty ? k : { ...k, loyalty }; });
  };
  const first = [...facts, ...missed], mourning = house.knights.map((k) => (k.hero && gone.some((o) => o.id === k.hero!.id) ? { ...k, hero: { ...k.hero, gone: turn } } : k)), moved = move(mourning, first);
  const { knights: told, felt } = shared(moved, Object.fromEntries(moved.map((k, i) => [k.id, k.loyalty.now - house.knights[i]!.loyalty.now])));
  const then = felt.map(({ from, to, as, points }): Omit<Fact, 'turn'> => ({ what: 'felt', by: ours(game, from), to: ours(game, ...to), about: as, weight: Math.sign(points), points }));
  const knights = move(told, then), lines = knights.flatMap((k, i): Line[] => {
    const was = house.knights[i]!.loyalty.now, word = loyaltyWord(k.loyalty.now), text = TURNED[word];
    return text && k.loyalty.now < was && word !== loyaltyWord(was) ? [{ what: 'news', knightId: k.id, text: say(text, k) }] : [];
  });
  return { ...game, house: note({ ...house, knights }, ...lines), memory: record(game.memory, turn, [...first, ...then], [...FAMILY_NAMES, ...rivalsOf(game).flatMap((h) => h.riders), ...were.house.knights]) };
}

export interface Reason { text: string; points: number; /** It was about what they wanted most, so it counted twice. */ double: boolean }
/** Why this knight is as loyal as they are, whatever moved it most first. */
export const whyLoyal = (game: Game, k: HouseKnight): Reason[] => because(game.memory, k.id, k.loyalty, game.house.colours)
  .map(({ fact, points, double }) => ({ text: tell(game.memory, fact, game.house.colours, k.id), points, double }));

/** What this matters as a main event, or undefined if it isn't one. One held at your own place never is. */
const mainEvent = (o: Offer): (typeof MAIN_EVENTS)[Offer['competition']] => (o.hosted ? undefined : MAIN_EVENTS[o.competition]);

/** These knights were sent out Spent, whatever it was to. */
export const sentSpent = (game: Game, ids: readonly string[], about: string): Game =>
  (ids.length ? putOnRecord(game, [{ what: 'spent', by: ours(game), to: ours(game, ...ids), about, weight: WEIGHTS.spent }]) : game);

/** You gave this knight your word, and kept it or broke it. */
export const gaveWord = (game: Game, id: string, what: 'kept' | 'broke'): Game => putOnRecord(game, [{ what, by: ours(game), to: ours(game, id), weight: WEIGHTS[what] }]);

/** How your knights did at a main event, one fact each, and who was too tired to be at any. `finish` calls this once it has paid them. */
export function rememberResult(before: Game, { offer, entrants, mine }: Pick<Competition, 'offer' | 'entrants' | 'mine'>, { finishes }: Pick<CompetitionResult, 'finishes'>): Game {
  const main = mainEvent(offer), game = sentSpent(before, entrants.filter((e) => e.legs === 'spent' && mine.includes(e.id)).map((e) => e.id), offer.competition);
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
 * couldn't have entered. Knights who were hurt, away, tired, uninvited or riding in something else weren't left out, and nor was
 * anybody who isn't among the few best for it.
 */
const leftOut: WeekStep<Game> = {
  // The memory is first in SYSTEMS, so this comes before the village's takings or anybody coming home can change who could have gone.
  id: 'memory-left-out', when: 'village', run: (game) => onThisWeek(game).reduce((g, offer) => {
    const main = mainEvent(offer), { running } = g.competitions;
    if (!main) return g;
    const went = running?.offer.id === offer.id ? running.mine : finishedIn(g, offer.id)?.finishes.map((f) => f.knightId);
    if (!went && !canEnter({ ...g, competitions: { ...g.competitions, running: null } }, offer)) return g;
    const then = beforeThey(went ?? [], g), rode = new Set([...g.competitions.ridden, ...(running ? [running] : [])].flatMap((c) => c.mine));
    const could = atHome(then.house).filter(({ id }) => (went?.includes(id) || (!rode.has(id) && !heavy(g.legs, id).legs)) && whyNot(then, offer, id) === null);
    // On rested legs, or whoever has just ridden would look worse for it.
    const rested = { ...then, legs: { tiredness: {} } }, best = could.sort((a, b) => ratedFor(rested, offer, b) - ratedFor(rested, offer, a)).slice(0, LOYALTY.goodEnough).map((k) => k.id);
    const sat = best.filter((id) => !went?.includes(id) && atHome(g.house).some((k) => k.id === id));
    return sat.length ? putOnRecord(g, [{ what: 'leftOut', by: ours(g), to: ours(g, ...sat), ...(went ? { other: ours(g, ...went) } : {}), about: offer.competition, weight: main.leftOut }]) : g;
  }, game),
};

/** A week that ended with wages owing, for everybody who was owed them. */
const unpaid: WeekStep<Game> = {
  id: 'memory-unpaid', when: 'wages', run: (game) => (game.house.owed ? putOnRecord(game, [{ what: 'unpaid', by: ours(game), to: ours(game, ...game.house.knights.map((k) => k.id)), weight: WEIGHTS.unpaid }]) : game),
};

/** Everybody who has been here for all of a season, as it ends. */
const served: WeekStep<Game> = {
  id: 'memory-served', when: 'season', run: (game, { turn, lastOfSeason }) => {
    const stayed = lastOfSeason ? game.house.knights.filter((k) => k.joined <= turn - SEASON.weeks + 1).map((k) => k.id) : [];
    return stayed.length ? putOnRecord(game, [{ what: 'served', by: ours(game, ...stayed), to: ours(game), weight: WEIGHTS.served }]) : game;
  },
};

// ── What they want most ────────────────────────────────────────────────────

/** Things that are so or not so, whenever you look. Nobody can start to want one that is so already. */
const STANDING: Readonly<Partial<Record<AmbitionId, (game: Game, k: HouseKnight) => boolean>>> = {
  money: ({ house }, k) => house.knights.length > 1 && house.knights.every((o) => o === k || o.wage < k.wage),
  captaincy: ({ house }, k) => captainOf(house.knights) === k,
  name: (_, k) => EARNED_NAMES.some((n) => n.name === k.byname && k.namesAnswered?.includes(n.id)),
};
/** Things that happen, looked for as the week they happened in ends. */
const HAPPENS: Readonly<Partial<Record<AmbitionId, (game: Game, k: HouseKnight) => boolean>>> = {
  glory: ({ memory: m, house }, k) => m.facts.some((f) => f.turn === turnOf(house) && f.what === 'won' && f.about === 'grand' && f.by.people.includes(k.id)),
  company: ({ competitions: c, quests: q, house }, k) => [...c.ridden.map((r) => r.mine), ...q.out.map((e) => e.party.map((p) => p.id)), ...q.news.flatMap((n) => (n.kind === 'returned' ? [n.party.map((p) => p.id)] : []))]
    .some((went) => went.includes(k.id) && went.some((id) => { const o = knightIn(house, id); return o !== undefined && feelingBetween(k, o) === 'friends'; })),
};

/** Anybody who has got what they wanted says so, is yours a good deal more for it, and wants something else. */
const wishes: WeekStep<Game> = {
  id: 'memory-wishes', when: 'season', run: (start, { turn }) => start.house.knights.reduce((game, { id }) => {
    const k = knightIn(game.house, id)!, { wants } = k.loyalty;
    if (!(STANDING[wants] ?? HAPPENS[wants])?.(game, k)) return game;
    const told = putOnRecord(game, [{ what: 'wish', by: ours(game, id), to: ours(game), about: wants, weight: WEIGHTS.wish }]), now = knightIn(told.house, id)!;
    const loyalty = granted(now, told.house.seed, turn, (Object.keys(STANDING) as AmbitionId[]).filter((a) => STANDING[a]!(told, now)));
    const house = { ...told.house, knights: told.house.knights.map((o) => (o === now ? { ...now, loyalty } : o)) };
    return { ...told, house: note(house, { what: 'news', knightId: id, text: `${say(AMBITIONS[wants].got, k)} ${NEXT(AMBITIONS[loyalty.wants].short)}` }) };
  }, start),
};

/** Who looks up to whom, a week on. It changes nobody's loyalty by itself. */
const heroes: WeekStep<Game> = { id: 'memory-heroes', when: 'season', run: (game, { turn }) => ({ ...game, house: bonded(game.house, lookUp(game.house.knights, turn)) }) };

// ── Knights who go ─────────────────────────────────────────────────────────

/** Write down that a knight has gone, and that you had said they could stay, if you had. `were` is the game with them still in it. */
function wentAway(gone: Game, were: Game, id: string, fact: Omit<Fact, 'turn'>): Game {
  const k = knightIn(were.house, id), promised = k?.promise?.id === 'stay' ? k : null, next = putOnRecord(gone, [fact, ...(promised ? brokenWord(were, promised) : [])], were);
  return promised ? { ...next, house: note(next.house, { what: 'news', knightId: id, text: brokenNews(promised) }) } : next;
}

/** Send a knight on their way, and remember that you did. Screens use this, never `letGo`. */
export function sendAway(game: Game, id: string): { ok: true; game: Game } | { ok: false; message: string } {
  const gone = letGo(game.house, id);
  return gone.ok ? { ok: true, game: wentAway({ ...game, house: gone.house }, game, id, { what: 'letGo', by: ours(game), to: ours(game, id), weight: WEIGHTS.letGo }) } : gone;
}

/** Let a knight go after somebody they looked up to, because they asked to. They stay if they can't leave today. */
export function letFollow(game: Game, id: string, after: readonly string[]): Game {
  const gone = letGo(game.house, id), knight = knightIn(game.house, id);
  // They look for a house of their own, like anybody whose contract has run out (contracts.ts).
  return gone.ok && knight ? putOnRecord({ ...game, house: gone.house, contracts: { free: [...game.contracts.free, { knight, since: turnOf(game.house) }] } }, [{ what: 'followed', by: ours(game, id), to: ours(game, ...after), weight: WEIGHTS.followed }], game) : game;
}

/** Answer a neighbour's letter, and remember it if that sold them a knight. Screens use this, never `answerLetter`. */
export function answerPost(game: Game, letter: LetterId, choice: number): Answered<Game> {
  const post = game.neighbours.post.find((p) => p.letter === letter), done = answerLetter(game, letter, choice), id = post?.offer?.knightId, sold = id ? knightIn(game.house, id) : undefined;
  if (!done.ok || !post || !id || !sold || knightIn(done.game.house, id)) return done;
  // They really go there, and you will meet them again.
  return { ...done, game: wentAway(joinRivals(done.game, sold, post.house, post.offer!.crowns)?.game ?? done.game, game, id, { what: 'sold', by: ours(game), to: ours(game, id), other: { house: post.house, people: [] }, weight: WEIGHTS.sold }) };
}

const isParty = (p: unknown): boolean => isRecord(p) && isHouseId(p.house) && Array.isArray(p.people) && p.people.every((id) => typeof id === 'string');
// A kind this version doesn't know is left alone: it may be from a newer one.
const isFact = (f: unknown): boolean => isRecord(f) && typeof f.what === 'string' && Number.isInteger(f.turn) && (f.turn as number) >= 1 && isParty(f.by) && isParty(f.to)
  && (f.other === undefined || isParty(f.other)) && (f.points === undefined || Number.isInteger(f.points)) && (f.about === undefined || typeof f.about === 'string') && (f.knows === undefined || (Array.isArray(f.knows) && f.knows.every(isParty)))
  && Number.isInteger(f.weight) && f.weight !== 0 && Math.abs(f.weight as number) <= 3;

export const memory: System<Game, 'memory'> = {
  id: 'memory',
  fresh: newMemory,
  check: (v) => (isRecord(v) ? firstProblem([Array.isArray(v.facts) && v.facts.every(isFact), 'something remembered makes no sense'], [isRecord(v.names) && Object.values(v.names).every((n) => typeof n === 'string'), 'names have been forgotten']) : 'not an object'),
  steps: [leftOut, unpaid, served, wishes, heroes],
};
