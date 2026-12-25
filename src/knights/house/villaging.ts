// src/knights/house/villaging.ts — where the village meets the house. The house holds the only purse and the
// only stats. A Town is everything else about the village, so the two can never disagree: each time the
// village moves, it is lent the house's crowns and knights, and what they earn goes straight back.
//
// One village day is one house week. A knight's week at home is worth TRAINING.week experience whether they
// are watched or not, give or take their traits: lessons in the yards come out of it, and choose the stat. A town with yards side by
// side can teach more than that, up to VILLAGE.lessonsPerDay.
import { STAT_IDS, type StatId } from '../../art/knights/roster';
import { building, BUILDING_IDS, type BuildingId } from '../../art/knights/village/catalogue';
import {
  advance, costOf, DAY, headTo, move, newVillage, place, planOf, refundFor, refusalWords, remove, VILLAGE,
  type Check, type Land, type Resident, type Stats, type Village, type VillageEvent,
} from '../village';
import { reachOf } from '../people';
import { trainingRate } from './habits';
import { atHome, change, giveStat, knightIn, spend } from './house';
import { TRAINING } from './tuning';
import type { HouseState } from './types';
import type { HasHouse, WeekStep } from './week';
import { WORDS } from './words';

/** Someone's place in the village: where they are and how tired. Who they are is the house's business. */
export type Lodger = Pick<Resident, 'id' | 'x' | 'y' | 'energy' | 'doing' | 'last'>;
/** The village as the house keeps and saves it: plain data, with no crowns and no stats in it. */
export interface Town extends Omit<Village, 'coins' | 'residents'> {
  residents: readonly Lodger[];
  /** Lessons towards each knight's next points. Kept while they are hurt or away. */
  practice: Readonly<Record<string, Partial<Stats>>>;
}
export interface HasTown extends HasHouse { village: Town }

/** Experience in one lesson. */
export const LESSON_XP = TRAINING.perPoint / VILLAGE.lessonsPerPoint;
const lastStep = DAY - 1;

/** The house, as the village needs to see it. Everyone at home is out and about; the hurt and the busy are not. */
export function villageOf({ house, village }: HasTown): Village {
  const { residents, practice, ...town } = village, gate = planOf(village).doors.get(village.buildings.find((b) => b.id === 'keep')?.uid ?? -1);
  return {
    ...town, coins: house.crowns, today: { ...town.today },
    residents: atHome(house).map((k, i): Resident => {
      const here = residents.find((r) => r.id === k.id);
      // Anyone new, mended or back from the road sets out from the keep, one after another.
      const at: Lodger = here ? { ...here, doing: here.doing.kind === 'walk' ? { ...here.doing, route: [...here.doing.route] } : { ...here.doing } }
        : { id: k.id, x: gate?.x ?? 0, y: gate?.y ?? 0, energy: VILLAGE.homeEnergy, doing: { kind: 'idle', left: 1 + i * VILLAGE.ticksPerSecond }, last: null };
      return {
        ...at, stats: { ...k.stats }, ceilings: reachOf(k), practice: { ...practice[k.id] }, lessons: (house.taught?.[k.id] ?? 0) / LESSON_XP,
        // Nobody trains while they are owed wages, or in a week they slept through. They will still work, which helps pay them.
        pace: house.owed > 0 ? 0 : trainingRate(house, k.id),
      };
    }),
  };
}

/** Put the village away again, leaving out what belongs to the house. */
function townOf(house: HouseState, v: Village, before: Town['practice']): Town {
  const { coins: _, residents, ...town } = v, practice: Record<string, Partial<Stats>> = {};
  for (const [id, p] of Object.entries(before)) if (knightIn(house, id)) practice[id] = p;
  for (const r of residents) if (Object.keys(r.practice).length) practice[r.id] = r.practice;
  return { ...town, practice, residents: residents.map(({ id, x, y, energy, doing, last }) => ({ id, x, y, energy, doing, last })) };
}

