// src/knights/crier/content.ts — every headline and small ad in the Brackenford Crier.
//
// Writing one: `head` is the headline and `under` is the line below it. The words in {braces} that each
// kind may use are listed in TOKENS. Say only what the kind promises: a `loss` might not have been a joust,
// and a `fall` might have hurt them (the Crier adds that itself). Any knight can be dropped in, so call
// them "they". No person ever dies, and
// a horse who does (`horse`) is told plainly. Tone: docs/hub/tone.md, in armour.
import type { CompetitionId } from '../tourney';
import type { QuestKind } from '../quests';
import type { StoryKind } from './types';

export interface CrierLine {
  head: string;
  under: string;
  /** Only for these competitions, or these kinds of quest. They are used before the general ones. */
  on?: readonly (CompetitionId | QuestKind)[];
}

const RIDER = ['name', 'event', 'house'], RIDERS = [...RIDER, 'rival'], QUEST = ['lead', 'quest', 'house'], NOTE = ['house', 'note'];
export const TOKENS: Readonly<Record<StoryKind, readonly string[]>> = {
  win: RIDER, runnerUp: RIDER, loss: RIDER, held: [...RIDER, 'count'], fall: RIDERS, unhorsing: RIDERS, ownSide: RIDERS,
  houseWin: ['event', 'house'], houseLoss: ['event', 'house'], questWon: QUEST, questLost: QUEST,
  unpaid: ['house', 'owed'], horse: NOTE, feast: NOTE, joined: NOTE, left: NOTE, retired: NOTE, retiring: ['name', 'house', 'note'], raise: ['name', 'house', 'note'], fit: ['name', 'house'], quiet: ['house'],
};

