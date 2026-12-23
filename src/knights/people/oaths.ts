// src/knights/people/oaths.ts — oaths with small print: the one condition a knight may join on, and how to tell
// when it has been broken. Agree to it and they come cheaper. The numbers are OATHS in tuning.ts, and what
// happens to the house is src/knights/game/oaths.ts.
//
// To add one, add a row that the game can check for itself from the Facts. Writing one: `says` is the knight
// talking, `broken` is the argument afterwards ({name} is the knight, {who} whoever it is about), and `rule` is the
// small print in plain words. Call everybody "they". Tone: docs/hub/tone.md, in armour.
import type { BuildingId } from '../../art/knights/village/catalogue';
import type { QuestKind } from '../quests/types';
import type { CompetitionId } from '../tourney/content';
import type { Recruit } from './recruit';
import { branch, weighted } from './roll';
import { OATHS, type Order } from './tuning';

/** A week as one knight sees it: everything an oath can be about. */
export interface Facts {
  order: Order;
  /** Everybody else in the house. */
  others: readonly { id: string; order: Order }[];
  /** What this knight has been entered in this week. */
  rode: readonly CompetitionId[];
  /** Whether they competed last week too. */
  rodeLastWeek: boolean;
  /** Weeks since they last competed, or since they joined, this one included. */
  idle: number;
  /** The quest they are out on. */
  quest: { id: string; kind: QuestKind } | null;
  hurt: boolean;
  /** Weeks they have lived here, this one included. */
  weeks: number;
  /** What is on this week, whoever goes. */
  on: readonly CompetitionId[];
  /** Wages are owed. */
  owed: boolean;
  creatures: number;
  buildings: readonly BuildingId[];
  /** The house is obeying a decree of the liege's. */
  obeying: boolean;
}

/** Who it was about, or the quest that did it, so that one long war is one argument. */
export interface Breach { who?: string; quest?: string }

interface Oath {
  says: string;
  rule: string;
  broken: string;
  /** Null while it is kept. */
  check(f: Facts): Breach | null;
  /** It is about how the house is, not what anybody does this week, so nobody can swear it while it is already untrue. */
  standing?: boolean;
  /** Traits that make a knight likelier to ask for it. */
  likes?: readonly string[];
  /** Classes and traits it makes no sense on. */
  not?: readonly string[];
}

const YES: Breach = {};
const when = (broken: boolean): Breach | null => (broken ? YES : null);
const about = (other: { id: string } | undefined): Breach | null => (other ? { who: other.id } : null);
const went = (f: Facts, ...ids: readonly CompetitionId[]): boolean => ids.some((id) => f.rode.includes(id));

