// src/knights/game/brings.ts — what everybody on your land does for you, week by week: the families, and the old knights and old
// rivals who have a cottage instead of a wage. The numbers and the words are src/knights/families/brings.ts.
//
// Some of it happens here as a week ends. The rest is asked for where it is used: `helps(game, 'pike')` at the smith's, and so on.
// Either way it goes through `helps`, so a family in the barn, or one that is Grumbling, brings nothing at all.
import { HOUSES, type Figure, type HouseId } from '../../art/knights';
import { isHouseId } from '../../art/knights/palette';
import { isPlotId } from '../../art/knights/village/plots';
import { add, COAT_KIND, isHorse, ready, rollHorse, roomFor, type HorseSelf } from '../armoury';
import { BRINGS as B, BRINGS_WORDS as W, FAMILIES, FAMILY_WORDS, isFamilyId, type FamilyId } from '../families';
import { atHome, change, giveXp, knightIn, note, overallOf, SEASON, turnOf, type HouseKnight } from '../house';
import { WORDS as HOUSE_WORDS } from '../house/words';
import { HARVEST } from '../estate';
import { beside, groundOf, type PlotId } from '../land';
import { please } from '../liege';
import { WEIGHTS } from '../memory';
import { learns } from '../people';
import { diceFor } from '../quests/dice';
import { isPassing, tireBy, type Rival } from '../tourney';
import { familyOn, freePlots, homeOf, settlerIn } from './families';
import { ours, putOnRecord } from './memory';
import { moodOf } from './moods';
import { isOpen } from './opening';
import { yardOf } from './smith';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

/** Somebody too old to ride, with a cottage of their own. */
export interface OldHand {
  /** The id they rode under. */
  id: string;
  name: string; title: string;
  /** How good they were on the day they stopped, which is what they have to teach. */
  overall: number;
  /** The house they rode for, or null for one of yours. */
  from: HouseId | null;
  figure: Pick<Figure, 'look' | 'mount'>;
  plot: PlotId;
  /** The turn they moved in, or null while the plot is only being kept for them. */
  since: number | null;
}
/** Something somebody did for you, to look back at and to float over their roof the morning after. */
export interface Did { who: string; turn: number; text: string; /** A few words, or nothing if it isn't worth a cheer. */ pop?: string }
export interface BringsState {
  /** When anything that happens once a week or once a season last did, by what it is. */
  done: Readonly<Record<string, number>>;
  /** Whom the Vanes were told to drill, or null for whoever needs it most. */
  drill: string | null;
  /** Bess's foal, until it is in your stable. */
  foal: { horse: HorseSelf; born: number } | null;
  old: readonly OldHand[];
  /** A rival whose house has done with them, and who is asking about. */
  loose: (Omit<OldHand, 'plot' | 'since'> & { turn: number }) | null;
  /** Which of yours each rival has put on the ground, because they remember. */
  felled: Readonly<Record<string, readonly string[]>>;
  /** Newest last. */
  lately: readonly Did[];
}

const seasonAt = (turn: number): number => Math.ceil(turn / SEASON.weeks);
const set = (game: Game, change: Partial<BringsState>): Game => ({ ...game, brings: { ...game.brings, ...change } });
const news = (game: Game, text: string): Game => ({ ...game, house: note(game.house, { what: 'news', text }) });
/** Write it down against whoever did it, and put it in the week's paper too if it is worth reading there. */
const did = (game: Game, who: string, text: string, { pop, paper = true }: { pop?: string; paper?: boolean } = {}): Game =>
  set(paper ? news(game, text) : game, { lately: [...game.brings.lately, { who, turn: turnOf(game.house), text, ...(pop ? { pop } : {}) }] });
const mark = (game: Game, what: string): Game => set(game, { done: { ...game.brings.done, [what]: turnOf(game.house) } });
const thisWeek = (game: Game, what: string): boolean => game.brings.done[what] === turnOf(game.house);
const thisSeason = (game: Game, what: string): boolean => seasonAt(game.brings.done[what] ?? 0) === game.house.season;

// ── Who helps ──────────────────────────────────────────────────────────────

