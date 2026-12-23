// src/knights/feast/content.ts — who gets on with whom at a table, and everything said about it.
//
// {name} is whoever the line is about and {other} is who they sat beside. Any knight can be dropped in, so
// call them "they". Each list is used in turn, a season at a time, so nothing is heard twice running.
import type { Feeling } from '../bonds';
import type { LodgerId } from '../lodgers';
import type { NeighbourId } from '../neighbours';
import type { Order } from '../people';

/** How somebody behaves at a table. It is what everybody else likes or can't stand. */
export const MANNERS = {
  loud: { name: 'Loud', people: 'loud people' },
  quiet: { name: 'Quiet', people: 'quiet people' },
  proper: { name: 'Proper', people: 'proper people' },
  hungry: { name: 'Hungry', people: 'hungry people' },
  odd: { name: 'Odd', people: 'odd people' },
} as const;
export type MannerId = keyof typeof MANNERS;
export const MANNER_IDS = Object.keys(MANNERS) as MannerId[];

export interface Taste { manner: MannerId; likes: MannerId; dislikes: MannerId }

export const ORDER_TASTES: Readonly<Record<Order, Taste>> = {
  Paladin: { manner: 'proper', likes: 'quiet', dislikes: 'loud' },
  Squire: { manner: 'hungry', likes: 'loud', dislikes: 'proper' },
  Archer: { manner: 'quiet', likes: 'odd', dislikes: 'loud' },
  Templar: { manner: 'proper', likes: 'proper', dislikes: 'odd' },
  Crusader: { manner: 'hungry', likes: 'hungry', dislikes: 'quiet' },
  Berserker: { manner: 'loud', likes: 'hungry', dislikes: 'proper' },
  Cleric: { manner: 'quiet', likes: 'hungry', dislikes: 'loud' },
  Commander: { manner: 'loud', likes: 'quiet', dislikes: 'odd' },
};
/** A trait that shows at the table comes before what their class is usually like. */
export const TRAIT_MANNERS: Readonly<Record<string, MannerId>> = {
  'crowd-darling': 'loud', 'show-off': 'loud', hothead: 'loud', 'foot-in-mouth': 'loud',
  'no-fuss': 'quiet', 'cool-head': 'quiet', 'lone-wolf': 'quiet', 'heavy-sleeper': 'quiet',
  'takes-notes': 'proper', perfectionist: 'proper', polishes: 'proper', 'expensive-tastes': 'proper',
  'works-for-pie': 'hungry', 'carrot-pockets': 'hungry', 'good-nose': 'hungry',
  geese: 'odd', 'dragon-manners': 'odd', 'lucky-socks': 'odd', 'no-direction': 'odd',
};
export const PEACE_ORDERS: readonly Order[] = ['Cleric'];
export const PEACE_TRAITS: readonly string[] = ['sunny', 'mother-hen', 'team-player', 'silver-tongue'];

export interface GuestText extends Taste { happy: readonly string[]; cross: readonly string[]; peace?: true }

