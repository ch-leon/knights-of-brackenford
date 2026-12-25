// A house that looks after its armoury, and what that is worth against rivals who do the same and rivals who never buy a thing.
//   npx vite-node tests/knights/armBots.ts                  24 houses of each kind, ten seasons, about a minute
//   ARM_HOUSES=96 npx vite-node tests/knights/armBots.ts    the ones to write down
// "Keep up" is the share of what gear gives a house that the rivals take back, which should be at least three quarters.
import { fork } from 'node:child_process';
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import type { Game } from '../../src/knights/game';
import { rivalsOf } from '../../src/knights/game';
import { ridersNow } from '../../src/knights/game/competitions';
import { ARMOURY_TUNING, bestAgainst, buy, COAT_KIND, dressFor, edgeOf, horseLegs, improve, kitOf, mend, mendQueue, OLD_SET, ready, rollHorse, thingIn, upgradeOf, workDone, type Armoury, type Choices, type Wearing } from '../../src/knights/armoury';
import { turnOf, wageBill } from '../../src/knights/house';
import type { Books } from '../../src/knights/houses';
import { foundGear } from '../../src/knights/houses/gear';
import { diceFor } from '../../src/knights/quests/dice';
import { GEAR, SLOTS, type Kit, type Slot } from '../../src/match/joust';
import { mean, play, PLANS, type Arms, type Plan } from './gameBots';

type Worn = Exclude<Slot, 'lance'>;
const WORN = SLOTS.filter((s): s is Worn => s !== 'lance');
/** What a house works towards: three riders' worth of different things, a kind at a time. */
const WANTS: readonly [Worn, string][] = [['horse', 'heavy'], ['horse', 'fast'], ['shield', 'curved'], ['armour', 'mail'], ['saddle', 'high'], ['shield', 'small'], ['armour', 'plate'], ['saddle', 'straps'], ['horse', 'steady'], ['shield', 'tower'], ['armour', 'light'], ['saddle', 'low']];

/** A sensible Monday at the armoury, from the week it opens: mend, then buy or improve one thing with whatever isn't being kept for wages. */
function monday(game: Game, keep: number): Game {
  const turn = turnOf(game.house), up = (id: string): boolean => game.village.buildings.some((b) => b.id === id);
  let a: Armoury = workDone(game.armoury, turn), crowns = game.house.crowns;
  const pay = (done: { armoury: Armoury; crowns: number }): void => { a = done.armoury; crowns -= done.crowns; };
  for (const t of mendQueue(a).slice(0, up('smithy') ? 3 : 1)) if (crowns >= t.mend!) pay(mend(a, t.id, turn));
  if (turn >= 4) {
    const spare = (): number => crowns - keep * wageBill(game.house), dice = diceFor(game.house.seed, turn, 'arming'), horses = a.things.filter((t) => t.slot === 'horse').length;
    const next = WANTS.find(([slot, kind]) => !a.things.some((t) => t.slot === slot && t.kind === kind) && (slot !== 'horse' || (turn >= 7 && horses < (up('stables') ? 6 : 3))));
    if (next) {
      const [slot, kind] = next, price = slot === 'horse' ? dice.int(ARMOURY_TUNING.horse.from, ARMOURY_TUNING.horse.to) : undefined;
      const done = buy(a, { slot, kind: kind as never, ...(slot === 'horse' ? { horse: rollHorse(dice, turn, [], (Object.keys(COAT_KIND) as (keyof typeof COAT_KIND)[]).filter((c) => COAT_KIND[c] === kind)) } : {}) }, price);
      if (spare() >= done.crowns) pay(done);
    }
    for (const stable of [false, true]) {
      if (!up(stable ? 'stables' : 'smithy') || a.things.some((t) => t.away?.why === 'upgrading' && (t.slot === 'horse') === stable) || (!stable && a.fletching !== undefined)) continue;
      const jobs = [...a.things.filter((t) => (t.slot === 'horse') === stable && !t.away && !t.mend).map((t) => ({ id: t.id, job: upgradeOf(t) })), ...(!stable && up('fletcher') ? [{ id: 'lances', job: upgradeOf('lances', a.lances) }] : [])].filter((j) => j.job && spare() >= j.job.crowns).sort((x, y) => x.job!.step - y.job!.step || x.job!.crowns - y.job!.crowns);
      if (jobs[0]) pay(improve(a, jobs[0].id as 'lances', turn));
    }
  }
  return { ...game, armoury: a, house: { ...game.house, crowns } };
}

