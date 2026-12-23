// src/knights/house/words.ts — everything the house rules say to the player.
import { STAT_NAMES, type StatId } from '../../art/knights/roster';

const weeks = (n: number): string => (n === 1 ? '1 week' : `${n} weeks`);

export const WORDS = {
  stat: (name: string, stat: StatId, points: number, why: string): string => `${name}: ${STAT_NAMES[stat]} +${points} (${why})`,
  training: 'training',
  noTraining: 'Nobody trained. The knights are sitting on the fence until they are paid.',
  duties: {
    tavern: [
      (name: string): string => `${name} minded the tavern, sitting down`,
      (name: string): string => `${name} minded the tavern and told everybody how it happened. Twice.`,
      (name: string): string => `${name} minded the tavern. One stool is now reserved for the bad leg.`,
    ],
    memoirs: [
      (name: string): string => `${name} wrote a chapter of memoirs. The other fellow was much bigger, it says.`,
      (name: string): string => `${name} wrote a chapter of memoirs. There is a dragon in it now.`,
      (name: string): string => `${name} wrote a chapter of memoirs. The falling off has been left out.`,
    ],
    coached: (name: string): string => `coached by ${name}, from a chair`,
    stoodUp: (name: string, pupil?: string): string => (pupil ? `${name} was all set to coach ${pupil}, who had other plans` : `${name} was all set to coach somebody who has since left`),
    no: {
      fit: (name: string): string => `Light duties are for the infirmary, and ${name} isn't in it.`,
      owing: 'Nobody turns up to lessons until they are paid.',
      pupilOut: (name: string): string => `${name} isn't free for lessons this week.`,
      tooGood: (pupil: string, coach: string): string => `${pupil} is too good to be taught by ${coach}, and says so.`,
      taken: (name: string): string => `${name} already has a coach this week. Two would only argue.`,
    },
  },
  wages: (n: number): string => `Wages for ${n === 1 ? '1 knight' : `${n} knights`}`,
  backPay: 'Back pay. The knights are speaking to you again.',
  unpaid: (owed: number): string => `The purse is all but empty and ${owed} crowns of wages are owed. Word gets round.`,
  hurt: (name: string, n: number, why: string): string => `${name} is hurt for ${weeks(n)} (${why})`,
  fit: (name: string): string => `${name} is out of the infirmary, and has been told not to do that again.`,
  joined: (title: string): string => `${title} joined the house`,
  left: (title: string): string => `${title} packed a bag and left`,
  raise: (name: string, from: number, to: number): string => `${name} now asks ${to} crowns a week, up from ${from}`,
  village: 'Work in the village',
  keep: 'Rent from the keep\'s lands',
  sold: (building: string): string => `The ${building} came down, and some of it was sold`,
  result: 'Competition',
  jousts: (name: string, ridden: number, won: number): string => `${name} rode ${ridden} and won ${won}`,
  no: {
    stranger: 'Pick knights from your own house.',
    nobody: 'Pick who goes.',
    twice: 'A knight can only go once.',
    hurt: (name: string, n: number): string => `${name} is in the infirmary for another ${weeks(n)}.`,
    busy: (name: string, title: string): string => `${name} is already busy: ${title}.`,
    poor: (cost: number, crowns: number): string => `That costs ${cost} crowns and you have ${crowns}.`,
    full: (most: number): string => `The house is full. There are only ${most} beds.`,
    already: (name: string): string => `${name} already lives here.`,
    owing: 'Nobody will join a house that owes wages.',
    last: 'You can\'t send your last knight away. Who would answer the door?',
  },
} as const;
