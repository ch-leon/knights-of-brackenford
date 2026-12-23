// src/knights/quests/storyline.ts — which part of a story comes next, and what it remembers. The words and
// the links are in stories.ts. Pure, like quests.ts, which asks this file what may go on the board.
import { QUESTS, type QuestId } from './content';
import { AGAIN, FOLLOWS, type Follows } from './stories';
import { QUEST_TUNING } from './tuning';
import type { Ending, QuestState, StoryMemory } from './types';

const LINKS = Object.entries(FOLLOWS) as [QuestId, readonly Follows[]][];
const linksTo = (questId: QuestId): readonly Follows[] => (FOLLOWS as Partial<Record<QuestId, readonly Follows[]>>)[questId] ?? [];

/** The part that follows this ending, if the story goes on. */
export const nextPart = (questId: QuestId, ending: Ending): QuestId | undefined =>
  LINKS.find(([, from]) => from.some((f) => f.quest === questId && f.ending === ending))?.[0];

/** The first part of the story this quest belongs to, or null for a quest that stands alone. */
export function storyOf(questId: QuestId): QuestId | null {
  const before = linksTo(questId)[0]?.quest;
  if (before) return storyOf(before);
  return nextPart(questId, 'success') ?? nextPart(questId, 'failure') ? questId : null;
}
/** 1 for a first part, or for a quest that stands alone. */
export function partNumber(questId: QuestId): number {
  const before = linksTo(questId)[0]?.quest;
  return before ? partNumber(before) + 1 : 1;
}

/** What a story is waiting to post, and since when it could. */
function pending(memory: StoryMemory | undefined): { questId: QuestId; from: number } | null {
  const last = memory?.last, questId = last && nextPart(last.questId, last.ending);
  return questId ? { questId, from: last.week + QUEST_TUNING.board.storyGap } : null;
}

/** Whether a story lets this quest on the board: a first part only while its story isn't under way, a later part only when it's next. */
export function isOpen(state: QuestState, questId: QuestId): boolean {
  const first = storyOf(questId);
  if (!first) return true;
  const next = pending(state.stories[first]);
  return questId === first ? !next : next?.questId === questId && next.from <= state.week;
}

/** Next parts that haven't been offered yet, longest waiting first. One that was offered and ignored takes its turn with everything else. */
export function dueParts(state: QuestState): QuestId[] {
  return Object.values(state.stories).flatMap((memory) => {
    const next = pending(memory);
    return next && next.from <= state.week && (state.resting[next.questId] ?? 0) <= memory!.last!.week ? [next] : [];
  }).sort((a, b) => a.from - b.from).map((n) => n.questId);
}

/** Write down how a part ended. `more` says whether another part follows. */
export function remember(state: QuestState, questId: QuestId, ending: Ending, names: readonly string[]): { stories: QuestState['stories']; more: boolean } {
  const first = storyOf(questId);
  if (!first) return { stories: state.stories, more: false };
  const more = !!nextPart(questId, ending), told = state.stories[first]?.told ?? 0;
  const memory: StoryMemory = more ? { told, last: { questId, ending, week: state.week, names } } : { told: told + 1, last: null };
  return { stories: { ...state.stories, [first]: memory }, more };
}

// ── What the board says ────────────────────────────────────────────────────

/** The pitch, which changes when a story comes round again. */
export function pitchFor(state: QuestState, questId: QuestId): string {
  return (state.stories[questId]?.told ? AGAIN[questId] : undefined) ?? QUESTS[questId].pitch;
}

/** How the last part went and who was there, for a quest that follows one. Null for any other. */
export function recallFor(state: QuestState, questId: QuestId): string | null {
  const first = storyOf(questId), last = first && state.stories[first]?.last;
  const link = last && linksTo(questId).find((f) => f.quest === last.questId && f.ending === last.ending);
  return link ? link.recall.split('{before}').join(nameList(last.names)) : null;
}

/** "Torra", "Torra and Bram", "Torra, Bram and Cael". */
export function nameList(names: readonly string[]): string {
  return names.length < 2 ? names[0] ?? '' : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
