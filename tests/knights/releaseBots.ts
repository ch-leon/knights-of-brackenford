// The figures Release 1 is judged on, from bots playing the whole game (gameBots.ts). The table with its targets
// is in docs/knights/release-1/README.md, and what they came to on each day is in docs/knights/balance.md. One command:
//   npx vite-node tests/knights/releaseBots.ts                      16 houses each, about four minutes
//   RELEASE_HOUSES=128 npx vite-node tests/knights/releaseBots.ts   the ones to write down
//   RELEASE_ONLY=silent,sensible,liar npx vite-node tests/knights/releaseBots.ts   any of gameBots.ts's plans, without the table of targets
//   RELEASE_OFFSET=128 RELEASE_HOUSES=128 RELEASE_ONLY=family,strictFamily,sensible npx vite-node tests/knights/releaseBots.ts
//   Add RELEASE_RAW=1 to emit one JSON line per house instead of the display tables.
// It plays on every core at once: this file starts copies of itself, each with a share of the houses.
import { fork } from 'node:child_process';
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { makeRng } from '../../src/utils/rng';
import { mean, middle, PLANS, play, rides, type Career, type Plan } from './gameBots';

/** The houses the table needs. `plain` never opens a screen it can ignore, so it will ignore the new ones too. */
export const WAYS = ['raise', 'stars', 'veterans'] as const;
const TABLE_PLANS = ['sensible', 'plain', 'family', ...WAYS] as const;
export const RELEASE_PLANS = [...TABLE_PLANS, 'strictFamily', 'ignores'] as const;
export type ReleasePlan = (typeof TABLE_PLANS)[number];
/** By the end of this season, 60% of houses should have met somebody who used to ride for them. */
const MET_BY = 3;

/** One house's career, in the numbers the table is made of. */
export interface Tally {
  boardHires: number; renewals: number; questRecruits: number; questRewards: number;
  competitions: Career['competitions'];
  openingCash: number; arrears: number[]; beforeRollover: Career['beforeRollover'];
  roomsBySeason: number[]; netCash: number[];
  /** For each season. A house without a wage bill has no meaningful weeks figure. */
  cash: number[]; payroll: number[]; weeks: (number | null)[];
  /** Events entered, and those one of yours won, however many of yours went. `entries` and `firsts` count each rider. */ events: number[]; won: number[];
  knights: number[]; overall: number[]; busiest: number[]; average: number[]; entries: number[]; firsts: number[]; grands: number[]; /** Rides on Tired or Spent legs. */ heavy: number[];
  /** Loyalty on average, and the share of the house that is Restless or worse, as each season ends. */ loyalty: number[]; restless: number[];
  /** Over the whole career. `wishes` is times somebody got what they wanted most. */
  wishes: number; lost: number; sentAway: number; retired: number; met: boolean;
  /** Promises given, kept and broken, and those broken without a warning, which should never happen. */ promised: number; kept: number; broke: number; unwarned: number;
  /** Horses who died, and who went to the field. */ horses: number; grazing: number;
  /** Rooms in the keep by the end, the share of weeks that wages were owed, and the share of jousting events a rider went to in something new. */ rooms: number; owing: number; changed: number;
  /** Crowns that came in over the career, and at the end of each season the families with a home, how many of them were Settled or better, and the plots. */ income: number; homes: number[]; happy: number[]; plots: number[];
}

