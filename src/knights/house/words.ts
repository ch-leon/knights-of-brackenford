// src/knights/house/words.ts — everything the house rules say to the player.
import { STAT_NAMES, type StatId } from '../../art/knights/roster';

const weeks = (n: number): string => (n === 1 ? '1 week' : `${n} weeks`);

export const WORDS = {
  stat: (name: string, stat: StatId, points: number, why: string): string => `${name}: ${STAT_NAMES[stat]} +${points} (${why})`,
  training: 'training',
  overslept: (name: string): string => `${name} slept through training. The bell has asked for a transfer.`,
  mending: (name: string): string => `${name} saw to the infirmary, and everyone in it is mending twice as fast.`,
  cheered: (name: string): string => `The crowd took to ${name}`,
  slippedOff: (name: string): string => `${name} won, then left by the kitchen door`,
  noTraining: 'Nobody trained. The knights are sitting on the fence until they are paid.',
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
