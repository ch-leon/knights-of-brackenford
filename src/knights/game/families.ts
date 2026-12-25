// src/knights/game/families.ts — the families on your land: who comes to ask for work, who gets a plot, and where the rest go.
// They ask at the morning court (matters/families.ts). Who they are is src/knights/families/, and what they do all day is only
// for show, in src/knights/ui/daily.ts.
import type { HouseId } from '../../art/knights';
import { isPlotId } from '../../art/knights/village/plots';
import { AFFAIR_IDS, FAMILIES, FAMILIES_TUNING as T, FAMILY_IDS, FAMILY_WORDS, isFamilyId, type AffairId, type FamiliesState, type FamilyId, type GoneWhy, type Settler } from '../families';
import { knightIn, note, SEASON, turnOf } from '../house';
import { groundOf, plotsOf, type PlotId } from '../land';
import { WEIGHTS } from '../memory';
import { NEIGHBOURS } from '../neighbours';
import { diceFor } from '../quests/dice';
import { ours, putOnRecord } from './memory';
import { isOpen } from './opening';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

const seasonAt = (turn: number): number => Math.ceil(turn / SEASON.weeks);
const news = (game: Game, text: string): Game => ({ ...game, house: note(game.house, { what: 'news', text }) });
const set = (game: Game, change: Partial<FamiliesState>): Game => ({ ...game, families: { ...game.families, ...change } });

// ── Who is where ───────────────────────────────────────────────────────────

export const settlerIn = (game: Pick<Game, 'families'>, id: FamilyId): Settler | undefined => game.families.here.find((s) => s.id === id);
/** Where they live, or null while they are in the barn. Land that isn't yours any more is nobody's home. */
export const homeOf = (game: Pick<Game, 'families' | 'house'>, id: FamilyId): PlotId | null => { const plot = settlerIn(game, id)?.plot ?? null; return plot && game.house.land.plots[plot].owner === 'you' ? plot : null; };
export const familyOn = (game: Pick<Game, 'families' | 'house'>, plot: PlotId): FamilyId | null => game.families.here.find((s) => s.plot === plot && homeOf(game, s.id))?.id ?? null;
/** Your plots with nobody on them, and nobody they are being kept for, in the order you won them. */
export const freePlots = (game: Pick<Game, 'families' | 'house' | 'brings'>): PlotId[] => plotsOf(game.house.land, 'you').filter((p) => !familyOn(game, p) && !game.brings.old.some((o) => o.plot === p));
export const suits = (id: FamilyId, plot: PlotId): boolean => { const { ground } = FAMILIES[id]; return ground === 'any' || ground === groundOf(plot); };
/** Free plots this family could live on. */
export const plotsFor = (game: Pick<Game, 'families' | 'house' | 'brings'>, id: FamilyId): PlotId[] => freePlots(game).filter((p) => suits(id, p));

/** Whether they have worked a season out. From then on they can be given land. */
export const hasEarned = (game: Game, s: Settler): boolean => seasonAt(turnOf(game.house)) > seasonAt(s.since);
/** Everybody with a reason to come and ask for land, first come first. Somebody you asked to wait gives it a season, and then until there is land that would suit them. */
export const wantsLand = (game: Game): Settler[] =>
  game.families.here.filter((s) => !homeOf(game, s.id) && hasEarned(game, s) && (!s.waited || (seasonAt(turnOf(game.house)) > seasonAt(s.waited) && plotsFor(game, s.id).length > 0)));

// ── Who comes ──────────────────────────────────────────────────────────────

const metBefore = (game: Game, id: FamilyId): boolean => !!settlerIn(game, id) || game.families.gone.some((g) => g.id === id);
/** How many have come and asked this season. */
const askedThisSeason = ({ house, families: { here, gone } }: Game): number => [...here.filter((s) => s.id !== 'hobb'), ...gone].filter((s) => seasonAt(s.since) === house.season).length;
const canCome = (game: Game, id: FamilyId): boolean => { const { kin } = FAMILIES[id]; return id !== 'hobb' && !metBefore(game, id) && (!kin || !!knightIn(game.house, kin)); };
/** Somebody will be in trouble this winter, so a place is kept for them. */
const inTrouble = (game: Game): FamilyId | null => {
  const { house } = game, id = FAMILY_IDS.find((f) => FAMILIES[f].winter && canCome(game, f));
  return id && diceFor(house.seed, house.season, 'families:winter').next() < T.hardWinter ? id : null;
};