export const HEADLINES: Readonly<Record<StoryKind, Readonly<Record<string, CrierLine>>>> = {
  win: {
    grand: { on: ['grand'], head: '{name} wins the Grand Tourney', under: 'Three goats renamed by teatime. More expected.' },
    grandAgain: { on: ['grand'], head: 'Best in the land, and from here', under: '{name} won the Grand Tourney. The Crier always said so, and has burnt the back issues.' },
    quarterday: { on: ['quarterday'], head: '{name} takes Quarter-Day cup', under: 'It holds four pints. This was checked at once.' },
    novices: { on: ['novices'], head: 'Beginner wins thing', under: '{name} lifted the Squeaky Boots Cup. Parents asked to come down off the rope.' },
    heavies: { on: ['heavies'], head: 'Large knight remains on horse', under: '{name} won the Immovable Cup. The horse has asked not to be named.' },
    pigfair: { on: ['pigfair'], head: '{name} triumphs in pig field', under: 'Winner praised from a distance.' },
    grudge: { on: ['grudge'], head: 'Hat defended', under: '{name} has settled the matter. The Crier has no further comment on the hat.' },
    stranger: { on: ['stranger'], head: '{name} beats Masked Stranger', under: 'In other news, the bakery opened late.' },
    goose: { on: ['goose'], head: 'Goose verdict reached', under: 'Justice was done by {name}, on a horse, in time for lunch. The goose declined to comment.' },
    cheese: { on: ['cheese'], head: '{name} wins enormous cheese', under: 'Doorway at {house} to be widened.' },
    garden: { on: ['garden'], head: '{name} wins, politely', under: 'Roses intact. Duke said to be "moved", then said to be asleep.' },
    bridge: { on: ['bridge'], head: 'Bridge held', under: 'All five challengers sent home by {name}. People who wished to cross the bridge are livid.' },
    ogre: { on: ['ogre'], head: 'Ogre returns to tidy bridge', under: '{name} saw off all six. The ogre has left a kind note and some of a sheep.' },
    pies: { on: ['pies'], head: 'Pies lose', under: '{name} ate the lot, and has asked for the word "pie" not to be used until Thursday.' },
    dragons: { on: ['dragons'], head: 'Dragon and {name} come first', under: 'The dragon steered. {name} did the screaming, which the judges thought was excellent.' },
    poetry: { on: ['poetry'], head: 'Poem finishes, crowd weeps', under: '{name} rhymed "sword" with "sword" and brought the tent down. The tent is being put back up.' },
    hats: { on: ['hats'], head: 'Hats fear {name}', under: 'Most of them are now on a fence with an arrow in. Owners may collect them after lunch.' },
    plain: { head: '{name} wins {event}', under: 'Witnesses confirm it was on purpose.' },
    speech: { head: 'Victory for {name}', under: 'The speech after {event} went on longer than {event}.' },
    smug: { head: '{name} wins, mentions it', under: 'Anyone who missed {event} may have it described to them at any hour.' },
    pie: { head: 'Winner!', under: '{event} goes to {name}. The pie stall has named a pie after them. It is not the best pie.' },
  },
  houseWin: {
    neighbours: { on: ['neighbours'], head: 'Hedge is ours', under: '{house} won the argument three a side. The hedge looks smug.' },
    banners: { on: ['banners'], head: '{house} wins Clash of Banners', under: 'Important people clapped. One stood up, though he may have been leaving.' },
    plain: { head: 'Honours go to {house}', under: '{event} was won as a team, and will be retold as individuals.' },
  },
  fall: {
    pigfair: { on: ['pigfair'], head: 'Local knight falls in pigs', under: 'Pigs unhurt.' },
    pigfairAgain: { on: ['pigfair'], head: 'Mud claims {name}', under: '{rival} did the pushing. The field did the rest.' },
    garden: { on: ['garden'], head: 'Duke\'s roses flattened', under: '{name} landed on the good ones. A letter is on its way, and it is beautifully written.' },
    bridge: { on: ['bridge', 'ogre'], head: 'Knight tests river', under: '{name} came off the bridge thanks to {rival}. River reported to be cold.' },
    cheese: { on: ['cheese'], head: '{name} falls near cheese', under: 'The cheese was moved to safety.' },
    grand: { on: ['grand'], head: 'Whole land watches {name} fall off', under: 'The best view was from the front row, which {name} briefly joined.' },
    stranger: { on: ['stranger'], head: 'Stranger floors {name}', under: 'No clue to who it was, beyond the smell of fresh bread.' },
    ground: { head: '{name} finds ground', under: 'It was where they left it. {rival} was a great help.' },
    horse: { head: 'Horse finishes without knight', under: '{name} parted from the horse during {event}. The horse is thought to have the better case.' },
    clatter: { head: 'Loud noise explained', under: 'It was {name}, meeting {rival} and then the grass.' },
    gravity: { head: 'Gravity still working', under: '{name} checked it at {event}, with help from {rival}.' },
    hat: { head: '{name} dismounts early', under: '"I meant to do that," said nobody, after {event}.' },
  },
  runnerUp: {
    grand: { on: ['grand'], head: 'Second best in all the land', under: 'So close for {name}. One goat has been renamed, but only a small one.' },
    plain: { head: 'So close for {name}', under: 'They came second in {event}, and would like everyone to stop saying "so close".' },
    winner: { head: '{name} wins at being second', under: '{event} ended one place too early.' },
    polish: { head: 'Second place for {name}', under: 'Room had been cleared on the shelf for {event}. It now has a plant on it.' },
  },
  ownSide: {
    supper: { head: 'Awkward supper at {house}', under: '{name} beat {rival} at {event}. They live in the same house. Someone pass the salt.' },
    both: { head: '{house} beats {house}', under: '{name} beat {rival}, who shares a wall with them. The wall has heard about it.' },
  },
  held: {
    plain: { head: 'Bridge held, then not', under: '{name} saw off {count} challengers. Then came the next one.' },
    toll: { head: '{count} down, one too many', under: 'A fine stand by {name}, until it stopped being one.' },
  },
  unhorsing: {
    plain: { head: '{rival} removed from horse', under: 'The removal was carried out by {name}. No charge was made.' },
    sky: { head: '{rival} takes to the air', under: 'Launched by {name} at {event}. The landing needs work.' },
    seat: { head: 'Saddle empty after {name} calls', under: '{rival} had been using it.' },
  },
  houseLoss: {
    neighbours: { on: ['neighbours'], head: 'Hedge lost', under: '{house} is said to have never liked it anyway.' },
    banners: { on: ['banners'], head: 'Banner looked lovely', under: 'That is the kindest thing the Crier can say about {house} at the Clash of Banners.' },
    plain: { head: 'Bad day for {house}', under: '{event} went to the other lot, who were very nice about it, which was worse.' },
  },
  loss: {
    plain: { head: '{name} home in time for tea', under: 'Earlier than planned, after {event}.' },
    part: { head: 'Taking part is what counts', under: 'So says {name}, who took part in {event}.' },
    weather: { head: '{name} blames sun', under: 'It was cloudy at {event}. The Crier checked.' },
    shelf: { head: 'No cup for {name}', under: 'The shelf cleared before {event} will be used for jam.' },
  },
  questWon: {
    search: { on: ['search'], head: 'Lost thing found', under: '{lead} led the hunt. It was in the last place they looked. They then stopped looking.' },
    war: { on: ['war'], head: 'War over, washing-up begins', under: '{lead} is back, victorious, and wants to know who moved the good chair.' },
    court: { on: ['court'], head: '{lead} behaves at function', under: 'Not one complaint. The Crier has asked twice.' },
    monster: { on: ['monster'], head: 'Monster dealt with', under: 'Villagers may go back to being frightened of ordinary things. Thanks go to {lead}.' },
    plain: { head: 'Quest succeeds', under: '"{quest}" is over and {house} won. Steward asked to sit down.' },
    back: { head: '{lead} returns in triumph', under: 'The story of "{quest}" can be heard nightly, whether you like it or not.' },
  },
  questLost: {
    search: { on: ['search'], head: 'Thing still lost', under: '{lead} came home without it, and with a limp.' },
    war: { on: ['war'], head: 'War goes to other side', under: 'They had more people, says {lead}. They also had a plan.' },
    court: { on: ['court'], head: 'Incident at function', under: '{lead} has been asked not to describe it, and has described it to everyone.' },
    monster: { on: ['monster'], head: 'Monster wins', under: 'It was said to be gracious about it. {lead} was not.' },
    plain: { head: 'Quest goes badly', under: '"{quest}" is over. {lead} would rather talk about something else.' },
    cart: { head: '{lead} comes home on cart', under: '"{quest}" did not go to plan. The cart did very well.' },
  },
  horse: {
    hats: { head: 'A horse is lost', under: '{note}. The crowd took their hats off, and the lists were quiet.' },
    stone: { head: '{house} loses a horse', under: '{note}. There will be a stone in the field.' },
    walk: { head: 'The long walk home', under: '{note}. The saddle came back on a cart.' },
  },
  unpaid: {
    fence: { head: 'Knights not paid', under: '{house} owes {owed} crowns. The fence is full of people sitting on it.' },
    purse: { head: 'Moth found in purse', under: 'It had the place nearly to itself. {house} owes its knights {owed} crowns.' },
    steward: { head: 'Steward hides behind door', under: 'The knights of {house} are on the other side of it, asking about {owed} crowns.' },
  },
  feast: {
    mop: { head: 'Feast held, mop sent for', under: '{note}. The mop has declined to comment.' },
    invite: { head: 'Crier not invited to feast', under: '{note}. The Crier watched through the window, and has views on the ham.' },
    late: { head: 'Noise explained', under: '{house} held a feast. {note}. The rest of the village went home tired.' },
    bones: { head: 'Dogs report excellent week', under: '{house} held a feast. {note}. So did the dogs.' },
  },
  joined: {
    bed: { head: 'New knight at {house}', under: '{note}. They have already asked about breakfast.' },
    boots: { head: 'Strange boots in the hall', under: '{note}. The boots are staying too.' },
    tour: { head: 'One more for supper', under: '{note}. The tour skipped the leaky bit.' },
  },
  left: {
    bag: { head: '{house} one knight lighter', under: '{note}. The spoons are being counted.' },
    chair: { head: 'Good chair now free', under: '{note}. A queue has formed.' },
  },
  retired: {
    lance: { head: 'Lance hung up at {house}', under: '{note}. There was a supper, and a speech, and more speech.' },
    knees: { head: 'Two knees celebrate', under: '{note}. The knees have asked for years.' },
    horse: { head: 'Horse to live by the sea', under: '{note}. The horse chose the house.' },
  },
  retiring: {
    last: { head: '{name}: one more year', under: '{note}. The stairs were mentioned.' },
    goat: { head: '{name} names the day', under: '{note}. There is talk of a goat, and a chair facing it.' },
  },
  raise: {
    plain: { head: '{name} gets more money', under: '{note}. The steward has gone very quiet.' },
    word: { head: '{name} "had a word"', under: '{note}. That was the word.' },
  },
  fit: {
    plain: { head: '{name} back on feet', under: 'The infirmary has asked for its blanket back.' },
    soup: { head: 'Soup supplies recover', under: '{name} is out of the infirmary.' },
  },
  quiet: {
    nothing: { head: 'Nothing happens', under: 'Full story on every page.' },
    hen: { head: 'Hen looks at man', under: 'Man looked back. It has been that sort of week at {house}.' },
    cloud: { head: 'Cloud seen', under: 'It was shaped a bit like a different cloud.' },
    gate: { head: 'Gate still squeaks', under: 'Everyone at {house} agrees that somebody should do something.' },
    editor: { head: 'Editor has nice lie down', under: 'Readers with news are asked to make some.' },
    turnip: { head: 'Turnip quite big', under: 'Not the biggest. The Crier will be keeping an eye on it.' },
  },
};