/** What a careful player puts each rider in: whatever does best against what everybody else was last seen in. Things go to the first rider first. */
function dressed(game: Game, ids: readonly string[], foes: readonly string[], last: ReadonlyMap<string, Kit>): Record<string, Wearing> {
  const { armoury: a } = game, turn = turnOf(game.house), known = foes.flatMap((id) => last.get(id) ?? []).slice(0, 3), taken = new Set<string>(), out: Record<string, Wearing> = {};
  if (!known.length) return dressFor(a, ids, turn, game.house.knights.map((k) => k.id));
  for (const id of ids) {
    const free = (slot: Worn): unknown[] => [OLD_SET[slot], ...a.things.filter((t) => t.slot === slot && !taken.has(t.id) && ready(t, turn) && horseLegs(t) !== 'tired').map(({ kind, step, id }) => ({ kind, step, id }))];
    const choices = Object.fromEntries(SLOTS.map((s) => [s, s === 'lance' ? GEAR.lance.map((kind) => ({ kind, step: a.lances })) : free(s)])) as unknown as Choices;
    const kit = bestAgainst(choices, known, kitOf(a)), on: Record<string, string> = { lance: kit.lance!.kind };
    for (const s of WORN) { const thing = kit[s]?.id; if (thing) { on[s] = thing; taken.add(thing); } }
    out[id] = on;
  }
  return out;
}

/** Arms for `play`: a new one for each house, because it remembers what it saw. */
export function arms(keep: number, yours: boolean, theirs: 'live' | 'plain'): Arms & { edges: number[][] } {
  const last = new Map<string, Kit>(), changed = { times: 0, of: 0 }, wore = new Map<string, string>();
  const edges: number[][] = [];
  let year = 0;
  return {
    changed, edges,
    week: (g) => {
      year = g.house.season - 1;
      const game = yours ? monday(g, keep) : g;
      if (theirs === 'live') return game;
      const books = Object.fromEntries(rivalsOf(game).map((h) => { const b = game.houses.books[h.house]!; return [h.house, { ...b, gear: foundGear(game.house.seed, h, 1) } as Books]; }));
      return { ...game, houses: { ...game.houses, books } };
    },
    asked: (g, ids, foes) => {
      if (!yours) return undefined;
      const sets = dressed(g, ids, foes, last);
      for (const id of ids) { const now = JSON.stringify(SLOTS.map((s) => (s === 'lance' ? sets[id]?.lance : thingIn(g.armoury, sets[id]?.[s])?.kind))); changed.of++; if (wore.has(id) && wore.get(id) !== now) changed.times++; wore.set(id, now); }
      return sets;
    },
    after: (c) => {
      // What the gear alone was worth in each of your jousts, which says far more than who won them: nothing here is luck.
      for (const { left, right } of c.bouts) if (c.mine.includes(left) !== c.mine.includes(right)) { const kit = (id: string): Kit | undefined => c.entrants.find((e) => e.id === id)!.kit, [me, them] = c.mine.includes(left) ? [left, right] : [right, left], [m, t] = [kit(me), kit(them)]; if (m && t && (c.bouts[0]!.toll)) (edges[year] ??= []).push(100 * edgeOf(m, t)); }
      for (const e of c.entrants) if (e.kit && !c.mine.includes(e.id)) last.set(e.id, e.kit);
    },
  };
}