const ROWS = {
  archers: { says: 'I will not share a roof with an Archer. They know what they did.', rule: 'No Archers in the house.',
    broken: '{name} swore never to share a roof with an Archer, and {who} is under it. {name} has moved their bed into the yard.',
    check: (f) => about(f.others.find((o) => o.order === 'Archer')), standing: true, likes: ['barn-door'], not: ['Archer'] },
  only: { says: 'There is one of my sort in a house, and it is me.', rule: 'Nobody else of their class in the house.',
    broken: '{name} swore to be the only one of their sort here, and {who} makes two. {name} has stopped passing the salt.',
    check: (f) => about(f.others.find((o) => o.order === f.order)), standing: true, likes: ['show-off'] },
  crowd: { says: `I can remember ${OATHS.crowd} names. After that I start pointing.`, rule: `No more than ${OATHS.crowd} knights in the house.`,
    broken: `{name} swore to live with no more than ${OATHS.crowd} knights. They have started calling everybody "you there".`,
    check: (f) => when(f.others.length + 1 > OATHS.crowd), standing: true, likes: ['lone-wolf', 'no-fuss'], not: ['team-player'] },
  creatures: { says: 'Nothing with scales, claws or opinions sleeps under my roof.', rule: 'No strange lodgers.',
    broken: '{name} swore not to live with creatures, then met one in the corridor. It said good morning, which made it worse.',
    check: (f) => when(f.creatures > 0), standing: true, likes: ['geese'], not: ['dragon-manners'] },
  decrees: { says: 'I bow to my liege. I do not wear his hats.', rule: 'Never obey one of the liege\u2019s decrees.',
    broken: '{name} swore to take no part in his lordship\u2019s ideas, and you said yes to one. {name} has not come out of the stables.',
    check: (f) => when(f.obeying), standing: true, likes: ['foot-in-mouth'] },
  paid: { says: 'Paid in full, every week. I have been told "soon" before.', rule: 'Never owe wages.',
    broken: '{name} swore to be paid on the day. It is the day. {name} is standing beside the empty chest, looking at it, then at you.',
    check: (f) => when(f.owed), standing: true, likes: ['expensive-tastes'] },
  pies: { says: 'I must be home for the Pie-Off. Not nearby. Home.', rule: 'When the Great Pie-Off is on, they enter it or stay at home.',
    broken: '{name} swore to be here for the Pie-Off and was somewhere else. They can still smell the one they missed.',
    check: (f) => when(f.on.includes('pies') && !went(f, 'pies') && (f.rode.length > 0 || f.quest !== null)), likes: ['works-for-pie'] },
  farm: { says: 'I will not ride for a goose. Or near pigs. I had a childhood.', rule: 'Never enter them in Trial by Joust or the Pig Fair Tilt.',
    broken: '{name} swore off farm animals, and you sent them to compete among some. There are feathers, or possibly bristles, in their bed.',
    check: (f) => when(went(f, 'goose', 'pigfair')), likes: ['geese'] },
  melee: { says: 'I do not fight on foot. That is what the horse is for.', rule: 'Never enter them in the Great Muddy Melee.',
    broken: '{name} swore never to fight on foot, and has come home with mud in places armour does not open.',
    check: (f) => when(went(f, 'melee')), likes: ['lone-wolf', 'glass-jaw'], not: ['team-player'] },
  poetry: { says: 'No poems. I will explain why in verse if you make me.', rule: 'Never enter them in the Poetry Slam.',
    broken: '{name} swore never to recite, and has now recited. They would like everyone who was there to move away.',
    check: (f) => when(went(f, 'poetry')), likes: ['no-fuss', 'wobbly-knees'], not: ['show-off'] },
  wars: { says: 'I will fight anybody once. Wars go on and on.', rule: 'Never send them to a war.',
    broken: '{name} swore not to go to war and has written to you from one. The handwriting gets angrier towards the end.',
    check: (f) => (f.quest?.kind === 'war' ? { quest: f.quest.id } : null), likes: ['homebody', 'wobbly-knees'], not: ['old-campaigner'] },
  rest: { says: 'One week on, one week lying down. It is medical.', rule: 'Never enter them in competitions two weeks running.',
    broken: '{name} swore not to compete two weeks running. They have brought a note from the physician, in their own handwriting.',
    check: (f) => when(f.rodeLastWeek && f.rode.length > 0), likes: ['heavy-sleeper', 'glass-jaw'], not: ['daredevil'] },
  idle: { says: 'I did not buy a lance to lean on it.', rule: `Enter them in something at least once every ${OATHS.idle} weeks.`,
    broken: `{name} was sworn a competition every ${OATHS.idle} weeks and has had none. They have been jousting the washing.`,
    check: (f) => when(f.idle >= OATHS.idle && !f.rode.length && !f.quest && !f.hurt), likes: ['daredevil', 'crowd-darling'], not: ['heavy-sleeper'] },
  quarterday: { says: 'Every Quarter-Day, I ride. My mother comes to those.', rule: 'Enter them in every Quarter-Day Tourney, if they are fit.',
    broken: '{name} was sworn a place in every Quarter-Day Tourney. Their mother turned up, with a banner and sandwiches for six.',
    check: (f) => when(f.on.includes('quarterday') && !went(f, 'quarterday') && !f.hurt), likes: ['crowd-darling', 'show-off'], not: ['no-fuss'] },
  tavern: { says: 'There will be a tavern. I can wait. Not long.', rule: `A tavern in the village within ${OATHS.tavern} weeks, and from then on.`,
    broken: '{name} was sworn a tavern. There is no tavern. {name} is sitting where it ought to be, holding a mug.',
    check: (f) => when(f.weeks > OATHS.tavern && !f.buildings.includes('tavern')), standing: true, likes: ['sunny'] },
} satisfies Record<string, Oath>;

export type OathId = keyof typeof ROWS;
export const OATH_TEXT: Readonly<Record<OathId, Oath>> = ROWS;
export const OATH_IDS = Object.keys(ROWS) as OathId[];
export const isOathId = (v: unknown): v is OathId => typeof v === 'string' && OATH_IDS.some((id) => id === v);

/** An oath somebody here is living by. Kept on the knight, so it is saved with them and leaves with them. */
export interface Sworn {
  id: OathId;
  /** The turn it was sworn. */
  since: number;
  /** Crowns it took off the fee. Paying them after all buys the knight out of it. */
  saved: number;
  /** The last turn it was broken, if it has been. */
  broke?: number;
  /** The first turn they are over it. Nobody sulking trains. */
  sulk?: number;
  /** Who it was about, by name: they may have left since. */
  who?: string;
  /** The quest that broke it, so the same one doesn't do it twice. */
  quest?: string;
  /** The last turn they competed. */
  rode?: number;
}

export interface OathOffer { id: OathId; /** The fee, if you agree to it. */ fee: number; saved: number }

/** What this stranger would like in writing, or null. Always the same answer, on dice of its own, so nobody's face or price moves. */
export function oathOf(r: Pick<Recruit, 'seed' | 'order' | 'traits' | 'fee'>): OathOffer | null {
  const dice = branch(r.seed, 'oath');
  if (dice.next() >= OATHS.chance) return null;
  const fits = OATH_IDS.filter((id) => !OATH_TEXT[id].not?.some((n) => n === r.order || r.traits.includes(n)));
  const id = weighted(dice, Object.fromEntries(fits.map((o) => [o, OATH_TEXT[o].likes?.some((t) => r.traits.includes(t)) ? OATHS.likes : 1])) as Partial<Record<OathId, number>>);
  const saved = Math.max(OATHS.step, Math.round((r.fee * OATHS.off) / OATHS.step) * OATHS.step);
  return saved < r.fee ? { id, saved, fee: r.fee - saved } : null;
}

/** The argument, once it is broken. */
export const argument = ({ id, who }: Pick<Sworn, 'id' | 'who'>, name: string): string => OATH_TEXT[id].broken.split('{name}').join(name).split('{who}').join(who ?? 'somebody');
export const sulking = (k: { oath?: Sworn }, turn: number): boolean => (k.oath?.sulk ?? 0) > turn;