/** Who they are is in src/knights/neighbours/content.ts. Their one strong opinion is the clue to all of this. */
export const LORDS: Readonly<Record<NeighbourId, GuestText>> = {
  soup: { manner: 'hungry', likes: 'hungry', dislikes: 'quiet', peace: true,
    happy: ['Lady Ottoline watched {other} finish three bowls, and had to be lent a handkerchief.', 'Lady Ottoline and {other} have agreed on the correct depth of a spoon.'],
    cross: ['{other} said nothing at all about the soup. Lady Ottoline heard every word of it.', 'Lady Ottoline asked {other} for an opinion on leeks and got a small nod. She has gone home to lie down.'] },
  hedge: { manner: 'quiet', likes: 'proper', dislikes: 'hungry',
    happy: ['Lord Hubert and {other} drew a line down the tablecloth and both kept to it. He was moved.', '{other} asked before reaching for the salt. Lord Hubert calls it the finest evening of his life.'],
    cross: ['{other}\'s elbow crossed onto Lord Hubert\'s side at the second course. He has asked for the table to be surveyed.', '{other} took a roll from Lord Hubert\'s plate. He is planting something around the plate.'] },
  cows: { manner: 'odd', likes: 'quiet', dislikes: 'proper',
    happy: ['Lady Prudence says {other} listens the way a cow listens. There is no higher praise.', 'Lady Prudence told {other} the names of all sixty cows. {other} did not get away, and she took it for interest.'],
    cross: ['{other} said cows have no place indoors. The cow, who was indoors, heard.', '{other} asked Lady Prudence which fork is for beef. It went very badly from there.'] },
  noon: { manner: 'quiet', likes: 'quiet', dislikes: 'loud',
    happy: ['Lord Fabian fell asleep on {other}\'s shoulder before the soup, and says it was a wonderful party.', 'Lord Fabian and {other} did not speak for four hours. He would like to do it again.'],
    cross: ['{other} told a story with a bang in it. Lord Fabian was asleep at the time, and then he was not.', '{other} sang. Lord Fabian put a loaf on each ear.'] },
  bills: { manner: 'proper', likes: 'proper', dislikes: 'hungry',
    happy: ['Lady Wilhelmina and {other} counted the peas together. There were enough.', 'Lady Wilhelmina found {other}\'s napkin folded in exact quarters. She has made a note, in ink.'],
    cross: ['{other} had eleven rolls. Lady Wilhelmina knows, because the bill came the next morning.', '{other} ate the last pie while Lady Wilhelmina was still writing it down.'] },
  moon: { manner: 'odd', likes: 'odd', dislikes: 'proper',
    happy: ['Lord Barnaby told {other} what the moon is up to. {other} had suspected it for years.', 'Lord Barnaby and {other} spent the pudding course under the table, where the moon can\'t see.'],
    cross: ['{other} told Lord Barnaby that the moon is a rock. He asked who had paid them to say so.', '{other} opened the curtains. Lord Barnaby has gone home by a route he won\'t discuss.'] },
  blunt: { manner: 'loud', likes: 'loud', dislikes: 'proper',
    happy: ['Lady Euphemia and {other} told each other the truth all evening. The plates will be replaced.', '{other} said the wine was horrible, out loud. Lady Euphemia stood up and clapped.'],
    cross: ['{other} said everything was lovely. Lady Euphemia called for a doctor.', 'Lady Euphemia asked {other} if the gravy was lumpy. {other} said it had character. She left before pudding.'] },
};
/** What they are called in the middle of a sentence. */
export const LORD_SHORT: Readonly<Record<NeighbourId, string>> = {
  soup: 'Lady Ottoline', hedge: 'Lord Hubert', cows: 'Lady Prudence', noon: 'Lord Fabian', bills: 'Lady Wilhelmina', moon: 'Lord Barnaby', blunt: 'Lady Euphemia',
};

export const LODGER_GUESTS: Readonly<Record<LodgerId, GuestText>> = {
  dragon: { manner: 'loud', likes: 'loud', dislikes: 'proper',
    happy: ['Nobody could hear the dragon hiccup over {other}. It has never been so happy.', 'The dragon lit the candles, on request, and {other} cheered every one.'],
    cross: ['{other} passed the dragon a handkerchief every time. That was eleven handkerchiefs, all now ash.', 'The dragon hiccuped into the gravy. {other} looked at it. It can\'t stop thinking about the look.'] },
  griffin: { manner: 'hungry', likes: 'proper', dislikes: 'odd',
    happy: ['{other} wore a very good hat to dinner. The griffin has had a perfect night, and has a very good hat.', 'The griffin laid its head in {other}\'s lap and was too heavy to be moved until morning.'],
    cross: ['{other} brought no hat. The griffin ate the flowers, to make a point.', '{other} stared at the griffin. The griffin stared back. The griffin won, but it was a long dinner.'] },
  key: { manner: 'proper', likes: 'quiet', dislikes: 'loud',
    happy: ['The key talked at {other} from the soup to the cheese. The key says it was a lovely chat.', '{other} let the key finish a sentence. It is not used to that and has written it down.'],
    cross: ['{other} talked over the key. The key has locked the cheese away, and won\'t say in what.', 'The key corrected {other} four times. {other} used it to open a bottle.'] },
  lady: { manner: 'quiet', likes: 'odd', dislikes: 'loud',
    happy: ['The Grey Lady and {other} compared the best places to be sad in. They are going to visit three.', 'The Grey Lady laughed at something {other} said. Every candle went out, but nicely.'],
    cross: ['{other} asked the Grey Lady to pass the salt. It went through her. So did the evening.', '{other} shouted a toast through the Grey Lady, and then a second one, to see if it did that again.'] },
};

export const LIEGE_GUEST: GuestText & { name: string } = {
  name: 'your liege', manner: 'loud', likes: 'proper', dislikes: 'hungry',
  happy: ['Your liege told {other} his four best ideas. {other} said "Remarkable" four times, which was the right number.', '{other} laughed at your liege\'s joke in the correct place. He has asked for {other} to be painted.'],
  cross: ['{other} reached the good end of the ham before your liege did. There was a silence. There is still a bit of one.', 'Your liege was making a speech. {other} was making a sandwich. People watched the sandwich.'],
};