const ALL_WAYS = { 'old set, plain rivals': [false, 'plain'], 'old set, live rivals': [false, 'live'], 'armed, plain rivals': [true, 'plain'], 'armed, live rivals': [true, 'live'] } as const satisfies Record<string, readonly [boolean, 'plain' | 'live']>;
type Way = keyof typeof ALL_WAYS;
/** ARM_ONLY=live leaves out the ways the rivals' numbers don't change, and the figure that compares them. */
const WAYS: Partial<typeof ALL_WAYS> = process.env['ARM_ONLY'] ? { 'armed, live rivals': ALL_WAYS['armed, live rivals'] } : ALL_WAYS;
interface Row { edge: number[]; won: number[]; ridden: number[]; first: number[]; entries: number[]; weeks: number; yours: number; theirs: number[]; things: number[]; purses: number[]; poorest: number; changed: number; owing: number; rooms: number }
const stepsOf = (kit: Kit): number => SLOTS.reduce((n, s) => n + (kit[s]?.step ?? 0), 0);
function one(seed: number, seasons: number, plan: Plan, way: Way): Row {
  const [yours, theirs] = ALL_WAYS[way], a = arms(plan.keep, yours, theirs), byYear = (of: number[][]): number[] => of.map(mean), steps: number[][] = [], things: number[][] = [], purses: number[][] = [];
  let poorest = Infinity;
  const watch: Arms = { ...a, week: (g) => { const game = a.week(g), y = game.house.season - 1, kits = ridersNow(game).flatMap((h) => h.riders.map((r) => stepsOf(r.kit!))), all = Object.values(game.houses.books); (steps[y] ??= []).push(mean(kits)); (things[y] ??= []).push(mean(all.map((b) => b!.gear.armoury.things.length))); (purses[y] ??= []).push(mean(all.map((b) => b!.purse))); poorest = Math.min(poorest, ...all.map((b) => b!.purse)); return game; } };
  const c = play(seed, seasons, plan, undefined, undefined, watch), jousts = c.rode.filter((r) => r.joust), at = (of: (r: (typeof jousts)[number]) => number): number[] => Array.from({ length: seasons }, (_, y) => jousts.filter((r) => r.season === y + 1).reduce((n, r) => n + of(r), 0));
  const last = c.seasons[seasons - 1]!, t = c.game.armoury;
  return { edge: byYear(Array.from({ length: seasons }, (_, y) => a.edges[y] ?? [50])), won: at((r) => r.won), ridden: at((r) => r.ridden), first: at((r) => Number(r.place === 1)), entries: at(() => 1), weeks: last.crowns / last.bill, yours: t.things.reduce((n, x) => n + x.step, 0) / Math.max(1, t.things.length), theirs: byYear(steps), things: byYear(things), purses: byYear(purses), poorest, changed: a.changed.times / Math.max(1, a.changed.of), owing: c.owing / seasons / 12, rooms: last.rooms };
}