export function tally(c: Pick<Career, 'seasons' | 'rode' | 'gone' | 'met'> & Partial<Pick<Career, 'boardHires' | 'renewals' | 'questRecruits' | 'questRewards' | 'competitions' | 'openingCash' | 'arrears' | 'beforeRollover' | 'word' | 'game' | 'owing' | 'sets'>>): Tally {
  const by = (of: (r: Career['rode'][number]) => boolean): number[] => c.seasons.map((_, y) => c.rode.filter((r) => r.season === y + 1 && of(r)).length), ridden = rides(c);
  const eventsIn = (of: (r: Career['rode'][number]) => boolean): number[] => c.seasons.map((_, y) => new Set(c.rode.filter((r) => r.season === y + 1 && of(r)).map((r) => r.event)).size);
  return {
    boardHires: c.boardHires ?? 0, renewals: c.renewals ?? 0, questRecruits: c.questRecruits ?? 0, questRewards: c.questRewards ?? 0,
    competitions: c.competitions ?? [], openingCash: c.openingCash ?? 0, arrears: c.arrears ?? [], beforeRollover: c.beforeRollover ?? [],
    roomsBySeason: c.seasons.map((s) => s.rooms),
    netCash: c.seasons.map((s, i) => s.crowns - (c.seasons[i - 1]?.crowns ?? c.openingCash ?? 0)),
    cash: c.seasons.map((s) => s.crowns), payroll: c.seasons.map((s) => s.bill),
    knights: c.seasons.map((s) => s.knights), overall: c.seasons.map((s) => s.overall), weeks: c.seasons.map((s) => s.bill > 0 ? s.crowns / s.bill : null),
    busiest: ridden.map((r) => r.busiest), average: ridden.map((r) => r.average),
    entries: by(() => true), firsts: by((r) => r.place === 1), grands: by((r) => r.place === 1 && r.competition === 'grand'), heavy: by((r) => r.legs === 'tired' || r.legs === 'spent'),
    events: eventsIn(() => true), won: eventsIn((r) => r.place === 1),
    loyalty: c.seasons.map((s) => s.loyalty), restless: c.seasons.map((s) => s.restless), wishes: c.seasons[c.seasons.length - 1]?.wishes ?? 0,
    lost: c.gone.filter((g) => g.lost).length, sentAway: c.gone.filter((g) => !g.lost && !g.retired).length, retired: c.gone.filter((g) => g.retired).length, met: c.met.some((m) => m.season <= MET_BY),
    promised: c.word?.promised ?? 0, kept: c.word?.kept ?? 0, broke: c.word?.broke ?? 0, unwarned: c.word?.unwarned ?? 0,
    horses: c.game?.armoury.field?.filter((h) => h.died).length ?? 0, grazing: c.game?.armoury.field?.filter((h) => !h.died).length ?? 0,
    rooms: c.seasons[c.seasons.length - 1]?.rooms ?? 0, owing: (c.owing ?? 0) / Math.max(1, c.seasons.length * 12), changed: (c.sets?.changed ?? 0) / Math.max(1, c.sets?.of ?? 0),
    income: sum(c.seasons.map((s) => s.earned)), homes: c.seasons.map((s) => s.homes), happy: c.seasons.map((s) => s.happy), plots: c.seasons.map((s) => s.plots),
  };
}

const sum = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0);
/** One standard error of a share won out of what was entered, counting each house once, because one house's results go together. */
const luckOf = (won: readonly number[], of: readonly number[]): number => { const share = sum(won) / Math.max(1, sum(of)); return Math.sqrt(sum(won.map((w, i) => (w - share * of[i]!) ** 2))) / Math.max(1, sum(of)); };
export interface Row { /** The share of events that one of yours won. */ wonAtTheEnd: number; won: number; knights: number; overall: number; firstsAtTheEnd: number; firsts: number; grandsAtTheEnd: number; grands: number; weeks: number | null; noBill: number; lost: number; sentAway: number; retired: number; met: number; busiest: number; average: number; heavy: number; loyalty: number; restless: number; wishes: number; promised: number; kept: number; broke: number; unwarned: number; horses: number; grazing: number; rooms: number; owing: number; changed: number; income: number; homes: number; happy: number; plots: number; /** How far luck alone could move `wonAtTheEnd` and `won`: one standard error, counting by house. */ luckAtTheEnd: number; luck: number }
export function savingsOf(all: readonly Pick<Tally, 'weeks'>[]): { weeks: number | null; noBill: number } {
  const valid = all.map((t) => t.weeks[t.weeks.length - 1]).filter((n): n is number => n != null);
  return { weeks: valid.length ? middle(valid) : null, noBill: all.length - valid.length };
}

export const showWeeks = ({ weeks, noBill }: Pick<Row, 'weeks' | 'noBill'>): string =>
  String(weeks ?? 'n/a') + (noBill ? ` (${noBill} without payroll)` : '');

