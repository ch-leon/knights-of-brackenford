// src/labs/knights/quests/state.ts — the house the lab plays with, and the seed in its address.
import { KNIGHT_IDS, KNIGHTS } from '../../../art/knights/roster';
import { NAMED_TRAITS } from '../../../knights/house';
import { bestFirst, nextPart, QUEST_IDS, QUEST_TUNING, questDef, startQuests, storyOf, type Ending, type QuestKnight, type QuestState } from '../../../knights/quests';
import { QUEST_LAB_HASH } from '../route';

/** The eight named knights. The real house (about 12) comes with the main game. */
export const HOUSE: readonly QuestKnight[] = KNIGHT_IDS.map((id) => ({ id, name: KNIGHTS[id].name, stats: KNIGHTS[id].stats, traits: NAMED_TRAITS[id] }));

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
