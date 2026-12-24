// src/knights/neighbours/neighbours.ts — who writes, when, and what your answer does. Pure: everything takes the
// game and gives back a new one.
//
// A feeling belongs to a house, and only your answers and your table (src/knights/feast/) move it. Results never do: beating or losing to a house only
// decides which letter it sends. What riders remember about each other is src/knights/rivals/'s business.
import type { HouseId } from '../../art/knights/palette';
import { change, knightIn, letGo, note, overallOf, turnOf, whereabouts, type HouseState, type WeekStep } from '../house';
import { branch, chance } from '../people/roll';
import { isPassing, rivalHouses, textOf, type Competition } from '../tourney';
import type { Rng } from '../../utils/rng';
import { LETTER_IDS, LETTERS, NEIGHBOUR_IDS, NEIGHBOURS, type LetterId, type NeighbourId } from './content';
import { FEELING_LIMITS, FEELINGS, LETTERS_TUNING as T } from './tuning';
import type { Answer, Details, Feeling, HasNeighbours, Letter, Meeting, Neighbour, NeighboursState, Occasion, Post } from './types';

export const letterOf = (id: LetterId): Letter => LETTERS[id];
export const nameOf = (who: NeighbourId): string => NEIGHBOURS[who].name;
export const neighbourAt = (s: NeighboursState, house: HouseId): Neighbour | undefined => s.neighbours.find((n) => n.house === house);

/** The word for a feeling: 3 is "friendly". */
export function feelingOf({ feeling }: Pick<Neighbour, 'feeling'>): Feeling {
  return [...FEELINGS].reverse().find((f) => feeling >= f.from)?.id ?? FEELINGS[0].id;
}

/** Put the day's names into a letter or an answer. */
export const fill = (text: string, details: Details): string => text.replace(/\{(\w+)\}/g, (whole, key: string) => details[key as keyof Details] ?? whole);

// ── Who could write ────────────────────────────────────────────────────────

interface Draft { id: LetterId; house: HouseId; details: Details; offer?: Post['offer'] }

/** Your best knight and a price, or null when there is nobody to spare. */
function bestOffer(h: HouseState, spoken: readonly string[]): { knightId: string; crowns: number; name: string } | null {
  const home = h.knights.filter((k) => whereabouts(h, k.id).at === 'home' && !spoken.includes(k.id));
  if (h.knights.length < T.offerKnights || !home.length) return null;
  const best = home.reduce((a, b) => (overallOf(b) > overallOf(a) ? b : a));
  return { knightId: best.id, crowns: Math.round((best.wage * T.offerWeeks) / 5) * 5, name: best.name };
}

function draftsFor(s: NeighboursState, h: HouseState, n: Neighbour, occasions: readonly Occasion[], turn: number, spoken: readonly string[], met?: Meeting): Draft[] {
  if (s.post.some((p) => p.house === n.house)) return [];
  return LETTER_IDS.flatMap((id): Draft[] => {
    const l = letterOf(id), last = s.past[id];
    if (l.from !== n.who || !occasions.includes(l.on) || (last && turn - last.turn < T.rest[l.on])) return [];
    if (l.after && typeof s.past[l.after as LetterId]?.answer !== 'number') return [];
    if (!l.offer) return [{ id, house: n.house, details: met ? { knight: met.knight, rider: met.rider, title: met.title } : {} }];
    const o = bestOffer(h, spoken);
    return o ? [{ id, house: n.house, details: { knight: o.name, price: String(o.crowns) }, offer: { knightId: o.knightId, crowns: o.crowns } }] : [];
  });
}

/** This week's letter, if there is one. A house you met this week goes first. */
function write(s: NeighboursState, h: HouseState, turn: number, spoken: readonly string[], rng: Rng): Draft | null {
  if (s.post.length >= T.most) return null;
  const after = s.met.flatMap((m) => { const n = neighbourAt(s, m.house); return n ? draftsFor(s, h, n, [m.youWon ? 'sulk' : 'gloat'], turn, spoken, m) : []; });
  if (after.length && chance(rng, T.chance.met)) return rng.pick(after);
  if (!chance(rng, T.chance.quiet)) return null;
  const others = s.neighbours.flatMap((n) => {
    const mood = feelingOf(n), strong = mood === 'feud' || mood === 'friend' ? draftsFor(s, h, n, [mood], turn, spoken) : [];
    return [...draftsFor(s, h, n, ['quiet'], turn, spoken), ...Array.from({ length: T.moodWeight }, () => strong).flat()];
  });
  return others.length ? rng.pick(others) : null;
}

const deliver = (s: NeighboursState, { id, house, details, offer }: Draft, turn: number): NeighboursState =>
  ({ ...s, post: [...s.post, { letter: id, house, turn, details, ...(offer ? { offer } : {}) }], past: { ...s.past, [id]: { turn, answer: null } } });

// ── Starting, and the week ─────────────────────────────────────────────────

/** Deal the seven neighbours out to the seven rival houses, with one letter already on the mat. The same house always gets the same ones. `turn` is when that letter is first seen, if the post starts later than the house. */
export function startNeighbours(h: HouseState, turn = turnOf(h)): NeighboursState {
  const rng = branch(h.seed, 'neighbours'), who = rng.shuffle(NEIGHBOUR_IDS);
  const s: NeighboursState = { neighbours: rivalHouses(h.seed, 1, h.colours).map(({ house }, i) => ({ house, who: who[i]!, feeling: 0 })), post: [], met: [], past: {} };
  const first = s.neighbours.flatMap((n) => draftsFor(s, h, n, ['quiet'], turn, [])).filter((d) => !d.offer);
  return deliver(s, rng.pick(first), turn);
}