/** Many houses of one kind. Shares are out of 1. */
export function summarise(all: readonly Tally[]): Row {
  const last = (of: (t: Tally) => number[]): number[] => all.map((t) => of(t)[of(t).length - 1]!), career = (of: (t: Tally) => number[]): number[] => all.map((t) => sum(of(t)));
  return {
    ...savingsOf(all),
    knights: mean(last((t) => t.knights)), overall: mean(last((t) => t.overall)),
    firstsAtTheEnd: sum(last((t) => t.firsts)) / Math.max(1, sum(last((t) => t.entries))), firsts: sum(career((t) => t.firsts)) / Math.max(1, sum(career((t) => t.entries))),
    grandsAtTheEnd: mean(last((t) => t.grands)), grands: mean(career((t) => t.grands)),
    lost: mean(all.map((t) => t.lost)), sentAway: mean(all.map((t) => t.sentAway)), retired: mean(all.map((t) => t.retired)), met: mean(all.map((t) => Number(t.met))),
    busiest: mean(all.flatMap((t) => t.busiest)), average: mean(all.flatMap((t) => t.average)), heavy: sum(career((t) => t.heavy)) / Math.max(1, sum(career((t) => t.entries))),
    loyalty: mean(all.flatMap((t) => t.loyalty)), restless: mean(all.flatMap((t) => t.restless)), wishes: mean(all.map((t) => t.wishes)),
    promised: mean(all.map((t) => t.promised)), kept: mean(all.map((t) => t.kept)), broke: mean(all.map((t) => t.broke)), unwarned: sum(all.map((t) => t.unwarned)), horses: mean(all.map((t) => t.horses)), grazing: mean(all.map((t) => t.grazing)), rooms: mean(all.map((t) => t.rooms)), owing: mean(all.map((t) => t.owing)), changed: mean(all.map((t) => t.changed)),
    income: mean(all.map((t) => t.income)), homes: mean(last((t) => t.homes)), happy: mean(last((t) => t.happy)), plots: mean(last((t) => t.plots)),
    wonAtTheEnd: sum(last((t) => t.won)) / Math.max(1, sum(last((t) => t.events))), won: sum(career((t) => t.won)) / Math.max(1, sum(career((t) => t.events))),
    luckAtTheEnd: luckOf(last((t) => t.won), last((t) => t.events)), luck: luckOf(career((t) => t.won), career((t) => t.events)),
  };
}

/** How far the worst of some figures is below the best, out of 1. */
export const apart = (all: readonly number[]): number => (Math.max(...all) ? 1 - Math.min(...all) / Math.max(...all) : 0);
const pc = (n: number): string => `${Math.round(100 * n)}%`;

/** The table in the spec: what is measured, what it came to, and what it should be. */
export function table(r: Readonly<Record<ReleasePlan, Row> & Partial<Record<'strictFamily' | 'ignores', Row>>>, seasons: number): [what: string, now: string, target: string][] {
  const ways = (of: (row: Row) => string): string => WAYS.map((w) => `${w} ${of(r[w])}`).join(', ');
  const rows: [string, string, string][] = [
    [`First places in season ${seasons}, playing sensibly`, pc(r.sensible.firstsAtTheEnd), '35% to 45%'],
    ['Grand Tourneys won in a career, ignoring everything / sensibly', `${r.plain.grands.toFixed(1)} / ${r.sensible.grands.toFixed(1)}`, 'at most half as many'],
    ['Weeks saved, original family plan / sensibly', `${showWeeks(r.family)} / ${showWeeks(r.sensible)}`, 'Armoury ≤9, Release 1 no more than sensible'],
    ['Knights a sensible house loses against its will', r.sensible.lost.toFixed(1), '2 to 5'],
    [`Houses that met a former knight in the saddle by the end of season ${MET_BY}`, pc(r.sensible.met), 'at least 60%'],
    ['Three ways to run a house: first places, whole career', `${ways((w) => pc(w.firsts))}: ${pc(apart(WAYS.map((w) => r[w].firsts)))} apart`, 'within 20% of each other'],
    ['The same three: Grand Tourneys won in a career', `${ways((w) => w.grands.toFixed(1))}: ${pc(apart(WAYS.map((w) => r[w].grands)))} apart`, 'within 20% of each other'],
    ['Competitions a season, busiest knight / average knight, sensibly', `${r.sensible.busiest.toFixed(1)} / ${r.sensible.average.toFixed(1)}`, 'busiest 8 or fewer'],
  ];
  if (r.strictFamily) rows.push(['Weeks saved, no board hires / sensibly', `${showWeeks(r.strictFamily)} / ${showWeeks(r.sensible)}`, 'Armoury ≤9, Release 1 no more than sensible']);
  if (r.ignores) rows.push([`Events won in season ${seasons}, full village / ignored`, `${pc(r.sensible.wonAtTheEnd)} / ${pc(r.ignores.wonAtTheEnd)}`, '5 to 10 percentage points apart']);
  return rows;
}