/** Whether they have a home here with a roof on it. */
export const livesHere = (game: Game, id: FamilyId): boolean => isOpen(game, 'court') && homeOf(game, id) !== null && (settlerIn(game, id)?.settled ?? 0) < turnOf(game.house);
/** Why they do nothing for you today, or null if they do. */
export function whyNoHelp(game: Game, id: FamilyId): string | null {
  if (!homeOf(game, id)) return W.noHome;
  if (!livesHere(game, id)) return W.building;
  return ['furious', 'grumbling'].includes(moodOf(game, id).word) ? W.unhappy : null;
}
/** Whether this family does what it does for you today. Ask it before anything a family brings. */
export const helps = (game: Game, id: FamilyId): boolean => livesHere(game, id) && whyNoHelp(game, id) === null;
/** Everybody on the two plots beside theirs. */
export const nextTo = (game: Game, id: FamilyId): FamilyId[] => { const home = homeOf(game, id); return home ? beside(home).flatMap((p) => familyOn(game, p) ?? []) : []; };
/** Whatever has been done for you lately by one of them, newest first. */
export const latelyFrom = (game: Game, who: string): Did[] => game.brings.lately.filter((d) => d.who === who).reverse();

// ── Asked for where it is used ─────────────────────────────────────────────

/** Whether Marta Pike can still take something this week. */
export const pikeIsFree = (game: Game): boolean => helps(game, 'pike') && !thisWeek(game, 'pike');
export const pikePrice = (crowns: number): number => Math.max(1, Math.floor(crowns * B.pike.price));
export const pikeDid = (game: Game, what: string): Game => did(mark(game, 'pike'), 'pike', W.pike(what), { pop: 'Mended' });
/** Weeks the smithy needs for a job of this many. */
export const smithyWeeks = (game: Game, weeks: number): number => (helps(game, 'brandt') ? Math.max(0, weeks - B.brandt.weeks) : weeks);
export const feastCost = (game: Game, crowns: number): number => (helps(game, 'mossop') ? Math.round(crowns * B.mossop.feast) : crowns);
/** Points of archery on the day, for an event with arrows in it. */
export const betterArrows = (game: Game, sport: string | undefined): number => (sport !== undefined && B.dunnock.sports.includes(sport) && helps(game, 'dunnock') ? B.dunnock.archery : 0);
/** Your tourney, as the Fennimores tell it. */
export const showRenown = (game: Game): number => (helps(game, 'fennimore') ? B.fennimore.renown : 0);
export const playedIt = (game: Game): Game => (showRenown(game) ? did(game, 'fennimore', W.fennimore(B.fennimore.renown), { pop: `+${B.fennimore.renown} renown` }) : game);
/** Whom Orla has called unfit, of these. She says so whether or not she is feeling helpful. */
export const calledUnfit = (game: Game, ids: readonly string[], isSpent: (id: string) => boolean): HouseKnight[] => (livesHere(game, 'quince') ? ids.filter(isSpent).flatMap((id) => knightIn(game.house, id) ?? []) : []);
/** They went anyway. */
export const ignoredHer = (game: Game, them: readonly HouseKnight[]): Game => them.reduce((g, k) => { const told = did(g, 'quince', W.quinceTold(k.name)); return { ...told, house: change(told.house, { renown: Math.max(B.quince.ignored, -told.house.renown) }, 'Orla Quince told you so') }; }, game);
/** Everybody from your land who stands at the front when you hold a tourney: whoever is Settled, or better. */
export const inTheCrowd = (game: Game): FamilyId[] => game.families.here.map((s) => s.id).filter((id) => livesHere(game, id) && ['settled', 'devoted'].includes(moodOf(game, id).word));

/** What the families beside them get from Widow Crabb's bees. */
export const beesHelp = (game: Game): readonly FamilyId[] => (helps(game, 'crabb') ? nextTo(game, 'crabb') : []);
/** Families who eat no grain in winter, because nobody asks. */
export const fedByRooks = (game: Game): readonly FamilyId[] => (helps(game, 'rook') ? ['rook', ...nextTo(game, 'rook')] : []);
/** Whether there is wool for grain, and mutton for a supper. */
export const hasMutton = (game: Game): boolean => helps(game, 'sallow');

