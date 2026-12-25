// src/knights/game/moods.ts — how each family feels about living here, and why. Nothing sets a mood. It is added up each time
// from how things stand and from the long memory, so to move one, write a fact with the family in `to` (`putOnRecord`) and give
// its kind a row in MOOD_MOVES. The numbers and words are src/knights/families/moods.ts.
import { BRINGS, BRINGS_WORDS, FAMILIES, MOOD, MOOD_MOVES, MOOD_TEXT, MOOD_WORDS, type FamilyId, type MoodWord } from '../families';
import { SEASON, turnOf } from '../house';
import { involving, strength, tell } from '../memory';
import { helps, livesHere, nextTo } from './brings';
import { homeOf, settlerIn } from './families';
import type { Game } from './systems';

export interface MoodReason { text: string; points: number }
export interface Mood { /** 0 to 100. */ now: number; word: MoodWord; /** Whatever moves it most first. With where they started, they add up to `now`, unless that is past either end. */ reasons: MoodReason[] }

export const moodWord = (now: number): MoodWord => MOOD_WORDS[Math.max(0, Math.min(MOOD_WORDS.length - 1, Math.floor(now / MOOD.step)))]!;

/** What is so today, without anybody having done anything in particular. */
function standing(game: Game, id: FamilyId): MoodReason[] {
  const s = settlerIn(game, id), turn = turnOf(game.house), out: MoodReason[] = [];
  if (!s) return out;
  const { friend, foe } = FAMILIES[id], seasons = (since: number): number => Math.floor((turn - since) / SEASON.weeks);
  if (homeOf(game, id)) {
    const years = Math.min(MOOD.years, seasons(s.settled ?? s.since));
    out.push({ text: MOOD_TEXT.home, points: MOOD.home });
    if (years) out.push({ text: MOOD_TEXT.years(years), points: years * MOOD.year });
    // Hobb has never paid anybody, so what the others pay is only gossip to him.
    const { felt, dues } = game.estate, weeks = id === 'hobb' ? 0 : Math.min(Math.abs(felt), turn - (s.settled ?? s.since));
    if (weeks && felt < 0) out.push({ text: MOOD_TEXT.heavy(weeks, dues !== 'heavy'), points: weeks * MOOD.heavy });
    if (weeks && felt > 0) out.push({ text: MOOD_TEXT.light(weeks, dues !== 'light'), points: weeks * MOOD.light });
  } else {
    const long = seasons(s.since) - 1;
    if (long > 0) out.push({ text: MOOD_TEXT.barn(long), points: long * MOOD.barn });
  }
  if (friend && settlerIn(game, friend)) out.push({ text: MOOD_TEXT.friend(FAMILIES[friend].name), points: MOOD.friend });
  if (foe && settlerIn(game, foe)) out.push({ text: (FAMILIES[foe].one ? MOOD_TEXT.foeOne : MOOD_TEXT.foe)(FAMILIES[foe].name), points: MOOD.foe });
  if (id !== 'cole' && game.estate.felt >= 0 && helps(game, 'cole') && Math.ceil(turn / SEASON.weeks) > Math.ceil((settlerIn(game, 'cole')?.settled ?? turn) / SEASON.weeks)) out.push({ text: BRINGS_WORDS.cole, points: BRINGS.cole.mood });
  return out;
}

/** What you have done to them, or let happen, as far as it is still felt. */
function remembered({ memory, house }: Game, id: FamilyId): MoodReason[] {
  const turn = turnOf(house);
  return involving(memory, { person: id }).flatMap((f): MoodReason[] => {
    const points = f.to.people.includes(id) ? (MOOD_MOVES[f.what] ?? 0) * strength(f, turn) : 0;
    return points ? [{ text: tell(memory, f, house.colours, id), points }] : [];
  });
}

const known = new WeakMap<Game, Map<FamilyId, Mood>>();
/** How this family feels, and every reason for it. */
export function moodOf(game: Game, id: FamilyId): Mood {
  let all = known.get(game);
  if (!all) known.set(game, all = new Map());
  let mood = all.get(id);
  if (!mood) {
    const reasons = [...standing(game, id), ...remembered(game, id)].map((r) => ({ ...r, points: Math.round(r.points) })).filter((r) => r.points).sort((a, b) => Math.abs(b.points) - Math.abs(a.points));
    const sum = reasons.reduce<number>((n, r) => n + r.points, MOOD.start), { smoke } = BRINGS.brandt;
    if (sum > smoke && livesHere(game, 'brandt') && nextTo(game, 'brandt').includes(id)) reasons.push({ text: BRINGS_WORDS.smoke, points: smoke - sum });
    const now = Math.max(0, Math.min(100, reasons.reduce<number>((n, r) => n + r.points, MOOD.start)));
    all.set(id, mood = { now, word: moodWord(now), reasons });
  }
  return mood;
}