type House = Pick<Tally, 'won' | 'events' | 'weeks'> & { index: number };
type Measure = 'last' | 'career' | 'savings';
const RESAMPLES = 5000;

/** Match seed indices before sampling. Keep both careers together, including seasons with no starts.
 * For savings, each plan excludes its own zero payrolls exactly as in the table. */
export function pairedDifference(left: readonly House[], right: readonly House[], measure: Measure) {
  const other = new Map(right.map((t) => [t.index, t]));
  if (!left.length || left.length !== right.length || other.size !== right.length) throw new Error('Expected matching houses');
  const pairs = left.map((a) => {
    const b = other.get(a.index);
    if (!b || a.events.length !== b.events.length) throw new Error('Unmatched house ' + a.index);
    other.delete(a.index);
    return { a, b };
  });
  const total = (counts: number[]) => measure === 'last' ? counts[counts.length - 1]! : sum(counts);
  function value(houses: House[]): number | null {
    if (measure === 'savings') return savingsOf(houses).weeks;
    const started = sum(houses.map((t) => total(t.events)));
    return started ? 100 * sum(houses.map((t) => total(t.won))) / started : null;
  }
  function difference(sample: typeof pairs): number | null {
    const a = value(sample.map((p) => p.a)), b = value(sample.map((p) => p.b));
    return a === null || b === null ? null : a - b;
  }
  // A separate stream keeps the bootstrap independent of every game's dice.
  const estimate = difference(pairs), rng = makeRng(228), draws: number[] = [];
  if (estimate !== null && pairs.length > 1) for (let n = 0; n < RESAMPLES; n++) {
    const d = difference(pairs.map(() => rng.pick(pairs)));
    if (d !== null) draws.push(d);
  }
  return { estimate, low: draws.length ? middle(draws, 0.025) : null, high: draws.length ? middle(draws, 0.975) : null, valid: draws.length };
}

/** The same houses every other survey plays. */
export const seedOf = (house: number): number => house * 7919 + 1;

interface Share { plan: keyof typeof PLANS; from: number; to: number; seasons: number }
const playShare = ({ plan, from, to, seasons }: Share): Tally[] => Array.from({ length: to - from }, (_, i) => tally(play(seedOf(from + i), seasons, PLANS[plan] as Plan)));

/** Play every share, a few at a time, each in a process of its own. */
async function playAll(shares: readonly Share[], atOnce: number): Promise<Tally[][]> {
  const cli = createRequire(import.meta.url).resolve('vite-node/cli'), self = fileURLToPath(import.meta.url), done: Tally[][] = [];
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < shares.length) {
      const i = next++;
      done[i] = await new Promise<Tally[]>((resolve, reject) => {
        const child = fork(cli, [self], { env: { ...process.env, RELEASE_SHARE: JSON.stringify(shares[i]) }, execArgv: [] });
        let got: Tally[] | undefined;
        child.on('message', (m) => { got = m as Tally[]; });
        child.once('error', reject);
        child.once('close', (code) => (code === 0 && got ? resolve(got) : reject(new Error(`${JSON.stringify(shares[i])} stopped with ${code}`))));
      });
    }
  };
  await Promise.all(Array.from({ length: atOnce }, worker));
  return done;
}

export function splitHouses(plans: readonly (keyof typeof PLANS)[], houses: number, seasons: number, offset = 0): Share[] {
  if (!Number.isSafeInteger(seasons) || seasons < 1) throw new RangeError('Expected positive RELEASE_SEASONS');
  if (new Set(plans).size !== plans.length || plans.some((p) => !Object.prototype.hasOwnProperty.call(PLANS, p))) throw new Error('Expected distinct known plans');
  if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(houses) || houses < 1 || !Number.isSafeInteger(seedOf(offset + houses - 1))) {
    throw new RangeError('Expected a nonnegative RELEASE_OFFSET and positive RELEASE_HOUSES within the seed range');
  }
  const size = Math.max(8, Math.ceil(houses / 8));
  return plans.flatMap((plan) => Array.from({ length: Math.ceil(houses / size) }, (_, i) => ({
    plan, from: offset + i * size, to: offset + Math.min(houses, (i + 1) * size), seasons,
  })));
}