/** Whom the Vanes would drill as this week ends: whoever you chose, or else the weakest at home who can still learn. */
export function drillsNow(game: Game): HouseKnight | null {
  if (!helps(game, 'vane') || game.house.owed) return null;
  const home = atHome(game.house).filter((k) => learns(k.age));
  return home.find((k) => k.id === game.brings.drill) ?? [...home].sort((a, b) => overallOf(a) - overallOf(b))[0] ?? null;
}
export const chooseDrill = (game: Game, id: string | null): Game => set(game, { drill: id !== null && knightIn(game.house, id) ? id : null });

// ── Old hands ──────────────────────────────────────────────────────────────

/** Who has a cottage here, or is having one kept for them, by plot. */
export const handOn = (game: Pick<Game, 'brings'>, plot: PlotId): OldHand | undefined => game.brings.old.find((o) => o.plot === plot);
/** Those who have moved in. */
export const oldHands = (game: Pick<Game, 'brings'>): OldHand[] => game.brings.old.filter((o) => o.since !== null);
const isBeginner = (k: HouseKnight): boolean => learns(k.age) && overallOf(k) <= B.hands.beginner;
/** Whom each of them would teach as this week ends. Nobody has two teachers. */
export function lessonsNow(game: Game): { hand: OldHand; pupil: HouseKnight | null }[] {
  const drilled = drillsNow(game)?.id, home = game.house.owed ? [] : atHome(game.house).filter((k) => isBeginner(k) && k.id !== drilled).sort((a, b) => overallOf(a) - overallOf(b)), taken = new Set<string>();
  return oldHands(game).map((hand) => { const pupil = home.find((k) => !taken.has(k.id) && overallOf(k) < hand.overall) ?? null; if (pupil) taken.add(pupil.id); return { hand, pupil }; });
}
/** One of yours will have this plot when they stop. */
export const keepFor = (game: Game, k: HouseKnight, plot: PlotId): Game =>
  (freePlots(game).includes(plot) ? set(game, { old: [...game.brings.old, { id: k.id, name: k.name, title: k.title, overall: overallOf(k), from: null, figure: { look: k.look, mount: k.mount }, plot, since: null }] }) : game);
/** The old rival moves in today, and whoever they used to put on the ground has something to say. */
export function takeInRival(game: Game, plot: PlotId): Game {
  const { loose, felled } = game.brings;
  if (!loose || !freePlots(game).includes(plot)) return game;
  const { turn: _, ...who } = loose, moved = did(set(game, { loose: null, old: [...game.brings.old, { ...who, plot, since: turnOf(game.house) }] }), who.id, W.hand.moved(who.name, FAMILY_WORDS.on(plot)));
  const sore = (felled[who.id] ?? []).filter((id) => knightIn(game.house, id));
  return sore.length ? putOnRecord(moved, [{ what: 'oldFoe', by: ours(moved), to: ours(moved, ...sore), about: who.name, weight: WEIGHTS.oldFoe }]) : moved;
}
/** Which of yours would mind. */
export const wouldMind = (game: Game, rival: string): string[] => (game.brings.felled[rival] ?? []).flatMap((id) => knightIn(game.house, id)?.name ?? []);
export const sendOnRival = (game: Game): Game => set(game, { loose: null });
/** A rival has hung up the lance. If your knights ever met them, they might come and ask. The one you met most does. */
export const atLooseEnds = (game: Game, { id, name, title, overall, house, look, mount }: Rival): Game =>
  (game.brings.loose || isPassing({ id }) ? game : set(game, { loose: { id, name, title, overall, from: house, figure: { look, mount }, turn: turnOf(game.house) } }));

// ── The week ───────────────────────────────────────────────────────────────

