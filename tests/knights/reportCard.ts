// The contest report card: does every class have somewhere to shine, is every competition worth somebody's
// week, and how does a house get on over five seasons? tourneyBots.ts asks who each competition is for using
// riders whose stats are all equal, so it can't see one class doing worse than another. This one uses the
// knights you can really hire. It only knows a competition by its row, its entry desk and its prize-giving,
// so a new sport joins the card by joining the calendar. Used by reportCard.test.ts; to print it, run:
//   npm run contests            (about a minute)
//   REPORT_CARD=400 npx vite-node tests/knights/reportCard.ts   (more knights, less luck)
import { KNIGHTS, STAT_IDS } from '../../src/art/knights/roster';
import { makeRecruit, ORDERS, overallAs, weeklyWage, type Order, type Stats, type Tier } from '../../src/knights/people';
import { branch } from '../../src/knights/people/roll';
import {
  COMPETITION_IDS, COMPETITION_NUMBERS, enter, outlook, rideOut, rivalHouses, seasonCalendar, settle, TOURNEY_TUNING,
  type Competition, type CompetitionId, type Entrant, type Offer, type RivalHouse,
} from '../../src/knights/tourney';
import { VILLAGE } from '../../src/knights/village';
import { RICH, worth } from './tourneyBots';

/** A class is good at a competition if it wins this many times as often as the average class allowed in, and it isn't luck. */
export const GOOD = 1.1;
/** How many standard errors clear of the average counts as not luck. */
const SURE = 2;

const mean = (all: readonly number[]): number => all.reduce((n, x) => n + x, 0) / all.length;
const offerOf = (competition: CompetitionId, seed: number): Offer => ({ id: `card-${competition}-${seed}`, competition, season: 1, week: 1, seed });

/** Beginners for a beginners' competition and solid hands for the rest. The same seed is just as good in every class. */
function hired(competition: CompetitionId, order: Order, seed: number): Entrant {
  const { id, name, stats } = makeRecruit(seed, { tier: COMPETITION_NUMBERS[competition].noBetterThan === undefined ? 'solid' : 'prospect', order });
  return { id, name, order, stats, house: RICH.house };
}

/** One world's rivals, kept, because every class meets the same ones. */
const worlds = new Map<number, RivalHouse[]>();
function rivalsIn(seed: number): RivalHouse[] {
  const known = worlds.get(seed) ?? rivalHouses(seed, 1, RICH.house);
  worlds.set(seed, known);
  return known;
}

function entered(offer: Offer, team: readonly Entrant[]): Competition | null {
  const entry = enter(offer, RICH, team, rivalsIn(offer.seed));
  return entry.ok ? entry.competition : null;
}

export interface Mark {
  /** How often they finish first. */
  win: number;
  /** That against the average class allowed in: 1.2 is a fifth more often. */
  against: number;
  good: boolean;
}
export type ClassCard = Record<CompetitionId, Partial<Record<Order, Mark>>>;

/** From each knight's share of first places to a mark for each class. */
export function markClasses(shares: Partial<Record<Order, readonly number[]>>): Partial<Record<Order, Mark>> {
  const seen = (Object.entries(shares) as [Order, readonly number[]][]).filter(([, s]) => s.length > 1), average = mean(seen.map(([, s]) => mean(s)));
  return Object.fromEntries(seen.map(([order, s]) => {
    const win = mean(s), luck = Math.sqrt(s.reduce((n, x) => n + (x - win) ** 2, 0) / (s.length - 1) / s.length);
    return [order, { win, against: average ? win / average : 1, good: win >= average * GOOD && win - average > SURE * luck }];
  }));
}

/** Each class in each competition it may enter, sending as few as it can, with nobody making the calls. */
export function classCard(knights: number, tries = 20, competitions: readonly CompetitionId[] = COMPETITION_IDS): ClassCard {
  return Object.fromEntries(competitions.map((competition) => [competition, markClasses(Object.fromEntries(ORDERS.map((order) => {
    const shares: number[] = [];
    for (let i = 1; i <= knights; i++) {
      const team = Array.from({ length: COMPETITION_NUMBERS[competition].enter[0] }, (_, n) => hired(competition, order, i * 7919 + n));
      const c = entered(offerOf(competition, i), team);
      if (c) shares.push(outlook(c, tries).win);
    }
    return [order, shares];
  })))])) as ClassCard;
}

/** The classes with no competition they are good at. */
export function homeless(card: Partial<ClassCard>): Order[] {
  return ORDERS.filter((order) => !Object.values(card).some((row) => row[order]?.good));
}

