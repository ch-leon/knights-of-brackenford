// src/labs/knights/quests/state.ts — the house the lab plays with, and the seed in its address.
import { KNIGHT_IDS, KNIGHTS, type KnightId } from '../../../art/knights/roster';
import { NAMED_TRAITS } from '../../../knights/house';
import { afterQuest, afterWeek, BONDS, type Cause, type Feeling } from '../../../knights/bonds';
import { atHome, bestFirst, nextPart, QUEST_IDS, QUEST_TUNING, questDef, startQuests, storyOf, type Ending, type QuestKnight, type QuestState } from '../../../knights/quests';
import { diceFor } from '../../../knights/quests/dice';
import { QUEST_LAB_HASH } from '../route';

/** One of each tie to start with, so there is something to see before the first quest. The game itself starts with none. */
const TIES: readonly (readonly [KnightId, KnightId, Feeling, Cause])[] = [['cael', 'iri', 'friends', 'bothLost'], ['torra', 'bram', 'rivals', 'beaten'], ['hesper', 'osric', 'notSpeaking', 'pie']];
function firstTie(id: KnightId): Pick<QuestKnight, 'bond'> {
  const t = TIES.find(([a, b]) => a === id || b === id);
  if (!t) return {};
  const [a, b, feeling, over] = t;
  return { bond: { with: a === id ? b : a, feeling, over, since: 1, ...(feeling === 'friends' ? {} : { until: 1 + BONDS.weeks[feeling] }) } };
}

/** The eight named knights. The real house (about 12) comes with the main game. */
export const HOUSE: readonly QuestKnight[] = KNIGHT_IDS.map((id) => ({ id, name: KNIGHTS[id].name, stats: KNIGHTS[id].stats, traits: NAMED_TRAITS[id], ...firstTie(id) }));

/** Once the week has turned: what the quests that came home, and a week under one roof, did to who gets on with whom. */
export function turnBonds(house: readonly QuestKnight[], state: QuestState): { house: readonly QuestKnight[]; lines: string[] } {
  const { seed, week, news } = state, lines: string[] = [];
  let now = house;
  for (const n of news) {
    if (n.kind !== 'returned') continue;
    const next = afterQuest(now, n.party.map((k) => k.id), n.success, week, diceFor(seed, week, `bonds:${n.questId}`));
    now = next.knights; lines.push(...next.lines.map((l) => l.text));
  }
  const next = afterWeek(now, atHome(state, now).map((k) => k.id), week - 1, diceFor(seed, week, 'bonds'));
  return { house: next.knights, lines: [...lines, ...next.lines.map((l) => l.text)] };
}

/** `#questlab?seed=12`. A missing or silly seed gives the fallback. */
export function seedFromHash(hash: string, fallback: number): number {
  const seed = Number(new URLSearchParams(hash.split('?')[1] ?? '').get('seed') || NaN);
  return Number.isInteger(seed) && seed > 0 && seed < 1e6 ? seed : fallback;
}
export const hashFor = (seed: number): string => `${QUEST_LAB_HASH}?seed=${seed}`;

/** `&after=siege-failure` opens on the next part of that story, as if the quest had just ended that way. Anything else is an ordinary game. */
export function openingFrom(hash: string, seed: number): QuestState {
  const state = startQuests(seed), [quest, ending] = (new URLSearchParams(hash.split('?')[1] ?? '').get('after') ?? '').split('-');
  const questId = QUEST_IDS.find((id) => id === quest), first = questId && storyOf(questId);
  const next = questId && (ending === 'success' || ending === 'failure') ? nextPart(questId, ending) : undefined;
  if (!questId || !first || !next) return state;
  const names = bestFirst(questId, HOUSE).slice(0, questDef(questId).party[0]).map((k) => k.name);
  return {
    ...state, stories: { [first]: { told: 0, last: { questId, ending: ending as Ending, week: state.week - QUEST_TUNING.board.storyGap, names } } },
    offers: [{ id: `${next}-${state.week}`, questId: next, since: state.week, lastWeek: state.week + questDef(next).open - 1 }, ...state.offers.filter((o) => o.questId !== first)],
  };
}
/** A different game, the same one every time from the same seed. */
export const nextSeed = (seed: number): number => (seed * 7919 + 104_729) % 99_991 + 1;

/** Add or drop a knight, keeping to the most who can go. On a quest for one, a tap swaps. */
export function togglePick(picked: readonly string[], id: string, most: number): string[] {
  if (picked.includes(id)) return picked.filter((p) => p !== id);
  return most === 1 ? [id] : picked.length < most ? [...picked, id] : [...picked];
}
