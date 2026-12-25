// src/knights/armoury/horseWords.ts — everything that is said about horses. What happens to them is in horses.ts.
//
// A death is told plainly. Nobody makes a joke in or around it.
import type { HorseNews } from './horses';

/** One each. Where it says a horse does something, horses.ts makes it so. The rest are only the horse. */
export const HABITS = {
  drums: 'Hates drums. Quarter-Days and the Grand Tourney tire it more.',
  biter: 'Bites whoever saddles it, so it is slow to get to know anybody.',
  shadow: 'Follows people about, and is quick to get to know them.',
  careful: 'Watches where it puts its feet. Rarely goes lame.',
  sleeper: 'Sleeps like a dropped sack, and is rested sooner.',
  gates: 'Can open any gate, and does.',
  hats: 'Has eaten two hats, and is looking at yours.',
  puddles: 'Will not walk through a puddle. Will jump one.',
  goose: 'Is best friends with a goose.',
  sighs: 'Sighs when anybody gets on.',
} as const;
export type HabitId = keyof typeof HABITS;

export const YEARS = (n: number): string => `${n} years old`;
export const LAST_SEASON = 'In its last season';

/** What to know before somebody rides this horse. */
export const NOTES = {
  tired: (horse: string): string => `${horse} is Tired: it starts as if spurred once already, and is four times likelier to die out there.`,
  old: (horse: string): string => `${horse} is in its last season, and twice as likely to die out there.`,
  tiredAndOld: (horse: string): string => `${horse} is Tired and in its last season. It is eight times likelier to die out there.`,
  knows: (horse: string, rider: string): string => `${horse} knows ${rider}.`,
} as const;

const weeks = (n: number): string => (n === 1 ? 'a week' : `${n} weeks`);
/** One thing that happened to a horse, for the week's news and the page after an event. No full stop. */
export function horseText({ what, horse, rider, at, weeks: n = 0 }: HorseNews): string {
  switch (what) {
    case 'died': return `${horse} died under ${rider!.name} at ${at!.replace(/^The /, 'the ')}`;
    case 'lame': return `${horse} came home lame, and needs ${weeks(n)} off`;
    case 'lentLame': return `The village horse ${rider!.name} rode went lame. The village will lend another`;
    case 'knows': return `${horse} knows ${rider!.name} now`;
    case 'old': return `${horse} is slowing down. Next season is the last`;
    case 'retired': return `${horse} has been ridden for the last time, and has the field by the village now`;
  }
}

/** The page the event stops for. */
export const DEATH = {
  title: (horse: string): string => horse,
  how: (horse: string, rider: string): string => `${horse} went down as the last lances were cleared, and did not get up. ${rider} stayed until it was over.`,
  crowd: 'The crowd took their hats off, and nobody spoke.',
  risked: (horse: string, why: string): string => `${horse} was ${why} when you sent it out.`,
  stone: 'There will be a stone in the field.',
  go: 'Go on',
} as const;
export const WHY = { tired: 'Tired', old: 'in its last season', both: 'Tired, and in its last season' } as const;
