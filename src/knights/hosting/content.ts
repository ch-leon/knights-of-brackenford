// src/knights/hosting/content.ts — every word about a tourney of your own. What each choice does is in tuning.ts.
// `{house}` is the name of your house.
import type { CompetitionId } from '../tourney/content';
import type { TwistId } from '../tourney/twists';

export interface EventText { label: string; title: string; pitch: string }

/**
 * What can be held at your place, by the competition whose rules it borrows. To add one, add a row: the
 * prizes, the crowd and the screen follow. One the game has no screen for is not offered.
 */
export const EVENTS = {
  quarterday: { label: 'A knockout', title: 'The {house} Cup', pitch: 'Eight riders, your lawn. The lawn has been told to expect the worst.' },
  cheese: { label: 'All ride all', title: 'The {house} Round', pitch: 'Four riders, everyone rides everyone, and nobody goes home until the cheese does.' },
  bridge: { label: 'Hold the bridge', title: 'The Battle of {house} Bridge', pitch: 'One knight against five. You have dug a small stream specially.' },
  pies: { label: 'Pies', title: 'The {house} Pie-Off', pitch: 'Your cook made the pies. Your cook is also the first aid.' },
  dragons: { label: 'Dragons', title: 'The {house} Dash', pitch: 'Four laps of your best field. It was your best field.' },
  poetry: { label: 'Poetry', title: 'The {house} Slam', pitch: 'Verse, in your barn, in front of your cows. The cows have heard worse.' },
  hats: { label: 'Hats', title: 'The {house} Hat Shoot', pitch: 'Your scarecrows, your arrows, and very possibly your windows.' },
  popinjay: { label: 'The parrot', title: 'The {house} Popinjay', pitch: 'A wooden parrot on your tallest pole. It has a better view than you do.' },
} as const satisfies Partial<Record<CompetitionId, EventText>>;
export type EventId = keyof typeof EVENTS;
export const EVENT_IDS = Object.keys(EVENTS) as EventId[];

export interface ChoiceText { label: string; pitch: string }

export const PURSE_TEXT = {
  handshake: { label: 'A handshake', pitch: 'And a little something. Expect beginners, and somebody’s cousin.' },
  proper: { label: 'A proper purse', pitch: 'Decent riders will come. Some will bring their own sandwiches.' },
  heavy: { label: 'A heavy one', pitch: 'Takes two squires to lift. Good riders can hear it from three counties away.' },
  silly: { label: 'A silly one', pitch: 'The best riders in the land, and a steward who has had to sit down.' },
} as const satisfies Record<string, ChoiceText>;
export type PurseId = keyof typeof PURSE_TEXT;

export const GATE_TEXT = {
  free: { label: 'Free', pitch: 'Everybody comes. Everybody. Some of them think it is a wedding.' },
  fair: { label: '1 crown', pitch: 'One crown a head, and children count as one head.' },
  cheeky: { label: '2 crowns', pitch: 'They will pay it if the riders are good. They will mention it either way.' },
} as const satisfies Record<string, ChoiceText>;
export type GateId = keyof typeof GATE_TEXT;

export interface ExtraText extends ChoiceText {
  /** How it went, for the count afterwards. */
  well: string;
  badly: string;
}
export const EXTRA_TEXT = {
  none: { label: 'Nothing', pitch: 'Just the riding. Purists will approve. There are four of them.', well: 'There was nothing else to look at, and nobody could fault it.', badly: '' },
  pies: { label: 'Pie stall', pitch: 'Sells pies. What is in the pies is between the cook and the pies.', well: 'The pie stall sold out by noon.', badly: 'The pie stall gave everybody their money back, for reasons that were soon plain.' },
  minstrels: { label: 'Minstrels', pitch: 'Three minstrels, two lutes, and a song about you.', well: 'The song about you has eleven verses, and most are kind.', badly: 'The minstrels knew one song. It was about somebody else.' },
  bear: { label: 'A judging bear', pitch: 'It only watches. Nobody has told it that it isn’t a judge.', well: 'The bear gave the final a slow nod. People wept.', badly: 'The bear disagreed with a decision and ate the refreshments tent.' },
  dragon: { label: 'A real dragon', pitch: 'The man says it is real. The man would like paying first.', well: 'It was a real dragon! It slept throughout, but you could hear it.', badly: 'It was a goat in a curtain. Half of them wanted their money back.' },
} as const satisfies Record<string, ExtraText>;
export type ExtraId = keyof typeof EXTRA_TEXT;

/** Twists a host could be behind, for jousts. What each does is in src/knights/tourney/twists.ts. Nobody can order fog. */
export const ARRANGED = ['bunting', 'paint', 'breakfast', 'bog', 'hay', 'nephew', 'bishop'] as const satisfies readonly TwistId[];
export type TwistChoice = 'none' | (typeof ARRANGED)[number];
export const NO_TWIST: ChoiceText = { label: 'All above board', pitch: 'A fair field, for once. The herald has asked to see it in writing.' };

/** What people make of your tourney, by its name, from nothing upwards. One more than there are stars. */
export const FAME = [
  'Nobody has heard of it', 'Known in the next village', 'Worth the walk', 'People plan their year round it', 'Dukes ask for seats', 'The one all the others copy',
] as const;

/** By stars, from one. */
export const VERDICTS = ['Several people asked where the tourney was.', 'It happened, and nobody was hurt by the bunting.', 'A good day out. Somebody named a dog after you.', 'They will talk about this until harvest.', 'Grown men cried at the prize-giving, and not all of them had lost.'] as const;

export const WORDS = {
  no: {
    unknown: 'Nobody has heard of your house yet. Come back with {n} renown.',
    again: 'Once a season is plenty. Ask the lawn.',
    late: 'Too late in the season. Everybody is saving themselves for the Grand Tourney.',
    poor: 'You are {n} crowns short.',
    event: 'You can’t hold one of those here.',
    famous: 'A purse that size needs a tourney people have heard of.',
  },
  paid: 'Holding {title}', gate: '{title}: {n} came through the gate', stall: '{title}: pies', damage: '{title}: the refreshments tent',
  mine: '{name} won it, on your own lawn. The purse didn’t have far to go.',
  theirs: '{name} won it and went home telling everyone how generous you are.',
} as const;
