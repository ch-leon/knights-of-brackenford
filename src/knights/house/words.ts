// src/knights/house/words.ts — everything the house rules say to the player.
import { STAT_NAMES, type StatId } from '../../art/knights/roster';

const weeks = (n: number): string => (n === 1 ? '1 week' : `${n} weeks`);

export const WORDS = {
  stat: (name: string, stat: StatId, points: number, why: string): string => `${name}: ${STAT_NAMES[stat]} +${points} (${why})`,
  training: 'training',
  noTraining: 'Nobody trained. The knights are sitting on the fence until they are paid.',
  wages: (n: number): string => `Wages for ${n === 1 ? '1 knight' : `${n} knights`}`,
  backPay: 'Back pay. The knights are speaking to you again.',
  unpaid: (owed: number): string => `The purse is all but empty and ${owed} crowns of wages are owed. Word gets round.`,
  hurt: (name: string, n: number, why: string): string => `${name} is hurt for ${weeks(n)} (${why})`,
  fit: (name: string): string => `${name} is out of the infirmary, and has been told not to do that again.`,
  joined: (title: string): string => `${title} joined the house`,
  waiting: (title: string): string => `${title} is here to join, but every bed is taken. They will wait for one.`,
  land: (fields: number, rent: number): string => `The house now holds ${fields === 1 ? '1 field' : `${fields} fields`}, for ${rent} crowns a week in rent`,
  rent: (fields: number): string => `Rent from ${fields === 1 ? '1 field' : `${fields} fields`}`,
  patron: (who: string, gift: number): string => `Your house has a patron: ${who}. ${gift} crowns at the end of every season.`,
  patronAgain: (who: string, gift: number): string => `Your patron thinks even more of you: ${who}. ${gift} crowns a season from now on.`,
  gift: (who: string): string => `A gift from your patron: ${who}`,
  found: (name: string, find: string): string => `${name} kept ${find}`,
  left: (title: string): string => `${title} packed a bag and left`,
  raise: (name: string, from: number, to: number): string => `${name} now asks ${to} crowns a week, up from ${from}`,
  village: 'Work in the village',
  keep: 'Rent from the keep\'s lands',
  sold: (building: string): string => `The ${building} came down, and some of it was sold`,
  result: 'Competition',
  jousts: (name: string, ridden: number, won: number): string => `${name} rode ${ridden} and won ${won}`,
  named: (known: string): string => `It has stuck: ${known}`,
  no: {
    stranger: 'Pick knights from your own house.',
    nobody: 'Pick who goes.',
    twice: 'A knight can only go once.',
    hurt: (name: string, n: number): string => `${name} is in the infirmary for another ${weeks(n)}.`,
    busy: (name: string, title: string): string => `${name} is already busy: ${title}.`,
    poor: (cost: number, crowns: number): string => `That costs ${cost} crowns and you have ${crowns}.`,
    full: (most: number): string => `The house is full. There are only ${most} beds.`,
    already: (name: string): string => `${name} already lives here.`,
    noName: 'Nobody is calling them that.',
    owing: 'Nobody will join a house that owes wages.',
    last: 'You can\'t send your last knight away. Who would answer the door?',
  },
} as const;
