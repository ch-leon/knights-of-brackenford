// src/knights/people/habits.ts — what the traits do away from the saddle, as numbers: training, mending,
// quests and renown. The words are in traits.ts. What a trait does in a joust or a melee isn't here.
//
// Every function takes a plain list of trait ids, so the quests and the house read a knight the same way.
// Imports nothing but types: the quest rules use it without loading the hiring rules.
import type { QuestId } from '../quests/content';
import type { QuestKind } from '../quests/types';

export interface Habit {
  /** What a week's training is multiplied by. */
  training?: number;
  /** Chance of sleeping through a week's training. */
  misses?: number;
  /** The youngest in the house have their training multiplied by this, while this knight is at home. */
  teaches?: number;
  /** What the experience from a competition is multiplied by, if they lost any of it. */
  sulks?: number;
  /** Weeks added to every hurt. Never brings one below a week. */
  hurt?: number;
  /** While they are at home and fit, everyone in the infirmary mends two weeks in one. */
  mends?: true;
  /** What their share of the renown from a competition is multiplied by. */
  renown?: number;
  /** Points of suitability on some quests. Ten points is worth 20% on a quest for one. No `on` means all of them. */
  quest?: { points: number; on?: { kinds?: readonly QuestKind[]; quests?: readonly QuestId[]; /** This many weeks or longer. */ weeks?: number } };
  /** Share of a search's crowns brought back on top. */
  finds?: number;
  /** Weeks added to every quest they are on. */
  wanders?: number;
}

/** Whom a Mother Hen fusses over: this many of the youngest, not counting any hen. */
export const FUSSED_OVER = 2;
/** The least time in the infirmary, however thick the skull. */
const LEAST_HURT = 1;

export const HABITS: Readonly<Record<string, Habit>> = {
  'takes-notes': { training: 1.25 },
  'heavy-sleeper': { misses: 0.2 },
  perfectionist: { training: 1.25, sulks: 0.5 },
  'mother-hen': { teaches: 1.25 },
  'thick-skull': { hurt: -1 },
  'glass-jaw': { hurt: 1 },
  // Winning by more is the joust's half of this one.
  daredevil: { hurt: 1 },
  'healing-hands': { mends: true },
  'crowd-darling': { renown: 1.25 },
  'no-fuss': { renown: 0.75 },
  // The other half of this one, being better in front of a crowd, belongs to the competitions.
  'show-off': { quest: { points: -5 } },
  'dragon-manners': { quest: { points: 10, on: { kinds: ['monster'] } } },
  // The Goose War is a war, on paper.
  geese: { quest: { points: -10, on: { kinds: ['monster'], quests: ['geese'] } } },
  'silver-tongue': { quest: { points: 10, on: { kinds: ['court'] } } },
  'foot-in-mouth': { quest: { points: -10, on: { kinds: ['court'] } } },
  'old-campaigner': { quest: { points: 8, on: { kinds: ['war'], weeks: 4 } } },
  homebody: { quest: { points: -8, on: { kinds: ['war'], weeks: 4 } } },
  'good-nose': { finds: 0.25 },
  'no-direction': { wanders: 1 },
};

export type TraitIds = readonly string[];
/** Every knight's traits, and the habit behind each that has one. */
export const habitsOf = (traits: TraitIds = []): { id: string; habit: Habit }[] => traits.flatMap((id) => { const habit = HABITS[id]; return habit ? [{ id, habit }] : []; });

const times = (traits: TraitIds | undefined, what: 'training' | 'teaches' | 'sulks' | 'renown'): number => habitsOf(traits).reduce((n, { habit }) => n * (habit[what] ?? 1), 1);
export const trainingHabit = (traits?: TraitIds): number => times(traits, 'training');
export const teachingHabit = (traits?: TraitIds): number => times(traits, 'teaches');
export const sulkingHabit = (traits?: TraitIds): number => times(traits, 'sulks');
export const renownHabit = (traits?: TraitIds): number => times(traits, 'renown');
export const missesChance = (traits?: TraitIds): number => habitsOf(traits).reduce((n, { habit }) => Math.max(n, habit.misses ?? 0), 0);
export const mendsOthers = (traits?: TraitIds): boolean => habitsOf(traits).some(({ habit }) => habit.mends);

/** How long this knight is hurt for, when anyone else would be hurt for `weeks`. */
export function hurtWeeksFor(weeks: number, traits?: TraitIds): number {
  return weeks <= 0 ? 0 : Math.max(LEAST_HURT, habitsOf(traits).reduce((n, { habit }) => n + (habit.hurt ?? 0), weeks));
}

/** Points of suitability one habit is worth on this quest. */
export function questPoints({ quest }: Habit, on: { id: QuestId; kind: QuestKind; weeks: number }): number {
  if (!quest) return 0;
  const { kinds, quests, weeks } = quest.on ?? {};
  return !quest.on || kinds?.includes(on.kind) || quests?.includes(on.id) || on.weeks >= (weeks ?? Infinity) ? quest.points : 0;
}

type Party = readonly { traits?: TraitIds }[];
const most = (party: Party, what: 'finds' | 'wanders'): number => Math.max(0, ...party.flatMap((k) => habitsOf(k.traits).map(({ habit }) => habit[what] ?? 0)));
/** Extra crowns this party brings back from a search, to the nearest five. Two good noses find the same treasure. */
export const extraCoins = (party: Party, kind: QuestKind, coins: number): number => (kind === 'search' ? Math.round((coins * most(party, 'finds')) / 5) * 5 : 0);
/** Extra weeks this party is away. Two upside-down maps are no worse than one. */
export const extraWeeks = (party: Party): number => most(party, 'wanders');