/** Whoever might come and ask for work this morning, or nobody. */
export function comesForWork(game: Game): FamilyId | null {
  const { house, families: { here, gone } } = game, turn = turnOf(house), first = here.length < 2 && !gone.length;
  if (!isOpen(game, 'court') || house.week < T.from || askedThisSeason(game) + (inTrouble(game) ? 1 : 0) >= T.aSeason) return null;
  if (!first && diceFor(house.seed, turn, 'families:comes').next() >= T.comes) return null;
  const free = freePlots(game), lives = (id: FamilyId | null): boolean => id !== null && !!settlerIn(game, id);
  const pool = FAMILY_IDS.filter((id) => canCome(game, id) && !FAMILIES[id].winter).map((id) => {
    const f = FAMILIES[id];
    return { id, weight: (free.some((p) => suits(id, p)) ? T.suits : 1) * (f.draw && game.village.buildings.some((b) => b.id === f.draw) ? T.draw : 1) * (lives(f.friend) ? T.friend : 1) * (lives(f.foe) ? T.foe : 1) };
  });
  // Who hears about you depends on what there is to hear, so two houses that started the same don't meet the same people.
  let left = diceFor(house.seed, turn, `families:who:${house.renown}`).next() * pool.reduce((n, p) => n + p.weight, 0);
  return pool.find((p) => (left -= p.weight) < 0)?.id ?? pool[pool.length - 1]?.id ?? null;
}
/** Whoever turns up in the snow this morning, or nobody. */
export const comesForShelter = (game: Game): FamilyId | null =>
  (isOpen(game, 'court') && T.snow.includes(game.house.week) && askedThisSeason(game) < T.aSeason ? inTrouble(game) : null);

// ── What you tell them ─────────────────────────────────────────────────────

/** The house that would take them in, and what to call whoever runs it. */
export function wouldTake(game: Game, id: FamilyId): { house: HouseId; lord: string } | null {
  const { taker } = FAMILIES[id], { neighbours } = game.neighbours;
  const at = taker === 'anybody' ? [...neighbours].sort((a, b) => (game.houses.books[b.house]?.purse ?? 0) - (game.houses.books[a.house]?.purse ?? 0))[0] : neighbours.find((n) => n.who === taker);
  if (!at) return null;
  // "Lady Marrowfat", as everybody but the Post calls her.
  const words = NEIGHBOURS[at.who].name.split(' ');
  return { house: at.house, lord: `${words[0]} ${words[words.length - 1]}` };
}

/** The families living here who like this one, and who can't stand them. They feel it if this one goes, so say so on any button that would do it. */
export const minds = (game: Pick<Game, 'families'>, id: FamilyId): { badly: FamilyId[]; gladly: FamilyId[] } => {
  const others = game.families.here.map((s) => s.id).filter((o) => o !== id);
  return { badly: others.filter((o) => FAMILIES[o].friend === id), gladly: others.filter((o) => FAMILIES[o].foe === id) };
};

/** Take them on for the season. They sleep in the barn. */
export function takeOnFamily(game: Game, id: FamilyId): Game {
  return metBefore(game, id) ? game : news(set(game, { here: [...game.families.here, { id, since: turnOf(game.house), plot: null }] }), FAMILY_WORDS.came(FAMILIES[id]));
}
/** Give them this plot, straight from the gate if they aren't here yet. The same game if they can't have it. */
export function settle(game: Game, id: FamilyId, plot: PlotId): Game {
  const now = turnOf(game.house), was = settlerIn(game, id) ?? { id, since: now, plot: null };
  if (homeOf(game, id) || !plotsFor(game, id).includes(plot) || game.families.gone.some((g) => g.id === id)) return game;
  const { waited: _, ...rest } = was, next: Settler = { ...rest, plot, settled: now };
  const home = news(set(game, { here: settlerIn(game, id) ? game.families.here.map((s) => (s === was ? next : s)) : [...game.families.here, next] }), FAMILY_WORDS.settled(FAMILIES[id], plot));
  return putOnRecord(home, [{ what: 'granted', by: ours(home), to: ours(home, id), about: 'askPlot', weight: T.land }]);
}
/** They go back to the barn until the season ends. */
export const askToWait = (game: Game, id: FamilyId): Game =>
  putOnRecord(set(game, { here: game.families.here.map((s) => (s.id === id ? { ...s, waited: turnOf(game.house) } : s)) }), [{ what: 'refused', by: ours(game), to: ours(game, id), about: 'askPlot', weight: T.wait }]);
