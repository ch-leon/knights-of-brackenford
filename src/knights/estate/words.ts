// src/knights/estate/words.ts — everything the Land page and the week's books say about dues, grain and leaving. Drafts.
import type { MoodWord } from '../families';
import type { DuesId, WeatherId } from './types';

const sacks = (n: number): string => (n === 1 ? '1 sack' : `${n} sacks`);
const families = (n: number): string => (n === 1 ? '1 family' : `${n} families`);

export const ESTATE_WORDS = {
  sacks,
  // Dues.
  dues: {
    light: { name: 'Light', about: 'They grow fonder of you every week, and work harder for it.' },
    fair: { name: 'Fair', about: 'Nobody thanks you, and nobody minds. Old grudges fade.' },
    heavy: { name: 'Heavy', about: 'More crowns now. They mind more every week, and a furious family pays nothing and leaves.' },
  } satisfies Readonly<Record<DuesId, { name: string; about: string }>>,
  each: (crowns: number): string => (crowns ? `Pays ${crowns} crowns a week in dues.` : 'Pays no dues while they feel like this.'),
  set: (d: DuesId): string => `${d === 'light' ? 'Light' : d === 'fair' ? 'Fair' : 'Heavy'} dues, from this week.`,
  locked: 'You have changed them once this season',
  once: 'You can change them once a season.',
  paid: (n: number): string => `Dues from ${families(n)}`,
  sure: 'Tap again. It holds until next season.',
  paying: (n: number): string => `${families(n)} ${n === 1 ? 'pays' : 'pay'}.`,
  empty: (n: number): string => `${n === 1 ? 'One plot stands empty and pays' : `${n} plots stand empty and pay`} nothing.`,
  sulking: (n: number): string => `${n === 1 ? 'One family is' : `${n} families are`} too furious to pay.`,
  rate: (crowns: number): string => `${crowns} a plot`,
  nobodyPays: 'Nobody pays yet. Families start once they have a plot.',
  hobbFree: 'Farmer Hobb pays nothing. He says it was settled years ago, by somebody who is dead.',
  // The town.
  town: 'Families at work in the town',
  runs: (name: string, crowns: number): string => `${name} ${crowns === 1 ? 'makes 1 crown' : `make ${crowns} crowns`} a week here, so your knights are free to train.`,
  runsOne: (name: string, crowns: number): string => `${name} ${crowns === 1 ? 'makes 1 crown' : `makes ${crowns} crowns`} a week here, so your knights are free to train.`,
  at: (place: string, crowns: number): string => `Runs the ${place}: ${crowns} crowns a week`,
  // The harvest and the winter.
  weather: { wet: 'It rained on all of it.', usual: 'The weather behaved.', golden: 'It was golden from end to end.' } satisfies Readonly<Record<WeatherId, string>>,
  harvest: (n: number, w: WeatherId): string => `The harvest is in: ${sacks(n)}. ${w === 'wet' ? 'It rained on all of it.' : w === 'golden' ? 'It was golden from end to end.' : 'The weather behaved.'}`,
  ate: (n: number, left: number): string => `The winter ate ${sacks(n)}. ${left ? `${sacks(left)} left.` : 'That was the last of it.'}`,
  shortBy: (n: number): string => `${sacks(n)} short for the winter. If it runs out, every family drops about a step.`,
  plenty: 'Enough to see everybody through the winter.', after: 'The winter is over, and so is the porridge.',
  prices: 'Grain is cheapest before the harvest, and dearest in the snow.',
  from: (plots: number, hands: number, town: number, w: WeatherId): string => `This harvest: ${plots} from good soil, ${hands} from families lending a hand, ${town} from fields in town. ${w === 'wet' ? 'Then it rained.' : w === 'golden' ? 'Then the sun came out.' : ''}`.trim(),
  buy: (n: number): string => `Buy ${sacks(n)}`,
  short: 'The grain ran out, so what was left was shared. Every family went hungry, and every family noticed.',
  through: 'Everybody got through the winter with something in the bowl.',
  mice: (n: number): string => `There are ${sacks(n)} left over. The mice have been told about the rest.`,
  bought: (n: number): string => `${n} sacks of grain`,
  poor: (crowns: number, has: number): string => `Costs ${crowns} crowns and you have ${has}`,
  enough: 'There is enough already',
  supper: 'Harvest supper',
  supperMore: (n: number): string => `Uses ${sacks(n)}. Every family will remember it`,
  supperEarly: 'After the harvest, in week 9', supperDone: 'You had one this season', supperShort: (n: number): string => `Needs ${n} more ${n === 1 ? 'sack' : 'sacks'} than the winter does`,
  supperNews: 'There was a harvest supper in the big barn. Farmer Hobb made a speech about a turnip, and nobody stopped him.',
  notice: (n: number): string => `${sacks(n)} short for winter`,
  // Leaving.
  packing: (name: string, last: string): string => `${name} means to leave when ${last} ends.`,
  goesTo: (lord: string | null): string => (lord ? `They leave today, and ${lord} takes them in` : 'They leave today, and nobody else has offered'),
} as const;

/** What a mood does today. Say only what the game really does. Hobb has a line of his own, because he never leaves and never pays. */
export const MOOD_MEANS: Readonly<Record<MoodWord, string>> = {
  devoted: 'Runs up to two places in town, better than anybody, and brings in a quarter more at harvest.',
  settled: 'Runs a place in town, so your knights can train, and brings in a little more at harvest.',
  content: 'Does a fair share at harvest, and not a turnip more.',
  grumbling: 'Does half a share at harvest, and tells people about it.',
  furious: 'Does no work and pays no dues, and will leave if it goes on.',
};
export const HOBB_FURIOUS = 'Does no work at all. He won\u2019t leave, and wants you to know it.';
/** On the page of a family who has said so. */
export const LEAVING_WORDS = { in: (weeks: string): string => `Leaving in ${weeks}, unless they feel better.` } as const;
