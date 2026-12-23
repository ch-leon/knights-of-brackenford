// src/labs/knights/quests/state.ts — the house the lab plays with, and the seed in its address.
import { KNIGHT_IDS, KNIGHTS } from '../../../art/knights/roster';
import { NAMED_TRAITS } from '../../../knights/house';
import type { QuestKnight } from '../../../knights/quests';
import { QUEST_LAB_HASH } from '../route';

/** The eight named knights. The real house (about 12) comes with the main game. */
export const HOUSE: readonly QuestKnight[] = KNIGHT_IDS.map((id) => ({ id, name: KNIGHTS[id].name, stats: KNIGHTS[id].stats, traits: NAMED_TRAITS[id] }));

/** `#questlab?seed=12`. A missing or silly seed gives the fallback. */
export function seedFromHash(hash: string, fallback: number): number {
  const seed = Number(new URLSearchParams(hash.split('?')[1] ?? '').get('seed') || NaN);
  return Number.isInteger(seed) && seed > 0 && seed < 1e6 ? seed : fallback;
}
export const hashFor = (seed: number): string => `${QUEST_LAB_HASH}?seed=${seed}`;
/** A different game, the same one every time from the same seed. */
export const nextSeed = (seed: number): number => (seed * 7919 + 104_729) % 99_991 + 1;

/** Add or drop a knight, keeping to the most who can go. On a quest for one, a tap swaps. */
export function togglePick(picked: readonly string[], id: string, most: number): string[] {
  if (picked.includes(id)) return picked.filter((p) => p !== id);
  return most === 1 ? [id] : picked.length < most ? [...picked, id] : [...picked];
}