export interface NewTown { land: Land; buildings: readonly { id: BuildingId; gx: number; gy: number }[]; /** The house's own, if not given. */ seed?: number }
export function openTown(house: HouseState, { land, buildings, seed = house.seed }: NewTown): Town {
  return townOf(house, newVillage({ land, buildings, seed, residents: atHome(house) }), {});
}

// ── Time ───────────────────────────────────────────────────────────────────

/** Crowns the village earned. A week of small change makes one line in the diary, not forty. */
function earn(h: HouseState, crowns: number, text: string): HouseState {
  const next = change(h, { crowns }, text), at = h.diary.lines.findIndex((l) => l.what === 'crowns' && l.text === text);
  if (at < 0) return next;
  const lines = h.diary.lines.map((l, i) => (i === at ? { ...l, crowns: (l.crowns ?? 0) + crowns } : l));
  return { ...next, diary: { ...next.diary, lines } };
}

function run<G extends HasTown>(game: G, ticks: number): { game: G; events: VillageEvent[] } {
  const v = villageOf(game), events = advance(v, ticks);
  let { house } = game, taught = house.taught ?? {};
  for (const e of events) {
    if (e.kind === 'dawn') house = earn(house, e.coins, WORDS.keep);
    if (e.kind !== 'leave') continue;
    const { coins, stats, lessons } = e.gains;
    if (coins) house = earn(house, coins, WORDS.village);
    if (lessons) taught = { ...taught, [e.resident]: Object.values(lessons).reduce((n, l) => n + l * LESSON_XP, taught[e.resident] ?? 0) };
    if (!stats) continue;
    const yard = building(v.buildings.find((b) => b.uid === e.building)!.id).name.toLowerCase();
    for (const [s, n] of Object.entries(stats) as [StatId, number][]) house = giveStat(house, e.resident, s, n, yard);
  }
  if (taught !== house.taught && Object.keys(taught).length) house = { ...house, taught };
  return { game: { ...game, house, village: townOf(house, v, game.village.practice) }, events };
}

/** How much of the week the village has shown, from 0 to 1. */
export const weekPart = ({ village }: Pick<HasTown, 'village'>): number => (village.tick % DAY) / lastStep;

/** Let the village live for a while: ten steps are a second at 1×. It waits at the end of the week, when `over` is true, until endWeek(). */
export function passTime<G extends HasTown>(game: G, ticks: number): { game: G; events: VillageEvent[]; over: boolean } {
  const left = lastStep - (game.village.tick % DAY), steps = Math.max(0, Math.min(Math.floor(ticks), left));
  return { ...(steps ? run(game, steps) : { game, events: [] }), over: steps === left };
}

/** The village's part of the week: whatever is left of its day, then the keep pays. Watching all of it, some or none comes to the same. */
export function villageStep<G extends HasTown>(): WeekStep<G> {
  return { id: 'village', when: 'village', run: (game) => run(game, DAY - (game.village.tick % DAY)).game };
}

/** Walk a knight straight to a building. The game comes back as it was if they can't go. */
export function sendTo<G extends HasTown>(game: G, knightId: string, uid: number): G {
  const v = villageOf(game);
  return headTo(v, knightId, uid) ? { ...game, village: townOf(game.house, v, game.village.practice) } : game;
}

// ── Building ───────────────────────────────────────────────────────────────

export type Built<G> = { ok: true; game: G; /** The building. */ uid: number } | { ok: false; message: string; check: Check };

/** Try something on the village, then settle up with the house. */
function works<G extends HasTown>(game: G, act: (v: Village) => Check & { uid?: number }, uid: number, pay: (h: HouseState) => HouseState): Built<G> {
  const v = villageOf(game), check = act(v);
  if (!check.ok) return { ok: false, message: refusalWords(v, check), check };
  const house = pay(game.house);
  return { ok: true, uid, game: { ...game, house, village: townOf(house, v, game.village.practice) } };
}