/**
 * Tell the neighbours how a finished competition went. One meeting for each rival house your knights rode against:
 * whoever won more of those jousts, or the last of them if it was even. Hired strangers don't count, whatever they wear.
 */
export function hearResult(s: NeighboursState, c: Competition): NeighboursState {
  const met = new Map(s.met.map((m) => [m.house, m] as const)), title = textOf(c.offer).title;
  for (const { house } of s.neighbours) {
    const faced = c.bouts.flatMap((b) => {
      const mine = c.mine.find((id) => id === b.left || id === b.right), other = c.entrants.find((e) => e.id === (mine === b.left ? b.right : b.left));
      const me = c.entrants.find((e) => e.id === mine);
      return me && other && other.house === house && !isPassing(other) ? [{ house, youWon: b.winner === me.id, knight: me.name, rider: other.name, title }] : [];
    });
    if (!faced.length) continue;
    const won = faced.filter((f) => f.youWon).length * 2, last = faced[faced.length - 1]!;
    met.set(house, won === faced.length ? last : [...faced].reverse().find((f) => f.youWon === won > faced.length)!);
  }
  return { ...s, met: [...met.values()] };
}

const moved = (s: NeighboursState, house: HouseId, by: number): NeighboursState => ({
  ...s, neighbours: s.neighbours.map((n) => (n.house === house ? { ...n, feeling: Math.max(FEELING_LIMITS[0], Math.min(FEELING_LIMITS[1], n.feeling + by)) } : n)),
});

/** Something other than a letter has moved how a house feels, such as who it sat beside at your feast. Never a result. */
export const warm = moved;

/** The letters' week: the unanswered give up on you, and somebody may write. Hand it to `endWeek()`. Nobody offers to buy anybody in `spoken`, who are going anyway. */
export function neighboursStep<G extends HasNeighbours>(spoken: (game: G) => readonly string[] = () => []): WeekStep<G> {
  return { id: 'neighbours', when: 'season', run: (game, at) => {
    const next = at.turn + 1, stale = game.neighbours.post.filter((p) => p.turn + T.open <= next);
    let { house, neighbours: s } = game;
    for (const p of stale) {
      s = moved(s, p.house, T.silence);
      house = note(house, { what: 'news', text: `${nameOf(letterOf(p.letter).from)} has stopped waiting for your answer.` });
    }
    s = { ...s, post: s.post.filter((p) => !stale.includes(p)) };
    const draft = write(s, house, next, spoken(game), at.dice);
    if (draft) {
      s = deliver(s, draft, next);
      house = note(house, { what: 'news', text: `A letter has come from ${nameOf(letterOf(draft.id).from)}.` });
    }
    return { ...game, house, neighbours: { ...s, met: [] } };
  } };
}

/** Take back every offer for these knights: nobody pays for somebody who is going anyway. How anybody feels stays as it was. */
export function withdrawOffers(s: NeighboursState, ids: readonly string[]): NeighboursState {
  const post = s.post.filter((p) => !p.offer || !ids.includes(p.offer.knightId));
  return post.length === s.post.length ? s : { ...s, post };
}

// ── Answering ──────────────────────────────────────────────────────────────

/** What an answer moves in crowns, a sale included. */
export const crownsFor = (post: Post, a: Answer): number => (a.crowns ?? 0) + (a.sell ? post.offer?.crowns ?? 0 : 0);

/** Why you can't give this answer now, or null. */
export function cantAnswer(h: HouseState, post: Post, a: Answer): string | null {
  const cost = -(a.crowns ?? 0);
  if (cost > h.crowns) return `That costs ${cost} crowns and you have ${h.crowns}.`;
  if (!a.sell) return null;
  const k = post.offer && knightIn(h, post.offer.knightId);
  if (!k) return `${post.details.knight} doesn't live here any more.`;
  const gone = letGo(h, k.id);
  return gone.ok ? null : gone.message;
}

export type Answered<G> = { ok: true; game: G; then: string; was: Feeling; now: Feeling } | { ok: false; message: string };

export function answerLetter<G extends HasNeighbours>(game: G, letter: LetterId, choice: number): Answered<G> {
  const post = game.neighbours.post.find((p) => p.letter === letter), a = letterOf(letter).answers[choice];
  if (!post || !a) return { ok: false, message: 'There is no such letter to answer.' };
  const why = cantAnswer(game.house, post, a);
  if (why) return { ok: false, message: why };
  let house = game.house;
  if (a.sell) { const gone = letGo(house, post.offer!.knightId); if (gone.ok) house = gone.house; }
  const crowns = crownsFor(post, a), renown = a.renown ?? 0;
  if (crowns || renown) house = change(house, { crowns, renown }, `Your answer to ${nameOf(letterOf(letter).from)}`);
  const before = neighbourAt(game.neighbours, post.house)!, s = moved(game.neighbours, post.house, a.feeling);
  const neighbours = { ...s, post: s.post.filter((p) => p !== post), past: { ...s.past, [letter]: { turn: post.turn, answer: choice } } };
  return { ok: true, game: { ...game, house, neighbours }, then: fill(a.then, post.details), was: feelingOf(before), now: feelingOf(neighbourAt(s, post.house)!) };
}