/** Added under a story when somebody is hurt. {weeks} is "a week" or "2 weeks". */
export const HURT_NOTES = { rider: '{name} is in the infirmary for {weeks}.', party: 'The infirmary has booked them in for {weeks}.' } as const;

export const ADS: Readonly<Record<string, string>> = {
  helmet: 'For sale: helmet, one careful owner, one careless one.',
  goose: 'Lost: goose. Do not approach. Do not make eye contact. Reward.',
  foundGoose: 'Found: goose. Please. Please come and get it.',
  ladder: 'Ladder wanted. Must be longer than my last ladder. Ask for Wat, in the tree.',
  lute: 'Lute lessons. Also, lute lessons stopped, for a small fee. Apply next door.',
  boots: 'Left boots, various. Will swap for right boots.',
  pie: 'Pies. Ask no questions, get a free pie.',
  horse: 'Horse for sale. Goes. Will not say where.',
  wizard: 'Wizard, semi-retired. Warts moved. Not removed, moved.',
  shield: 'Shields mended while you wait. Please do not wait in front of the archery.',
  moat: 'Swimming in the moat is at your own risk. It has been a warm month and something has hatched.',
  bard: 'Bard available for weddings, feasts and sieges. Knows one song.',
  cat: 'Cat free to good home. Cat will decide what counts as good.',
  dragon: 'Will whoever fed the dragon please collect their sleeve.',
  bell: 'The bell ringer is sorry about Tuesday.',
  cheese: 'Cheese, old. Offers. Bring a cart and a brave friend.',
  sword: 'Sword for sale, nearly straight.',
  ghost: 'Room to let. Quiet, except for the obvious. Suit heavy sleeper.',
  tooth: 'Teeth pulled at the smithy, half price if you hold still.',
  hedge: 'Hedge for sale. Cause of much trouble. Buyer must collect.',
  frog: 'If you were turned into a frog on Friday, the queue is on the left.',
  map: 'Treasure map, used. Treasure not included.',
  turnips: 'Turnips. You know where I am.',
  sorry: 'Correction: last week we called the miller "a menace". He is the baker.',
  hat: 'To whoever has my hat: it suits you. Give it back.',
  stairs: 'Wanted: whoever built my stairs. Bring your own stairs.',
  soup: 'Soup. It was a good idea on Monday and it is a better one now.',
  spell: 'Spells undone, no questions. A few questions.',
  armour: 'Armour, second-hand. Smells of the first hand.',
  squire: 'Squire wanted. Must carry things. Must not ask what is in things.',
};