/** Before anybody trains: the wool goes to market. */
function toMarket(game: Game): Game {
  if (game.house.week !== B.sallow.week || !helps(game, 'sallow')) return game;
  const { sacks } = B.sallow;
  return did({ ...game, estate: { ...game.estate, store: game.estate.store + sacks } }, 'sallow', W.sallow(sacks), { pop: `+${sacks} sacks` });
}
function drills(start: Game): Game {
  let game = start;
  const k = drillsNow(start), lessons = lessonsNow(start);
  if (k) game = did({ ...game, house: giveXp(game.house, k.id, B.vane.xp, 'drilled by the Vanes', 'vanes') }, 'vane', W.vane(k.name), { paper: false, pop: `${k.name} drilled` });
  for (const { hand, pupil } of lessons) if (pupil) game = did({ ...game, house: giveXp(game.house, pupil.id, B.hands.xp, `taught by ${hand.name}`, `hand:${hand.id}`) }, hand.id, W.hand.by(pupil.name, hand.name), { paper: false, pop: `${pupil.name} taught` });
  return game;
}
/** Orla Quince's rounds, after the usual mending. She starts on nobody the week they are hurt, and does each once a season. */
function rounds(game: Game): Game {
  if (!helps(game, 'quince')) return game;
  const next = turnOf(game.house) + 1, fresh = new Set(game.house.diary.lines.filter((l) => l.what === 'hurt').map((l) => l.knightId));
  return Object.entries(game.house.hurt).filter(([id, fit]) => fit > next && !fresh.has(id) && !thisSeason(game, `quince:${id}`)).reduce((g, [id, fit]) => {
    const k = knightIn(g.house, id);
    if (!k) return g;
    const { [id]: _, ...others } = g.house.hurt, up = fit - B.quince.weeks <= next, house = { ...g.house, hurt: up ? others : { ...others, [id]: fit - B.quince.weeks } };
    return did(mark({ ...g, house: up ? note(house, { what: 'fit', knightId: id, text: HOUSE_WORDS.fit(k.name) }) : house }, `quince:${id}`), 'quince', W.quince(k.name), { pop: `${k.name} mended` });
  }, game);
}

/** Whether there is a stall free. */
export const roomForFoal = (game: Game): boolean => { const { has, most } = roomFor(game.armoury, 'horse', yardOf(game)); return has < most; };
/** The foal: born in the spring, and yours at the end of the season, or as soon as there is a stall. */
function foaling(game: Game, turn: number, last: boolean): Game {
  const { foal } = game.brings, helping = helps(game, 'harrow');
  if (foal && !settlerIn(game, 'harrow')) return did(set(game, { foal: null }), 'harrow', W.leftWith(foal.horse.name));
  if (!foal) {
    if (!helping || last || game.house.week < B.harrow.week || thisSeason(game, 'foal')) return game;
    const taken = game.armoury.things.flatMap((t) => t.horse?.name ?? []), horse = rollHorse(diceFor(game.house.seed, turn, 'brings:foal'), turn, taken);
    return did(mark(set(game, { foal: { horse, born: turn } }), 'foal'), 'harrow', W.born(horse.name, horse.coat), { pop: 'A foal!' });
  }
  if (!helping || (!last && seasonAt(foal.born) === game.house.season)) return game;
  if (!roomForFoal(game)) return thisSeason(game, 'noStall') ? game : did(mark(game, 'noStall'), 'harrow', W.noStall(foal.horse.name));
  // It has never been ridden, so its working life starts next week, all of it here.
  const { armoury } = add(game.armoury, { slot: 'horse', kind: COAT_KIND[foal.horse.coat], horse: { ...foal.horse, since: turn + 1 } });
  return did({ ...set(game, { foal: null }), armoury }, 'harrow', W.grown(foal.horse.name), { pop: `${foal.horse.name} is yours` });
}

/** The week of the season something happens in, a different one each season. */
const weekFor = (game: Game, what: string): number => 2 + Math.floor(diceFor(game.house.seed, game.house.season, `brings:when:${what}`).next() * (SEASON.weeks - 2));
/** What is a nuisance about them, which goes on however they feel. */
function nuisances(start: Game, turn: number, last: boolean): Game {
  let game = start;
  const { week, seed } = game.house, tire = (id: string, by: number): Game => ({ ...game, legs: { tiredness: { ...game.legs.tiredness, [id]: tireBy(game.legs.tiredness[id], by) } } });
  if (livesHere(game, 'mossop') && weekFor(game, 'mossop') === week) {
    const home = atHome(game.house), k = home.length ? diceFor(seed, turn, 'brings:mossop').pick(home) : null;
    if (k) { game = tire(k.id, B.mossop.slow); game = did(game, 'mossop', W.mossop(k.name)); }
  }
  if (livesHere(game, 'crabb') && weekFor(game, 'crabb') === week) {
    const about = game.armoury.things.filter(isHorse).filter((t) => ready(t, turn)), t = about.length ? diceFor(seed, turn, 'brings:crabb').pick(about) : null;
    if (t) game = did({ ...game, armoury: { ...game.armoury, things: game.armoury.things.map((o) => (o.id === t.id ? { ...t, horse: { ...t.horse, tired: tireBy(t.horse.tired, B.crabb.stung) } } : o)) } }, 'crabb', W.crabb(t.horse.name));
  }
  if (last && livesHere(game, 'rook')) game = did({ ...game, liege: please(game.liege, B.rook.deer).liege }, 'rook', W.deer);
  return game;
}

