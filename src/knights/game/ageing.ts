// src/knights/game/ageing.ts — birthdays in the house game, yours and the rivals' alike: every season makes everybody a
// year older, and those who have had enough say so a whole season before they go. What a year does to somebody is in src/knights/people/ageing.ts.
import { HOUSES, STAT_IDS, STAT_NAMES } from '../../art/knights';
import { knightIn, note, overallOf, retire, SEASON, turnOf, type HouseKnight, type Line, type Moment } from '../house';
import { newSeason } from '../houses';
import { AGEING, birthday, hasHadEnough, yearsOf } from '../people';
import { diceFor } from '../quests/dice';
import { HAT_NAMES, recordOf } from '../rivals';
import type { Rival } from '../tourney';
import { atLooseEnds } from './brings';
import { farewell } from './houses';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

export interface AgeingState {
  /** Everybody who has said they will retire, by id, and the turn that ends their last season. */
  notices: Readonly<Record<string, number>>;
  /** The best anybody who has begun to fade was ever rated, by id. */
  best: Readonly<Record<string, number>>;
}

type Known = Pick<Game, 'ageing'>;
/** Whether this is their last season, yours or a rival. */
export const retiring = ({ ageing }: Known, id: string): boolean => id in ageing.notices;
/** Your knights who said so as the last week ended, for anybody who wants to talk about it. */
export const saidSo = (game: Game): HouseKnight[] => game.house.knights.filter((k) => game.ageing.notices[k.id] === turnOf(game.house) - 1 + SEASON.weeks);

const SAY = {
  notice: (name: string): string => `${name} means to retire when next season is over`,
  holding: (name: string): string => `${name} is ${AGEING.holds} now, and as good as training will ever make them.`,
  faded: (name: string, age: number, lost: string): string => `${name} is ${age}, and feels it: ${lost}.`,
  rivalNotice: (title: string, house: string): string => `${title} of ${house} has one more season in the saddle, and has told everybody.`,
  swapped: (title: string, house: string, name: string, age: number): string => `${title} of ${house} has retired. ${name}, who is ${age}, has the horse now.`,
  retired: (title: string, house: string): string => `${title} of ${house} has retired. Nobody has the horse yet.`,
  hatHome: (hat: string, name: string, rival: string): string => `${rival} has retired, and sent back ${hat} won from ${name}.`,
};

/** Your knights whose last season is over go, if they are free to. Those who can't go yet do as soon as they can. */
function leave(game: Game, turn: number): Game {
  const due = game.house.knights.filter((k) => (game.ageing.notices[k.id] ?? Infinity) <= turn);
  return due.length ? { ...game, house: due.reduce((h, k) => retire(h, k.id), game.house) } : game;
}

/** A year on for everybody: the rivals who are going are replaced, and whoever has had enough gives a season's notice. */
function newYear(game: Game, { turn }: Moment): Game {
  const { seed } = game.house, dice = (what: string) => (id: string) => diceFor(seed, turn, `${what}:${id}`), birthdays = dice('birthday'), enough = dice('retire');
  const lines: Line[] = [], notices: Record<string, number> = { ...game.ageing.notices }, best: Record<string, number> = { ...game.ageing.best };
  /** Remember how good they were, and hear whether this season is to be their last. */
  const asks = (id: string, age: number | undefined, was: number, now: number): boolean => {
    if (yearsOf(age) === 'fading') best[id] = Math.max(best[id] ?? 0, was, now);
    if (id in notices || !hasHadEnough({ ...(age === undefined ? {} : { age }), overall: now, best: best[id] ?? now }, enough(id))) return false;
    notices[id] = turn + SEASON.weeks;
    return true;
  };

  const knights = game.house.knights.map((k): HouseKnight => {
    const { who, lost } = birthday(k, birthdays(k.id)), gone = STAT_IDS.filter((s) => lost[s]).map((s) => `${STAT_NAMES[s]} −${lost[s]}`);
    if (who.age === AGEING.holds) lines.push({ what: 'news', knightId: k.id, text: SAY.holding(k.name) });
    if (gone.length) lines.push({ what: 'news', knightId: k.id, text: SAY.faded(k.name, who.age!, gone.join(', ')) });
    if (asks(k.id, who.age, overallOf(k), overallOf(who))) lines.push({ what: 'retiring', knightId: k.id, text: SAY.notice(k.name) });
    return who;
  });

  // Whoever is under the Masked Stranger's mask can't retire until somebody has had it off them.
  const before = game.houses.houses.flatMap((h) => h.riders), going = before.filter((r) => (notices[r.id] ?? Infinity) <= turn && r.id !== game.stranger.who).map((r) => r.id);
  const { state: houses, swaps } = newSeason(game.houses, seed, going, [...knights, ...game.house.waiting].map((k) => k.name), birthdays), met = (r: Rival): boolean => recordOf(game.rivals, r.id).met > 0;
  let left = game;
  // Whoever you met most speaks first, because only one of them will come asking for a cottage.
  for (const { gone, came } of [...swaps].sort((a, b) => recordOf(game.rivals, b.gone.id).met - recordOf(game.rivals, a.gone.id).met)) {
    const { name } = HOUSES[gone.house];
    if (met(gone)) lines.push({ what: 'news', text: came ? SAY.swapped(gone.title, name, came.title, came.age) : SAY.retired(gone.title, name) });
    if (met(gone)) left = atLooseEnds(left, gone);
    const done = farewell(left, [gone]);
    for (const { hat, owner } of done.back) { const k = knightIn(game.house, owner); if (k) lines.push({ what: 'news', knightId: owner, text: SAY.hatHome(HAT_NAMES[hat.headgear], k.name, gone.name) }); }
    left = done.game;
  }
  const was = new Map(before.map((r) => [r.id, r.overall]));
  for (const r of houses.houses.flatMap((h) => h.riders)) {
    // Somebody who has only just come has had no birthday here.
    if (was.has(r.id) && asks(r.id, r.age, was.get(r.id)!, r.overall) && met(r)) lines.push({ what: 'news', text: SAY.rivalNotice(r.title, HOUSES[r.house].name) });
  }
  return { ...left, house: note({ ...game.house, knights }, ...lines), houses, ageing: { notices, best } };
}

/** Forget everybody who is no longer about. */
function tidy(game: Game): Game {
  const { notices, best } = game.ageing, here = new Set([...game.house.knights, ...game.houses.houses.flatMap((h) => h.riders)].map((k) => k.id));
  if ([notices, best].every((of) => Object.keys(of).every((id) => here.has(id)))) return game;
  const only = (of: Readonly<Record<string, number>>): Record<string, number> => Object.fromEntries(Object.entries(of).filter(([id]) => here.has(id)));
  return { ...game, ageing: { notices: only(notices), best: only(best) } };
}

const isCounts = (v: unknown): boolean => isRecord(v) && Object.values(v).every((n) => Number.isInteger(n) && (n as number) >= 0);

export const ageing: System<Game, 'ageing'> = {
  id: 'ageing',
  // An older save starts with nobody going, so everybody in it has at least a season left.
  fresh: () => ({ notices: {}, best: {} }),
  check: (v) => (isRecord(v) ? firstProblem([isCounts(v.notices), 'nobody knows who is retiring'], [isCounts(v.best), 'the good old days are not a number']) : 'not an object'),
  steps: [{ id: 'ageing', when: 'season', run: (game, at) => { const left = leave(game, at.turn); return tidy(at.lastOfSeason ? newYear(left, at) : left); } }],
};