interface Share { way: Way; plan: keyof typeof PLANS; from: number; to: number; seasons: number }
const share = process.env['ARM_SHARE'];
if (share) { const s = JSON.parse(share) as Share; (process.send?.bind(process) ?? console.log)(Array.from({ length: s.to - s.from }, (_, i) => one((s.from + i) * 7919 + 1, s.seasons, PLANS[s.plan], s.way))); }
else if (!process.env['VITEST']) {
  const houses = Number(process.env['ARM_HOUSES'] ?? 24), seasons = Number(process.env['ARM_SEASONS'] ?? 10), plans = (process.env['ARM_PLANS'] ?? 'sensible').split(',') as (keyof typeof PLANS)[];
  const cli = createRequire(import.meta.url).resolve('vite-node/cli'), self = fileURLToPath(import.meta.url), size = Math.ceil(houses / 4);
  const shares = plans.flatMap((plan) => (Object.keys(WAYS) as Way[]).flatMap((way) => Array.from({ length: Math.ceil(houses / size) }, (_, i): Share => ({ way, plan, from: i * size, to: Math.min(houses, (i + 1) * size), seasons })))), done: Row[][] = [];
  let next = 0;
  await Promise.all(Array.from({ length: availableParallelism() }, async () => { while (next < shares.length) { const i = next++; done[i] = await new Promise((ok, no) => { const child = fork(cli, [self], { env: { ...process.env, ARM_SHARE: JSON.stringify(shares[i]) }, execArgv: [] }); let got: Row[]; child.on('message', (m) => { got = m as Row[]; }); child.once('close', (code) => (code === 0 ? ok(got) : no(new Error(`stopped with ${code}`)))); }); } }));
  for (const plan of plans) {
    const sum = (rows: Row[], of: (r: Row) => number[], from: number, to: number): number => rows.reduce((n, r) => n + of(r).slice(from, to).reduce((a, b) => a + b, 0), 0), career: Record<string, number[]> = {};
    console.log(`\n${plan}, ${houses} houses, ${seasons} seasons\n| | What your gear alone would win, by season | Jousts won, seasons 1-3 / 4-7 / 8-10 / career | Firsts, last / career | Weeks saved | Owing | Rooms | Your steps a thing | Sets changed | Their steps a rider, by season | Their things | Their purses, least |\n|---|---|---|---|---|---|---|---|---|---|---|---|`);
    for (const way of Object.keys(WAYS) as Way[]) {
      const rows = shares.flatMap((s, i) => (s.way === way && s.plan === plan ? done[i]! : [])), pc = (a: number, b: number): number => (100 * a) / Math.max(1, b), jousts = [[0, 3], [3, 7], [7, seasons], [0, seasons]].map(([a, b]) => pc(sum(rows, (r) => r.won, a!, b!), sum(rows, (r) => r.ridden, a!, b!))), first = [[seasons - 1, seasons], [0, seasons]].map(([a, b]) => pc(sum(rows, (r) => r.first, a!, b!), sum(rows, (r) => r.entries, a!, b!)));
      career[way] = [...jousts, ...first];
      const by = (of: (r: Row) => number[], d = 1): string => Array.from({ length: seasons }, (_, y) => mean(rows.map((r) => of(r)[y]!)).toFixed(d)).join(' ');
      career[way]!.push(...[[0, 3], [3, 7], [7, seasons], [0, seasons]].map(([x, y]) => mean(rows.flatMap((r) => r.edge.slice(x, y)))));
      console.log(`| ${[way, by((r) => r.edge), jousts.map((x) => x.toFixed(1)).join(' / '), first.map((x) => x.toFixed(1)).join(' / '), mean(rows.map((r) => r.weeks)).toFixed(1), `${(100 * mean(rows.map((r) => r.owing))).toFixed(1)}%`, mean(rows.map((r) => r.rooms)).toFixed(1), mean(rows.map((r) => r.yours)).toFixed(2), `${Math.round(100 * mean(rows.map((r) => r.changed)))}%`, by((r) => r.theirs), by((r) => r.things, 0), `${by((r) => r.purses, 0)}, ${Math.min(...rows.map((r) => r.poorest))}`].join(' | ')} |`);
    }
    if (!career['armed, plain rivals']) continue;
    const [base, alone, live] = ['old set, plain rivals', 'armed, plain rivals', 'armed, live rivals'].map((w) => career[w]!), names = ['jousts 1-3', 'jousts 4-7', 'jousts 8-10', 'jousts career', 'firsts last', 'firsts career', 'gear 1-3', 'gear 4-7', 'gear 8-10', 'gear career'];
    console.log(`Rivals take back: ${names.map((n, i) => `${n} ${Math.round((100 * (alone![i]! - live![i]!)) / (alone![i]! - base![i]!))}% of ${(alone![i]! - base![i]!).toFixed(1)}`).join(', ')}`);
  }
}