export function buildAt<G extends HasTown>(game: G, id: BuildingId, gx: number, gy: number): Built<G> {
  return works(game, (v) => place(v, id, gx, gy), game.village.nextUid, (h) => { const paid = spend(h, costOf(game.village, id), building(id).name); return paid.ok ? paid.house : h; });
}

export function moveBuilding<G extends HasTown>(game: G, uid: number, gx: number, gy: number): Built<G> {
  return works(game, (v) => move(v, uid, gx, gy), uid, (h) => h);
}

export function takeDown<G extends HasTown>(game: G, uid: number): Built<G> {
  const p = game.village.buildings.find((b) => b.uid === uid);
  return works(game, (v) => remove(v, uid), uid, (h) => (p ? change(h, { crowns: refundFor(p.id) }, WORDS.sold(building(p.id).name.toLowerCase())) : h));
}

// ── Saving ─────────────────────────────────────────────────────────────────

type Loose = Record<string, unknown>;
const isObject = (v: unknown): v is Loose => v !== null && typeof v === 'object' && !Array.isArray(v);
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const isCell = (v: unknown): boolean => isObject(v) && Number.isFinite(v['x']) && Number.isFinite(v['y']);

function isDoing(d: unknown, uids: ReadonlySet<unknown>): boolean {
  if (!isObject(d)) return false;
  if (d['kind'] === 'idle') return isCount(d['left']);
  if (d['kind'] === 'walk') return (d['to'] === null || uids.has(d['to'])) && Array.isArray(d['route']) && d['route'].every(isCell);
  return d['kind'] === 'use' && uids.has(d['at']) && isCount(d['left']) && isCount(d['total']);
}

/** What is wrong with a saved village, or null. Enough to be sure that it will draw and tick. */
export function checkTown(value: unknown): string | null {
  if (!isObject(value)) return 'is not a village';
  const { tick, rng, land, buildings, nextUid, quirks, shut, runs, cut, residents, practice, today } = value;
  if (!isCount(tick) || !Number.isInteger(rng) || !isCount(nextUid)) return 'has lost count of its days';
  if (!isObject(today) || !Number.isFinite(today['coins']) || !Number.isFinite(today['stats'])) return 'has lost count of today';
  if (!isObject(land) || !isCount(land['w']) || !Array.isArray(land['rows']) || land['rows'].length !== land['h'] || !land['rows'].every((r) => typeof r === 'string' && r.length === land['w'])) return 'has no land';
  if (!Array.isArray(buildings)) return 'has no buildings';
  const uids = new Set<unknown>();
  for (const b of buildings as unknown[]) {
    if (!isObject(b) || !BUILDING_IDS.includes(b['id'] as BuildingId) || !isCount(b['gx']) || !isCount(b['gy']) || !isCount(b['uid'])) return 'has a building that makes no sense';
    if (uids.has(b['uid']) || b['uid'] >= nextUid) return 'has two buildings with one number';
    uids.add(b['uid']);
  }
  if (cut !== undefined && !(typeof cut === 'number' && cut > 0 && cut <= 1)) return 'has timber at no price anybody knows';
  if (runs !== undefined && !(Array.isArray(runs) && runs.every((r: unknown) => isObject(r) && isCount(r['uid']) && typeof r['by'] === 'string' && isCount(r['visits'])))) return 'has somebody working nowhere';
  if (![quirks, shut].every((l) => l === undefined || (Array.isArray(l) && l.every(isObject)))) return 'has something odd in it that makes no sense';
  if (!Array.isArray(residents)) return 'has nobody in it';
  for (const r of residents as unknown[]) {
    if (!isObject(r) || typeof r['id'] !== 'string' || !isCell(r) || !Number.isFinite(r['energy']) || !(r['last'] === null || isCount(r['last'])) || !isDoing(r['doing'], uids)) return 'has a knight who is nowhere';
  }
  if (!isObject(practice) || !Object.values(practice).every((p) => isObject(p) && Object.entries(p).every(([s, n]) => STAT_IDS.includes(s as StatId) && Number.isFinite(n)))) return 'has practice in no known stat';
  return null;
}
