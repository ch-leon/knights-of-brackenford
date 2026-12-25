// src/knights/families — who comes to live on your land: what they are like and how often they come. docs/knights/land.md is
// the page for it. What they do in the game is src/knights/game/families.ts, and how they look is src/art/knights/village/.
export { FAMILIES, FAMILY_IDS, isFamilyId, type FamilyId } from './content';
export { MOOD, MOOD_MOVES, MOOD_NAMES, MOOD_TEXT, MOOD_WORDS, type MoodWord } from './moods';
export { AFFAIRS, affair, AFFAIR_IDS, chapter, type Affair, type AffairAnswer, type AffairId, type Chapter, type Side } from './affairs';
export { BRINGS, BRINGS_WORDS, DOES, TROUBLE } from './brings';
export { FAMILIES_TUNING } from './tuning';
export type { FamiliesState, Family, GoneWhy, Leaver, Settler, Soul, Trade } from './types';
export { FAMILY_WORDS } from './words';