/** Whether Archery counts for anything in this one: the same knights and the same dice, with a good eye and without. */
export function usesArchery(competition: CompetitionId): boolean {
  const { orders, enter: [fewest] } = COMPETITION_NUMBERS[competition];
  const ride = (seed: number, archery: number): string => {
    const team = Array.from({ length: fewest }, (_, n): Entrant => ({
      id: `k${n}`, name: `k${n}`, house: RICH.house, order: orders?.[0] ?? 'Archer', stats: { strength: 40, speed: 40, defense: 40, melee: 40, piety: 40, archery },
    }));
    const { finishes, xp } = settle(rideOut(entered(offerOf(competition, seed), team)!));
    return JSON.stringify([finishes, xp]);
  };
  return Array.from({ length: 12 }, (_, i) => i + 1).some((seed) => ride(seed, 5) !== ride(seed, 95));
}

/** The most knights any competition asks for. */
const MOST = Math.max(...COMPETITION_IDS.map((id) => COMPETITION_NUMBERS[id].enter[0]));
export interface Pick { offered: number; best: number }
/**
 * For knights of one tier and any class: of the weeks each competition was on and they had a choice, how often
 * it was the best thing to do, per knight sent. A team brings friends of the same tier.
 */
export function picks(seasons: number, tier: Tier, tries = 10): Partial<Record<CompetitionId, Pick>> {
  const out: Partial<Record<CompetitionId, Pick>> = {};
  for (let seed = 1; seed <= seasons; seed++) {
    const year = seasonCalendar(seed, 1), dice = branch(seed, 'card');
    for (let week = 1; week <= TOURNEY_TUNING.season.weeks; week++) {
      const friends = Array.from({ length: MOST }, (): Entrant => { const { id, name, order, stats } = makeRecruit(dice.int(0, 0x7fffffff), { tier }); return { id, name, order, stats, house: RICH.house }; });
      const open = year.filter((o) => o.week === week).flatMap((offer) => {
        const fewest = COMPETITION_NUMBERS[offer.competition].enter[0], entry = enter(offer, RICH, friends.slice(0, fewest), rivalsIn(seed));
        return entry.ok ? [{ id: offer.competition, each: worth(outlook(entry.competition, tries)) / fewest }] : [];
      });
      if (open.length < 2) continue;
      const top = open.reduce((a, b) => (b.each > a.each ? b : a)).id;
      for (const { id } of open) { const p = (out[id] ??= { offered: 0, best: 0 }); p.offered++; if (id === top) p.best++; }
    }
  }
  return out;
}

/** Who opens the door on the first day. */
export const STARTERS = ['torra', 'cael', 'pip', 'aldous'] as const;
export interface KnightYear { entered: number; won: number }
export interface Year {
  crowns: number;
  renown: number;
  /** Competitions entered and won. */
  entered: number;
  won: number;
  /** Knight-weeks in the infirmary. */
  hurt: number;
  /** Weeks the purse couldn't cover the wages. */
  short: number;
  knights: Record<(typeof STARTERS)[number], KnightYear>;
}

/**
 * The four starters, never hiring, sent each week wherever the odds shown at the entry desk are best. They
 * improve exactly as fast as the rivals do, so what changes from year to year is the competitions.
 * houseBots.ts is the one that plays by the real house rules, with training and hiring.
 */