/** What the harvest and the winter owed to somebody, said when it is in the barn. The sacks themselves are counted in estate.ts. */
function broughtIn(start: Game, last: boolean): Game {
  let game = start;
  if (game.house.week === HARVEST.week) {
    if (helps(game, 'tull') && groundOf(homeOf(game, 'tull')!) === 'soil') game = did(game, 'tull', W.tull(B.tull.sacks), { pop: `+${B.tull.sacks} sacks` });
    const near = beesHelp(game);
    if (near.length) game = did(game, 'crabb', W.crabbHelped(near.map((id) => FAMILIES[id].name)), { pop: 'A better harvest' });
  }
  return last && fedByRooks(game).length ? did(game, 'rook', W.rook(fedByRooks(game).reduce((n, id) => n + FAMILIES[id].souls.length, 0)), { pop: 'Supper' }) : game;
}

/** Once everything else in the week has happened: the pie, the foal, what Cael hears, and who has moved in or out. */
function weekOver(start: Game, turn: number, last: boolean): Game {
  let game = start;
  if (helps(game, 'hobb')) {
    const { tiredness } = game.legs, k = atHome(game.house).filter((o) => tiredness[o.id]).sort((a, b) => tiredness[b.id]! - tiredness[a.id]!)[0];
    if (k) { const left = Math.max(0, tiredness[k.id]! - B.hobb.rest), { [k.id]: _, ...rest } = tiredness; game = did({ ...game, legs: { tiredness: left ? { ...rest, [k.id]: left } : rest } }, 'hobb', W.hobb(k.name), { paper: false, pop: `Pie for ${k.name}` }); }
  }
  game = nuisances(broughtIn(foaling(game, turn, last), last), turn, last);
  const cael = FAMILIES.reed.kin!;
  if (last && livesHere(game, 'reed') && knightIn(game.house, cael)) {
    const what = helps(game, 'reed') ? 'wellKept' : 'badlyKept';
    game = did(putOnRecord(game, [{ what, by: ours(game, 'reed'), to: ours(game, cael), weight: WEIGHTS[what] }]), 'reed', what === 'wellKept' ? W.reedGood : W.reedBad, what === 'wellKept' ? { pop: 'Cael is pleased' } : {});
  }
  return remembering(oldHandsWeek(game, turn), turn);
}
/** A knight who has stopped riding moves in. Anybody whose land has gone goes with it, and nothing is kept for a knight who left some other way. */
function oldHandsWeek(start: Game, turn: number): Game {
  return start.brings.old.reduce((game, o) => {
    const swap = (to: OldHand | null): Game => set(game, { old: game.brings.old.flatMap((h) => (h.id !== o.id ? [h] : to ? [to] : [])) });
    if (game.house.land.plots[o.plot].owner !== 'you') return o.since === null ? swap(null) : news(swap(null), W.hand.lost(o.name));
    if (o.since !== null || knightIn(game.house, o.id)) return game;
    const retired = game.house.diary.lines.some((l) => l.what === 'retired' && l.knightId === o.id);
    return retired ? did(swap({ ...o, since: turn }), o.id, W.hand.moved(o.name, FAMILY_WORDS.on(o.plot)), { pop: 'Home' }) : swap(null);
  }, start);
}
/** Who has been put on the ground by whom, and forgetting whatever nobody will ask about again. */
function remembering(game: Game, turn: number): Game {
  const { done, lately, loose, drill } = game.brings, felled: Record<string, readonly string[]> = { ...game.brings.felled };
  for (const c of game.competitions.ridden) for (const b of c.bouts) {
    const by = b.fallen === b.left ? b.right : b.left;
    if (b.fallen && c.mine.includes(b.fallen) && !c.mine.includes(by) && !isPassing({ id: by }) && !felled[by]?.includes(b.fallen)) felled[by] = [...(felled[by] ?? []), b.fallen];
  }
  const about = new Set([...game.houses.houses.flatMap((h) => h.riders.map((r) => r.id)), ...(loose ? [loose.id] : [])]), here = (id: string): boolean => !!knightIn(game.house, id);
  return set(game, {
    felled: Object.fromEntries(Object.entries(felled).flatMap(([id, who]) => { const left = who.filter(here); return about.has(id) && left.length ? [[id, left]] : []; })),
    done: Object.fromEntries(Object.entries(done).filter(([, t]) => seasonAt(t) === game.house.season)), lately: lately.filter((d) => turn - d.turn < B.lately),
    loose: loose && turn - loose.turn < B.hands.asks ? loose : null, drill: drill && here(drill) ? drill : null,
  });
}