async function report(houses: number, seasons: number, only: readonly (keyof typeof PLANS)[] | null): Promise<void> {
  const plans = only ?? RELEASE_PLANS;
  const shares = splitHouses(plans, houses, seasons, Number(process.env['RELEASE_OFFSET'] ?? 0));
  const done = await playAll(shares, availableParallelism());
  if (process.env['RELEASE_RAW'] === '1') {
    shares.forEach(({ plan, from }, i) => done[i]!.forEach((result, j) => {
      console.log(JSON.stringify({ plan, index: from + j, seed: seedOf(from + j), ...result }));
    }));
    return;
  }
  const byPlan = new Map(plans.map((plan) => [plan, shares.flatMap((s, i) => s.plan === plan
    ? done[i]!.map((t, j) => ({ ...t, index: s.from + j })) : [])]));
  const rows = Object.fromEntries(plans.map((plan) => [plan, summarise(byPlan.get(plan)!)])) as Record<keyof typeof PLANS, Row>;
  if (!only) console.log(`${houses} houses of each kind, ${seasons} seasons\n\n| Figure | Now | Target |\n|---|---|---|`);
  if (!only) for (const row of table(rows, seasons)) console.log(`| ${row.join(' | ')} |`);
  const compare = (a: keyof typeof PLANS, b: keyof typeof PLANS, measure: Measure, label: string): void => {
    const left = byPlan.get(a), right = byPlan.get(b);
    if (!left || !right) return;
    const { estimate, low, high, valid } = pairedDifference(left, right, measure);
    const band = low === null || high === null ? 'unavailable' : `[${low.toFixed(3)}, ${high.toFixed(3)}]`;
    console.log(`\n${label} (${a} minus ${b}) = ${estimate ?? 'n/a'}. Paired 95% bootstrap interval ${band} (${houses} houses, ${valid}/${RESAMPLES} valid samples).`);
  };
  compare('sensible', 'ignores', 'last', `Event win gap in season ${seasons}, percentage points`);
  compare('sensible', 'ignores', 'career', 'Career event win gap, percentage points');
  compare('family', 'sensible', 'savings', 'Median weeks saved');
  compare('strictFamily', 'sensible', 'savings', 'Median weeks saved');
  compare('strictFamily', 'family', 'savings', 'Median weeks saved');
  console.log(`\n| A house that plays | Knights | Overall | First places, season ${seasons} / career | Grands won, season ${seasons} / career | Weeks saved | Lost / sent away / retired | Met a former knight | Rides, busiest / average | Rode Tired or Spent | Loyalty | Restless or worse | Wishes granted | Promises given / kept / broken / unwarned | Horses died / retired | Rooms | Owing | Sets changed | Income | Homes / happy / plots | Events won, season ${seasons} / career, and luck either way |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|`);
  for (const plan of plans) {
    const r = rows[plan];
    console.log(`| ${[plan, r.knights.toFixed(1), r.overall.toFixed(0), `${pc(r.firstsAtTheEnd)} / ${pc(r.firsts)}`, `${pc(r.grandsAtTheEnd)} / ${r.grands.toFixed(1)}`, showWeeks(r), `${r.lost.toFixed(1)} / ${r.sentAway.toFixed(1)} / ${r.retired.toFixed(1)}`, pc(r.met), `${r.busiest.toFixed(1)} / ${r.average.toFixed(1)}`, pc(r.heavy), r.loyalty.toFixed(0), pc(r.restless), r.wishes.toFixed(1), `${r.promised.toFixed(1)} / ${r.kept.toFixed(1)} / ${r.broke.toFixed(1)} / ${r.unwarned}`, `${r.horses.toFixed(1)} / ${r.grazing.toFixed(1)}`, r.rooms.toFixed(1), `${(100 * r.owing).toFixed(1)}%`, pc(r.changed), Math.round(r.income), `${r.homes.toFixed(1)} / ${r.happy.toFixed(1)} / ${r.plots.toFixed(1)}`, `${pc(r.wonAtTheEnd)} / ${pc(r.won)} (${(100 * r.luckAtTheEnd).toFixed(1)} / ${(100 * r.luck).toFixed(1)})`].join(' | ')} |`);
  }
}

const share = process.env['RELEASE_SHARE'];
if (share) process.send!(playShare(JSON.parse(share) as Share));
else if (!process.env['VITEST']) await report(Number(process.env['RELEASE_HOUSES'] ?? 16), Number(process.env['RELEASE_SEASONS'] ?? 10), (process.env['RELEASE_ONLY']?.split(',') as (keyof typeof PLANS)[] | undefined) ?? null);