/** For your own knights, by the sort of person who made or spoiled their evening. */
export const KNIGHT_LINES: Readonly<{ likes: Record<MannerId, readonly string[]>; dislikes: Record<MannerId, readonly string[]> }> = {
  likes: {
    loud: ['{other} told {name} the one about the bishop. {name} will be telling it wrong for years.', '{name} and {other} did all the voices.'],
    quiet: ['{name} talked to {other} for three hours and learnt that {other} is a wonderful listener.', '{name} and {other} looked at the fire together. It was a very good fire.'],
    proper: ['{other} showed {name} what the small fork is for. {name} has kept the small fork.', '{name} said "after you" to {other}, and it went on until the food was cold. They had a lovely time.'],
    hungry: ['{name} and {other} saw off a whole goose. For once, the goose was the one to worry.', '{name} and {other} each had the other\'s seconds.'],
    odd: ['{other} explained the turnip to {name}. {name} will never see it the same way.', '{name} asked {other} one question, and got home at dawn with the answer and a map.'],
  },
  dislikes: {
    loud: ['{other} shouted in {name}\'s good ear. {name} has no good ear now.', '{other} banged the table to make a point, and {name}\'s soup made one too.'],
    quiet: ['{name} told {other} a joke. It is still out there somewhere, waiting.', '{name} ran out of weather to talk to {other} about by the bread.'],
    proper: ['{other} moved {name}\'s elbows for them. Twice.', '{other} told {name} that was the finger bowl. {name} had finished it.'],
    hungry: ['{name} looked away from the plate. {other} did not.', '{other} asked {name} "are you having that?" about everything, including the candle.'],
    odd: ['{other} would not say what was in the bag. {name} spent the evening sitting beside the bag.', '{other} read {name}\'s fortune in the gravy. It wasn\'t good, and nor was the gravy.'],
  },
};
export const TIE_LINES: Readonly<Record<Feeling, readonly string[]>> = {
  friends: ['{name} and {other} laughed at one word all night. The word was "trousers". Nobody else was told why.', '{name} and {other} did their song. All eleven verses.'],
  rivals: ['{name} and {other} raced through every course. Neither of them tasted anything.', '{name} and {other} arm-wrestled for the last pie, and somebody else ate it.'],
  notSpeaking: ['{name} asked the ham to tell {other} to pass the salt. The ham was no help.', '{name} and {other} built a wall between them, mostly out of bread.'],
};
export const CHANGED = {
  mended: ['{peace} sat between {name} and {other} and made them share one pudding with two spoons. They are friends.', 'With {peace} in the middle, {name} and {other} ran out of ways not to talk. They are friends again.'],
  friends: ['{name} and {other} were last to leave, arm in arm, in the wrong boots. They are friends now.', '{name} and {other} have decided to open an inn together. They won\'t, but they are friends now.'],
  quarrel: ['There was a bun. {name} threw it, or {other} did. They are Not Speaking.', '{name} and {other} each say the other one started the gravy. They are Not Speaking.'],
} as const;

export interface SpreadText { name: string; about: string; opens: string }
export const SPREAD_TEXT = {
  soup: { name: 'Soup and bread', about: 'Honest food for people who already like you.', opens: 'There was soup. There was bread. Someone found a second candle.' },
  roast: { name: 'A proper roast', about: 'People will forgive a lot for crackling.', opens: 'The roast came in on two poles and was clapped all the way down the hall.' },
  works: { name: 'The works', about: 'Nine courses, a clean tablecloth, and a chair with arms in case somebody important comes.', opens: 'There were nine courses. By the sixth, people were undoing things.' },
  pudding: { name: 'The works, and the pudding', about: 'The pudding is a model of your keep, full size in places. It is very hard to stay cross near it.', opens: 'The doors were taken off to get the pudding in. It has a working drawbridge.' },
} as const satisfies Record<string, SpreadText>;
export type SpreadId = keyof typeof SPREAD_TEXT;
export const SPREAD_IDS = Object.keys(SPREAD_TEXT) as SpreadId[];

export const WORDS = {
  paid: (spread: string): string => `A feast: ${spread.toLowerCase()}`,
  done: (happy: number, seated: number): string => `${happy === seated ? 'All' : happy || 'None'} of the ${seated} guests went home from the feast happy`,
  talk: 'Talk of the feast',
  xp: 'the feast',
  left: (name: string): string => `Left under a plate by ${name}`, broke: (name: string): string => `Broken at the feast by ${name}`,
  close: ['Nobody could find the floor afterwards, but everybody agreed it had been a feast.', 'The cook has been thanked, carried round the hall, and put down somewhere.', 'It finished when the last candle did. Odwin has started on the mopping.'],
  no: {
    again: 'One a season. The cook is still lying down.', owing: 'Pay your knights first. They would notice the ham.',
    hosting: 'Not this week. The kitchen is busy with your own tourney.', food: 'Choose what to eat first.',
    poor: (n: number): string => `You are ${n} crowns short`, few: (n: number): string => `Seat ${n} more`,
    feud: 'Still cross with you. Would come for a roast', liege: 'Only gets up for the works', quest: 'Away on a quest', stranger: 'Somebody at the table has gone home. Look again.',
  },
} as const;
