// src/knights/homecoming/content.ts — what is said as your knights come home, and which prizes stay in the village.
import type { CompetitionId } from '../tourney';

/** Prizes that move in. The art is in src/art/knights/village/keepsakes.ts. */
export const KEEPSAKES = [
  'goose', 'cheese', 'pig', 'mask', 'cup', 'goat',
  'boots', 'bigcup', 'plaque', 'hedge', 'colours', 'roses', 'plank', 'chair', 'pie', 'egg', 'bust', 'scarecrow', 'mudflag', 'fort', 'parrot',
] as const;
export type KeepsakeId = (typeof KEEPSAKES)[number];

/** Win one of these and its prize lives in the village from then on. */
export const PRIZE_OF: Partial<Readonly<Record<CompetitionId, KeepsakeId>>> = {
  goose: 'goose', cheese: 'cheese', pigfair: 'pig', stranger: 'mask', quarterday: 'cup', grand: 'goat',
  novices: 'boots', heavies: 'bigcup', grudge: 'plaque', neighbours: 'hedge', banners: 'colours', garden: 'roses', bridge: 'plank', ogre: 'chair',
  pies: 'pie', dragons: 'egg', poetry: 'bust', hats: 'scarecrow', melee: 'mudflag', castle: 'fort', popinjay: 'parrot',
};
/** What a quest sends home on the cart. None of it stays: the house has already put it to use. */
export const QUEST_CARGO = ['luggage', 'turf', 'scroll', 'gear', 'chest'] as const;
export type Cargo = KeepsakeId | (typeof QUEST_CARGO)[number];

/** Follows the winner's name, or several names, so no "is" or "was" about them. 70 characters at most. */
export const WINS: Partial<Readonly<Record<CompetitionId, string>>> = {
  goose: 'won the goose. It lives here now, and it has opinions.',
  cheese: 'won the cheese. The hens have been told.',
  pigfair: 'won the Pig Fair. One of the pigs came too.',
  stranger: 'beat the Masked Stranger and kept the mask. The baker looks pale.',
  quarterday: 'won the cup. Somebody find it a shelf.',
  grand: 'won the Grand Tourney. Somebody has already named a goat.',
  novices: 'won the Squeaky Boots Cup. You can hear it coming.',
  heavies: 'won the Immovable Cup. The horses would like a chair.',
  grudge: 'had the last word. It was quite a long one.',
  neighbours: 'won. The hedge could not be reached for comment.',
  banners: 'won the Clash of Banners, creases and all.',
  garden: 'charmed the Duke, and missed the roses.',
  bridge: 'held the bridge. Most of it is still there. This is the rest.',
  ogre: 'minded the ogre’s bridge. The ogre would like his chair back.',
  pies: 'won the Pie-Off. Nobody mention supper.',
  dragons: 'won the Dragon Dash. The dragon has been returned, mostly.',
  poetry: 'won the Poetry Slam. There may be an encore.',
  hats: 'won the Hat Shoot. The verger is fine.',
  melee: 'won the field, and brought most of it home.',
  castle: 'took the castle, and quite a lot of it is stuck in their hair.',
  popinjay: 'won the Popinjay. The parrot is taking it badly.',
};
/** For a competition nobody has written a line for yet. */
export const ANY_WIN = 'won, and will be telling everybody.';

/** After a quest that went well, by what is on the cart. */
export const QUEST_WINS: Readonly<Record<(typeof QUEST_CARGO)[number] | 'nothing', string>> = {
  luggage: 'did it, and brought somebody home. There is luggage.',
  turf: 'did it, and won some land. This is a bit of it.',
  scroll: 'did it, and made a friend with money. It is in writing.',
  gear: 'did it, and found something sharp in a hole.',
  chest: 'did it, and got paid. Actually paid.',
  nothing: 'did it. The story gets longer every time.',
};
/** After a quest that didn't. */
export const QUEST_LOSSES: readonly string[] = [
  'came home without it. Best not to ask what “it” was.',
  'came home the long way, by way of a ditch.',
  'came home. That is the good news.',
];

/** Riding out for a competition. {title} is its name, with a small "the". */
export const OFF_TO = 'rode out for {title}.';
/** Riding out on a quest. {weeks} is "2 weeks". */
export const OFF_QUESTING: readonly string[] = [
  'rode out. Back in {weeks}, or there will be a letter.',
  'rode out. Back in {weeks}. Somebody has forgotten the sandwiches.',
  'rode out, looking brave until the first bend. Back in {weeks}.',
];

export const LOSSES: readonly string[] = [
  'came home on foot. The horse insisted.',
  'came home the long way, so nobody would ask.',
  'came home wearing most of the field.',
  'would rather not talk about it. The hen would.',
];
