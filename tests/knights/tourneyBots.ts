// Every competition ridden over and over by riders of different quality, to see who each one is for and
// whether any is always best. Used by tourneyBalance.test.ts; for the tables, run:
//   TOURNEY_SURVEY=400 npx vite-node tests/knights/tourneyBots.ts
import {
  COMPETITION_IDS, COMPETITION_NUMBERS, enter, outlook, rivalHouses, seasonCalendar,
  type Competition, type CompetitionId, type Entrant, type Offer, type Outlook, type RivalHouse,
} from '../../src/knights/tourney';

/** What renown might be worth in crowns: the same measuring stick the quest bots use. */
export const RENOWN = 6;
export const LEVELS = [30, 40, 50, 60, 70] as const;
export const worth = (o: Outlook): number => o.crowns + o.renown * RENOWN;

/** A rider whose five jousting stats are all the same, of a class that may enter. */
export const flat = (id: string, level: number, competition?: CompetitionId): Entrant => ({
  id, name: id, house: 'lastlight-teal', order: (competition && COMPETITION_NUMBERS[competition].orders?.[0]) ?? 'Squire',
  stats: { strength: level, speed: level, defense: level, melee: level, archery: level, piety: level },
});
export const RICH = { house: 'lastlight-teal', crowns: 9999, renown: 999 } as const;

export const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
export const offerOf = (competition: CompetitionId, seed = 1): Offer => ({ id: `t-${competition}-${seed}`, competition, season: 1, week: 1, seed });
export const team = (competition: CompetitionId, size = COMPETITION_NUMBERS[competition].enter[0], level = 40): Entrant[] => Array.from({ length: size }, (_, i) => flat(`k${i}`, level, competition));
export function open(competition: CompetitionId, seed = 1, knights = team(competition)): Competition {
  const entry = enter(offerOf(competition, seed), RICH, knights, rivalHouses(seed, 1, RICH.house));
  if (!entry.ok) throw new Error(entry.message);
  return entry.competition;
}

/** Making 21 people is the slow part, and every contest in a world meets the same ones. */
const met = new Map<string, readonly RivalHouse[]>();
function rivalsOf(seed: number, season: number): readonly RivalHouse[] {
  const key = `${seed}/${season}`, known = met.get(key) ?? rivalHouses(seed, season, RICH.house);
  met.set(key, known);
  return known;
}

/** What it is worth to a house of riders this good, or null if they may not enter. Sends as few as it can. */
export function value(offer: Offer, level: number, seed: number, tries: number, season = 1): Outlook | null {
  const team = Array.from({ length: COMPETITION_NUMBERS[offer.competition].enter[0] }, (_, i) => flat(`k${i}`, level, offer.competition));
  const entry = enter(offer, RICH, team, rivalsOf(seed, season));
  return entry.ok ? outlook(entry.competition, tries) : null;
}

export type Survey = Record<CompetitionId, (Outlook | null)[]>;
export function survey(worlds: number, tries = 20): Survey {
  return Object.fromEntries(COMPETITION_IDS.map((competition) => [competition, LEVELS.map((level) => {
    const seen = Array.from({ length: worlds }, (_, i) => value({ id: 'x', competition, season: 1, week: 1, seed: i * 7919 + 1 }, level, i + 1, tries)).filter((o): o is Outlook => o !== null);
    if (!seen.length) return null;
    const mean = (what: keyof Outlook): number => seen.reduce((n, o) => n + o[what], 0) / seen.length;
    return { win: mean('win'), crowns: mean('crowns'), renown: mean('renown'), hurt: mean('hurt') };
  })])) as Survey;
}

/** For each quality of rider, how often each competition is the best thing on offer in its week, per knight sent. */
export function favourites(worlds: number, level: number, tries = 20): Partial<Record<CompetitionId, { offered: number; best: number }>> {
  const out: Partial<Record<CompetitionId, { offered: number; best: number }>> = {};
  for (let seed = 1; seed <= worlds; seed++) {
    const year = seasonCalendar(seed, 1);
    for (const week of new Set(year.map((o) => o.week))) {
      const offers = year.filter((o) => o.week === week);
      const open = offers.map((o) => ({ id: o.competition, v: value(o, level, seed, tries) })).filter((x) => x.v).map((x) => ({ id: x.id, each: worth(x.v!) / COMPETITION_NUMBERS[x.id].enter[0] }));
      if (open.length < 2) continue;
      const top = open.reduce((a, b) => (b.each > a.each ? b : a)).id;
      for (const { id } of open) { const t = (out[id] ??= { offered: 0, best: 0 }); t.offered++; if (id === top) t.best++; }
    }
  }
  return out;
}

const asked = Number(process.env['TOURNEY_SURVEY'] ?? 0);
if (asked) {
  const pad = (s: string | number, n = 17): string => String(s).padStart(n);
  console.log('win% / crowns / renown for the house, by how good the riders are\n' + ''.padEnd(12) + LEVELS.map((l) => pad(l)).join(''));
  for (const [id, row] of Object.entries(survey(asked))) console.log(id.padEnd(12) + row.map((o) => pad(o ? `${Math.round(o.win * 100)}% ${Math.round(o.crowns)} ${o.renown.toFixed(1)}` : '-')).join(''));
  console.log('\nbest in its week, per knight, of the times it was offered');
  const cols = LEVELS.map((l) => favourites(Math.ceil(asked / 4), l));
  for (const id of COMPETITION_IDS) console.log(id.padEnd(12) + cols.map((c) => pad(c[id] ? `${Math.round((100 * c[id].best) / c[id].offered)}% of ${c[id].offered}` : '-')).join(''));
}