/** What a building costs this week. The village keeps it, because its own rules know nothing about families. */
function cutTimber(game: Game): Game {
  const cut = helps(game, 'larch') ? B.larch.cost : undefined;
  if (game.village.cut === cut) return game;
  const { cut: _, ...village } = game.village;
  return { ...game, village: cut === undefined ? village : { ...village, cut } };
}

const isTurn = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 0;
const isHand = (v: unknown): boolean => isRecord(v) && ['id', 'name', 'title'].every((k) => typeof v[k] === 'string') && Number.isFinite(v.overall) && (v.from === null || isHouseId(v.from)) && isRecord(v.figure) && isRecord(v.figure.look) && isRecord(v.figure.mount);
const isFoal = (v: unknown): boolean => v === null || (isRecord(v) && isTurn(v.born) && isRecord(v.horse) && typeof v.horse.name === 'string' && String(v.horse.coat) in COAT_KIND && Number.isInteger(v.horse.since));
const isDid = (v: unknown): boolean => isRecord(v) && typeof v.who === 'string' && typeof v.text === 'string' && isTurn(v.turn) && (v.pop === undefined || typeof v.pop === 'string');

export const brings: System<Game, 'brings'> = {
  id: 'brings',
  fresh: () => ({ done: {}, drill: null, foal: null, old: [], loose: null, felled: {}, lately: [] }),
  check: (v) => (isRecord(v) ? firstProblem([isRecord(v.done) && Object.values(v.done).every(isTurn), 'nobody knows what has been done'], [v.drill === null || typeof v.drill === 'string', 'nobody knows who is being drilled'], [isFoal(v.foal), 'the foal makes no sense'],
    [Array.isArray(v.old) && v.old.every((o) => isHand(o) && isPlotId((o as OldHand).plot) && ((o as OldHand).since === null || isTurn((o as OldHand).since))), 'an old knight is missing something'], [v.loose === null || (isHand(v.loose) && isTurn((v.loose as { turn: unknown }).turn)), 'nobody knows who is asking'],
    [isRecord(v.felled) && Object.values(v.felled).every(Array.isArray), 'nobody remembers who fell off'], [Array.isArray(v.lately) && v.lately.every(isDid), 'nobody knows what happened lately']) : 'not an object'),
  steps: [
    { id: 'brings-market', when: 'village', run: toMarket }, { id: 'brings-drill', when: 'training', run: drills }, { id: 'brings-rounds', when: 'healing', run: rounds },
    { id: 'brings-over', when: 'season', run: (game, { turn, lastOfSeason }) => weekOver(game, turn, lastOfSeason) },
  ],
  morning: cutTimber,
};
/** Whose name to put over something they did. */
export const whoDid = (game: Game, who: string): string => (isFamilyId(who) ? FAMILY_WORDS.up(FAMILIES[who].name) : game.brings.old.find((o) => o.id === who)?.name ?? '');
export const rodeFor = ({ from }: Pick<OldHand, 'from'>): string => (from ? W.hand.rival(HOUSES[from].name) : W.hand.retired);
