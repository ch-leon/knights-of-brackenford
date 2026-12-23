// src/knights/tourney/calendar.ts — a season's competitions, all announced on its first day so you can
// plan around them. Several can share a week: which knight goes where is the player's puzzle.
import { branch } from '../people/roll';
import { COMPETITION_IDS, type CompetitionId } from './content';
import { COMPETITION_NUMBERS, TOURNEY_TUNING as T } from './tuning';
import { TWIST_IDS, type TwistId } from './twists';
import type { Offer } from './types';

const BACKBONE = new Set(Object.values(T.season.backbone));
const SIDESHOWS = COMPETITION_IDS.filter((id) => !BACKBONE.has(id));
/** Open to one knight of any class from a house nobody has heard of. */
const openToAll = (id: CompetitionId): boolean => {
  const c = COMPETITION_NUMBERS[id];
  return !c.renown && !c.orders && c.noBetterThan === undefined && c.enter[0] === 1;
};

/** Twists only bend jousts: not the odd contests, nor a row that names another sport. */
const isJoust = (id: CompetitionId): boolean => { const row = COMPETITION_NUMBERS[id]; return row.shape !== 'contest' && (!('sport' in row) || row.sport === 'joust'); };

/** Deals out the season's twists, on dice of their own so nothing else on the calendar moves. None comes twice until all have been. */
function withTwists(offers: readonly Offer[], seed: number, season: number): Offer[] {
  const rng = branch(seed, `twists ${season}`), open = offers.filter((o) => isJoust(o.competition) && (season > 1 || o.week > T.twists.quiet));
  const deck = rng.shuffle(TWIST_IDS), dealt = new Map<string, TwistId>();
  rng.shuffle(open).slice(0, Math.round(open.length * T.twists.share)).forEach((o, i) => dealt.set(o.id, deck[i % deck.length]!));
  return offers.map((o) => { const twist = dealt.get(o.id); return twist ? { ...o, twist } : o; });
}

/** `from` is what may be on it at all: a game that can't show a competition yet leaves it out. */
export function seasonCalendar(seed: number, season: number, from: readonly CompetitionId[] = COMPETITION_IDS): Offer[] {
  const rng = branch(seed, `season ${season}`), last = new Map<CompetitionId, number>(), out: Offer[] = [];
  const post = (competition: CompetitionId, week: number): void => {
    last.set(competition, week);
    out.push({ id: `s${season}-w${week}-${competition}`, competition, season, week, seed: rng.int(0, 0x7fffffff) });
  };
  const opening = season === 1 ? T.season.opening : {}, sideshows = SIDESHOWS.filter((id) => from.includes(id));
  for (let week = 1; week <= T.season.weeks; week++) {
    const main = T.season.backbone[week], first = opening[week];
    if (main) post(main, week);
    const extra = !main ? T.offers.ordinary : main === 'grand' ? T.offers.grandWeek : T.offers.beside;
    for (let n = 0; n < extra; n++) {
      if (season === 1 && n > 0 && week <= T.gentle.alone) break;
      if (n === 0 && first) { post(first, week); continue; }
      // What a later opening week has been promised doesn't turn up early.
      const promised = Object.entries(opening).filter(([w]) => Number(w) > week).map(([, id]) => id);
      const rested = sideshows.filter((id) => week - (last.get(id) ?? -99) > T.rest && !(COMPETITION_NUMBERS[id].yearly && last.has(id)) && !promised.includes(id));
      // An ordinary week always has something a small, new house can enter.
      const pool = !main && n === 0 ? rested.filter(openToAll) : season === 1 && week <= T.gentle.jousts ? rested.filter((id) => isJoust(id) && openToAll(id) && id !== T.gentle.never) : rested;
      // Whatever has waited longest goes first, so a season shows you most of them.
      const waited = Math.min(...pool.map((id) => last.get(id) ?? -99));
      post(rng.pick(pool.filter((id) => (last.get(id) ?? -99) === waited)), week);
    }
  }
  return withTwists(out, seed, season);
}
