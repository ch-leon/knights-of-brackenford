// Houses that play the quests by themselves, over many seeds, to see whether each kind is worth taking
// and whether any one kind is always best. Used by quests.test.ts; for the table, run:
//   QUEST_SURVEY=300 npx vite-node tests/knights/questBots.ts
import { KNIGHT_IDS, KNIGHTS } from '../../src/art/knights/roster';
import {
  atHome, bestFirst, costOfAbsence, endWeek, previewQuest, QUEST_KINDS, questDef, rewardFor, sendQuest, startQuests,
  type Purse, type QuestId, type QuestKind, type QuestKnight, type QuestState, type RewardItem,
} from '../../src/knights/quests';

export const HOUSE: readonly QuestKnight[] = KNIGHT_IDS.map((id) => ({ id, name: KNIGHTS[id].name, stats: KNIGHTS[id].stats }));

/**
 * What a player might swap each reward for, in coins. This is a measuring stick for the test, not a
 * rule: nothing in the game reads it, and Leon hasn't priced land, patrons or knights yet.
 */
export const YARDSTICK = { coins: 1, renown: 6, land: 170, gear: 60, patron: 110, knight: 160 };
export type Yardstick = typeof YARDSTICK;
const worthOf = (reward: readonly RewardItem[], by: Yardstick): number => reward.reduce((n, r) => n + r.amount * by[r.kind], 0);
export const purseWorth = (p: Purse, by: Yardstick = YARDSTICK): number =>
  p.coins * by.coins + p.renown * by.renown + p.land * by.land + p.gear.length * by.gear + p.patrons.length * by.patron + p.knights * by.knight;

export interface Plan { offerId: string; kind: QuestKind; ids: string[]; chance: number; net: number; perWeek: number }

/** What sending this party is worth on average, after the tourneys missed while away and, if it fails, while hurt. */
function weigh(state: QuestState, offerId: string, questId: QuestId, party: readonly QuestKnight[], by: Yardstick): Plan | null {
  const seen = previewQuest(state, HOUSE, offerId, party.map((k) => k.id));
  if (!seen.ok) return null;
  const { chance, weeksAway, backWeek, hurtWeeks } = seen.preview;
  const lost = (weeks: readonly number[]): number => { const c = costOfAbsence(party, weeks); return c.coins * by.coins + c.renown * by.renown; };
  const mending = Array.from({ length: hurtWeeks }, (_, i) => backWeek + i);
  const net = chance * worthOf(rewardFor(questId), by) - lost(weeksAway) - (1 - chance) * lost(mending);
  return { offerId, kind: questDef(questId).kind, ids: party.map((k) => k.id), chance, net, perWeek: net / (party.length * (weeksAway.length + (1 - chance) * hurtWeeks)) };
}

/** The best party for each offer on the board, from the knights who suit it most. */
export function plans(state: QuestState, by: Yardstick = YARDSTICK): Plan[] {
  const home = atHome(state, HOUSE);
  return state.offers.flatMap((offer) => {
    const [fewest, most] = questDef(offer.questId).party, ranked = bestFirst(offer.questId, home);
    const options = Array.from({ length: most - fewest + 1 }, (_, i) => weigh(state, offer.id, offer.questId, ranked.slice(0, fewest + i), by)).filter((p): p is Plan => p !== null);
    return options.length ? [options.reduce((a, b) => (b.net > a.net ? b : a))] : [];
  });
}

export interface Tally { sent: number; won: number; knightWeeks: number }
/** A season: each week, send the best paying plan of the kinds this house takes, while it's worth it. */
export function playSeason(seed: number, takes: readonly QuestKind[], weeks = 30, by: Yardstick = YARDSTICK): { state: QuestState; tally: Record<QuestKind, Tally> } {
  const tally = Object.fromEntries(QUEST_KINDS.map((k) => [k, { sent: 0, won: 0, knightWeeks: 0 }])) as Record<QuestKind, Tally>;
  let state = startQuests(seed);
  for (let w = 0; w < weeks; w++) {
    for (;;) {
      const best = plans(state, by).filter((p) => takes.includes(p.kind) && p.net > 0).sort((a, b) => b.perWeek - a.perWeek)[0];
      const sent = best && sendQuest(state, HOUSE, best.offerId, best.ids);
      if (!best || !sent?.ok) break;
      const trip = sent.state.out[sent.state.out.length - 1]!;
      tally[best.kind].sent++; tally[best.kind].knightWeeks += best.ids.length * (trip.backWeek - trip.leftWeek);
      state = sent.state;
    }
    state = endWeek(state, HOUSE);
    for (const n of state.news) if (n.kind === 'returned' && n.success) tally[questDef(n.questId).kind].won++;
  }
  return { state, tally };
}

export interface Findings {
  /** Average worth of a season for a house that takes only this kind, less one that stays home. */
  gain: Record<QuestKind | 'all', number>;
  stayHome: number;
  /** On boards offering two or more kinds, how often each kind on offer was the best pick, for the most in total and per knight per week. */
  bestTotal: Record<QuestKind, number>;
  bestPerWeek: Record<QuestKind, number>;
  won: Record<QuestKind, number>;
}
const byKind = <T>(make: (k: QuestKind) => T): Record<QuestKind, T> => Object.fromEntries(QUEST_KINDS.map((k) => [k, make(k)])) as Record<QuestKind, T>;

export function survey(seeds: number, by: Yardstick = YARDSTICK): Findings {
  const mean = (takes: readonly QuestKind[]): number => { let n = 0; for (let s = 1; s <= seeds; s++) n += purseWorth(playSeason(s, takes, 30, by).state.purse, by); return n / seeds; };
  const stayHome = mean([]), gain = { ...byKind((k) => mean([k]) - stayHome), all: mean(QUEST_KINDS) - stayHome };
  const seen = byKind(() => 0), total = byKind(() => 0), perWeek = byKind(() => 0), sent = byKind(() => 0), won = byKind(() => 0);
  for (let s = 1; s <= seeds; s++) {
    // Boards as they look with everyone at home, so the kinds are compared like for like.
    let state = startQuests(s);
    for (let w = 0; w < 30; w++, state = endWeek(state, HOUSE)) {
      const list = plans(state, by), kinds = new Set(list.map((p) => p.kind));
      if (kinds.size < 2) continue;
      for (const k of kinds) seen[k]++;
      total[list.reduce((a, b) => (b.net > a.net ? b : a)).kind]++;
      perWeek[list.reduce((a, b) => (b.perWeek > a.perWeek ? b : a)).kind]++;
    }
    const { tally } = playSeason(s, QUEST_KINDS, 30, by);
    for (const k of QUEST_KINDS) { sent[k] += tally[k].sent; won[k] += tally[k].won; }
  }
  return { gain, stayHome, bestTotal: byKind((k) => total[k] / seen[k]), bestPerWeek: byKind((k) => perWeek[k] / seen[k]), won: byKind((k) => won[k] / sent[k]) };
}

if (process.env.QUEST_SURVEY) {
  const f = survey(Number(process.env.QUEST_SURVEY)), pc = (n: number): string => `${Math.round(n * 100)}%`;
  console.log(`Staying home: ${Math.round(f.stayHome)}. Taking everything: +${Math.round(f.gain.all)}.`);
  console.table(byKind((k) => ({ 'gain over staying home': Math.round(f.gain[k]), 'won': pc(f.won[k]), 'best pick in total': pc(f.bestTotal[k]), 'best pick per knight-week': pc(f.bestPerWeek[k]) })));
}