/** Somebody who had gone comes home, to the barn. A season's work earns them land, as it did before. */
export function comeBack(game: Game, id: FamilyId): Game {
  if (settlerIn(game, id) || !game.families.gone.some((g) => g.id === id)) return game;
  return news(set(game, { here: [...game.families.here, { id, since: turnOf(game.house), plot: null }], gone: game.families.gone.filter((g) => g.id !== id) }), FAMILY_WORDS.back(FAMILIES[id]));
}
/** This has been settled at court, and may lead to something later. */
export const settleAffair = (game: Game, id: AffairId, next: string | null): Game => set(game, { told: { ...game.families.told, [id]: { turn: turnOf(game.house), next } } });
/** A friend has asked for them back, whatever you said. */
export const askedBack = (game: Game, id: FamilyId): Game => set(game, { askedBack: [...(game.families.askedBack ?? []).filter((o) => o !== id), id] });

/** They go, to whoever will have them. Whoever lives here and liked them, or didn't, remembers it. */
export function turnAway(game: Game, id: FamilyId, why: GoneWhy): Game {
  if (game.families.gone.some((g) => g.id === id)) return game;
  const now = turnOf(game.house), to = wouldTake(game, id), lived = !!settlerIn(game, id), { badly, gladly } = minds(game, id);
  const gone = news(set(game, { here: game.families.here.filter((s) => s.id !== id), gone: [...game.families.gone, { id, since: settlerIn(game, id)?.since ?? now, left: now, to: to?.house ?? null, why }] }), (why === 'unhappy' ? FAMILY_WORDS.unhappy : FAMILY_WORDS.left)(FAMILIES[id], to?.lord ?? null));
  const felt = (what: 'friendGone' | 'foeGone', who: readonly FamilyId[]): Parameters<typeof putOnRecord>[1] => (who.length ? [{ what, by: ours(game), to: ours(game, ...who), other: ours(game, id), ...(lived ? {} : { about: 'askWork' }), weight: lived ? WEIGHTS[what] : Math.sign(WEIGHTS[what]) * T.atGate }] : []);
  return putOnRecord(gone, [...felt('friendGone', badly), ...felt('foeGone', gladly)]);
}

// ── The week ───────────────────────────────────────────────────────────────

/** Anybody whose land you have lost goes back to the barn, and there is word of whoever left a few weeks ago. */
function weekOver(game: Game): Game {
  const turn = turnOf(game.house), out = game.families.here.filter((s) => s.plot && !homeOf(game, s.id));
  const back = out.length ? set(game, { here: game.families.here.map((s) => { if (!out.includes(s)) return s; const { settled: _, ...rest } = s; return { ...rest, plot: null }; }) }) : game;
  const told = out.reduce((g, s) => news(g, FAMILY_WORDS.landLost(FAMILIES[s.id])), back);
  return told.families.gone.filter((g) => turn - g.left === T.hear).reduce((g, { id }) => news(g, FAMILIES[id].heard), told);
}

const isTurn = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 1;
const maybe = (v: unknown): boolean => v === undefined || isTurn(v);
const isSettler = (s: unknown): boolean => isRecord(s) && isFamilyId(s.id) && isTurn(s.since) && (s.plot === null || isPlotId(s.plot)) && maybe(s.settled) && maybe(s.waited);
const isLeaver = (s: unknown): boolean => isRecord(s) && isFamilyId(s.id) && isTurn(s.since) && isTurn(s.left) && (s.to === null || typeof s.to === 'string') && typeof s.why === 'string';
const isTold = (v: unknown): boolean => v === undefined || (isRecord(v) && Object.entries(v).every(([id, t]) => (AFFAIR_IDS as readonly string[]).includes(id) && isRecord(t) && isTurn(t.turn) && (t.next === null || typeof t.next === 'string')));
const once = (all: readonly unknown[]): boolean => new Set(all).size === all.length;

export const families: System<Game, 'families'> = {
  id: 'families',
  fresh: () => ({ here: [{ id: 'hobb', since: 1, plot: 'hobb', settled: 1 }], gone: [] }),
  check: (v) => {
    if (!isRecord(v) || !Array.isArray(v.here) || !Array.isArray(v.gone)) return 'nobody knows who lives here';
    const { here, gone } = v as { here: Settler[]; gone: { id: string }[] };
    return firstProblem([here.every(isSettler), 'a family is missing something'], [gone.every(isLeaver), 'nobody knows where a family went'], [isTold(v.told), 'nobody knows what a family was told'], [v.askedBack === undefined || (Array.isArray(v.askedBack) && v.askedBack.every(isFamilyId)), 'nobody knows who was asked for'],
      [once([...here, ...gone].map((s) => s.id)), 'a family is in two places'], [once(here.flatMap((s) => (s.plot ? [s.plot] : []))), 'two families have one cottage']);
  },
  steps: [{ id: 'families', when: 'season', run: weekOver }],
};