export function career(seed: number, seasons = 5, tries = 5): Year[] {
  const team = STARTERS.map((id) => { const k = KNIGHTS[id]; return { id, name: k.name, order: k.order as Order, stats: k.stats as Stats }; });
  const back = new Map<string, number>(), out: Year[] = [];
  let crowns = 400, renown = 0;
  for (let season = 1; season <= seasons; season++) {
    const rivals = rivalHouses(seed, season, RICH.house), calendar = seasonCalendar(seed, season), grown = TOURNEY_TUNING.rivals.growth * (season - 1);
    const now = team.map((k): Entrant => ({ ...k, house: RICH.house, stats: Object.fromEntries(STAT_IDS.map((s) => [s, k.stats[s] + grown])) as unknown as Stats }));
    const wages = now.reduce((n, k) => n + weeklyWage(overallAs(k.stats, k.order)), 0);
    const year: Year = { crowns: 0, renown: 0, entered: 0, won: 0, hurt: 0, short: 0, knights: Object.fromEntries(STARTERS.map((id) => [id, { entered: 0, won: 0 }])) as Year['knights'] };
    for (let week = 1; week <= TOURNEY_TUNING.season.weeks; week++) {
      const turn = (season - 1) * TOURNEY_TUNING.season.weeks + week, busy = new Set(now.filter((k) => (back.get(k.id) ?? 0) > turn).map((k) => k.id));
      year.hurt += busy.size;
      // Every way to send the fewest knights to each thing on this week, then the best of those that still fit.
      const who = { house: RICH.house, crowns, renown };
      const plans = calendar.filter((o) => o.week === week).flatMap((offer) => teams(now.filter((k) => !busy.has(k.id)), COMPETITION_NUMBERS[offer.competition].enter[0]).flatMap((knights) => {
        const entry = enter(offer, who, knights, rivals);
        return entry.ok ? [{ offer, knights, entry, each: worth(outlook(entry.competition, tries)) / knights.length }] : [];
      })).sort((a, b) => b.each - a.each);
      const done = new Set<string>();
      for (const { offer, knights, entry, each } of plans) {
        if (each <= 0 || done.has(offer.id) || knights.some((k) => busy.has(k.id)) || entry.fee > crowns) continue;
        done.add(offer.id); knights.forEach((k) => busy.add(k.id));
        const r = settle(rideOut(entry.competition)), won = r.finishes[0]!.place === 1;
        crowns += r.crowns - entry.fee; renown += r.renown; year.entered++; year.won += won ? 1 : 0;
        for (const k of knights) { const y = year.knights[k.id as (typeof STARTERS)[number]]; y.entered++; y.won += won ? 1 : 0; }
        for (const h of r.hurts) back.set(h.knightId, turn + 1 + h.weeks);
      }
      crowns += VILLAGE.dawnCoins - wages;
      if (crowns < 0) { year.short++; crowns = 0; }
    }
    out.push({ ...year, crowns, renown });
  }
  return out;
}
const teams = <T>(from: readonly T[], size: number): T[][] =>
  (size === 0 ? [[]] : from.flatMap((k, i) => teams(from.slice(i + 1), size - 1).map((rest) => [k, ...rest])));

const asked = Number(process.env['REPORT_CARD'] ?? 0);
if (asked) {
  const pct = (x: number): string => `${Math.round(100 * x)}%`, line = (name: string, cells: readonly string[]): void => console.log(name.padEnd(12) + cells.map((c) => c.padStart(12)).join(''));
  let at = Date.now();
  const lap = (what: string): void => { if (process.env['REPORT_TIMES']) console.log(`(${what}: ${Date.now() - at} ms)`); at = Date.now(); };

  console.log(`WHO WINS WHAT: first places for ${asked} hired knights of each class. * is good at it: wins at least ${pct(GOOD - 1)} more often than the average class there, beyond luck.\n`);
  line('', ORDERS);
  const card = classCard(asked);
  for (const id of COMPETITION_IDS) line(id, ORDERS.map((o) => { const m = card[id][o]; return m ? `${pct(m.win)}${m.good ? ' *' : '  '}` : '-  '; }));
  console.log('\nAgainst the average class, over everything they may enter:');
  line('', ORDERS.map((o) => `${pct(mean(COMPETITION_IDS.flatMap((id) => card[id][o]?.against ?? [])))}  `));
  const lost = homeless(card);
  console.log(`\nClasses with nothing they are good at: ${lost.join(', ') || 'none'}`);
  console.log(`Competitions where Archery counts: ${COMPETITION_IDS.filter(usesArchery).join(', ') || 'none'}`);
  lap('classes');

  console.log('\n\nWORTH THE WEEK? How often each was the best thing on, of the weeks it was on and there was a choice.\n');
  const tiers = ['prospect', 'solid', 'star'] as const, by = tiers.map((t) => picks(Math.ceil(asked / 2), t));
  line('', tiers);
  for (const id of COMPETITION_IDS) line(id, by.map((b) => (b[id] ? pct(b[id].best / b[id].offered) : '-')));
  lap('picks');

  const houses = Array.from({ length: Math.ceil(asked / 5) }, (_, i) => career(i * 7919 + 1));
  console.log(`\n\nFIVE SEASONS: the average of ${houses.length} houses of ${STARTERS.join(', ')}, who never hire anyone.\n`);
  line('season', ['crowns', 'renown', 'entered', 'won', 'weeks hurt', 'weeks short', ...STARTERS.map((s) => `${s} won`)]);
  for (let y = 0; y < 5; y++) {
    const all = houses.map((h) => h[y]!), avg = (of: (x: Year) => number): string => String(Math.round(10 * mean(all.map(of))) / 10);
    line(String(y + 1), [avg((x) => x.crowns), avg((x) => x.renown), avg((x) => x.entered), avg((x) => x.won), avg((x) => x.hurt), avg((x) => x.short),
      ...STARTERS.map((s) => `${avg((x) => x.knights[s].won)} of ${avg((x) => x.knights[s].entered)}`)]);
  }
  lap('houses');
}
