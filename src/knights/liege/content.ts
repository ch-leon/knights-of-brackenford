// src/knights/liege/content.ts — the liege's decrees, in his own words. What each one does is in tuning.ts,
// and the plain line saying so is made from those numbers (ruleLines in rules.ts), so it can't be out of date.
//
// Writing one: `law` is the proclamation, `why` is his reasoning. `obeyed` is what he says when he visits and
// finds you at it, and `caught` when he finds you aren't. Tone: docs/hub/tone.md, in armour. He is daft and
// pleased with himself, never cruel.
export interface DecreeText { title: string; law: string; why: string; obeyed: string; caught: string }

export const DECREES = {
  hats: {
    title: 'The Hat Law', law: 'All knights shall wear hats. Over the helmet, if need be.',
    why: 'He has a new hat, and felt alone in it.',
    obeyed: 'He counted the hats, then the heads, and was delighted that they matched.',
    caught: 'He looked at all those bare heads for some time. Then he put his own hat on more firmly.',
  },
  geese: {
    title: 'The Goose Peerage', law: 'Geese are now nobles, and shall have the good seats.',
    why: 'One looked at him, and he felt he had been introduced.',
    obeyed: 'He watched a goose get the best seat in the stand and wiped away a tear.',
    caught: 'He found a baroness in your pond, unattended. She has made a statement.',
  },
  portrait: {
    title: 'The Portrait', law: 'Every hall shall hang my portrait. The large one.',
    why: 'He sat for it for nine days and would like that noticed.',
    obeyed: 'He stood in front of himself for an hour and said it was the best conversation he had had all year.',
    caught: 'He asked what the pale patch on the wall was for. Nobody had a good answer.',
  },
  umbrella: {
    title: 'The Umbrella Rota', law: 'A knight shall hold my umbrella each week. It need not be raining.',
    why: 'It rained on him once, in the spring.',
    obeyed: 'He stayed dry all day, in full sun, and thanked your knight by nearly the right name.',
    caught: 'He arrived with his arm out, waiting. It stayed out for quite a while.',
  },
  wool: {
    title: 'The Woolly Lance', law: 'Lances shall be stuffed with wool, so that nobody goes home sad.',
    why: 'He owns eleven hundred sheep.',
    obeyed: 'He was hit with one himself, to show how nice it is, and had to be told it was over.',
    caught: 'He heard a proper crunch from the yard and asked, quietly, about the wool.',
  },
  turnips: {
    title: 'The Turnip Standard', law: 'A quarter of all wages shall be paid in turnips.',
    why: 'It was a very good year for his turnips, and a slow one for selling them.',
    obeyed: 'He watched your knights line up for their turnips and called it the economy.',
    caught: 'He asked to see the turnips. He was shown a turnip.',
  },
  lefthanded: {
    title: 'The Other Hand', law: 'All jousting shall be left-handed.',
    why: 'He is left-handed, and tired of the remarks.',
    obeyed: 'He saw your knight miss by a yard, with the correct hand, and stood up to applaud.',
    caught: 'He watched one perfect right-handed pass, and left without finishing his pie.',
  },
  modesty: {
    title: 'The Modest Winner', law: 'Winning is showing off. A fifth of every prize shall come to me, for safe keeping.',
    why: 'He has never won one.',
    obeyed: 'He took his fifth, counted it twice, and said you were very modest indeed.',
    caught: 'He admired your trophy, then asked where the rest of it was.',
  },
  solo: {
    title: 'The Law of One', law: 'One knight to a competition. Two is a crowd, and three is an army.',
    why: 'He counted more than one of somebody\'s knights at once, and hid.',
    obeyed: 'He saw a single knight ride out alone, and slept well for the first time in weeks.',
    caught: 'He saw a whole row of your knights together, and spoke to you from behind a hedge.',
  },
  dancing: {
    title: 'The Morning Dance', law: 'Every knight shall dance before breakfast. A dancing master will be sent. You will be billed.',
    why: 'He has met a dancing master, who made some strong points.',
    obeyed: 'He joined in, at the front, facing the wrong way. Everybody copied him to be polite.',
    caught: 'He came at dawn in the right shoes. Nobody else was up.',
  },
  bandages: {
    title: 'The Bandage Ban', law: 'Bandages are gloomy. The hurt shall be cheered up instead.',
    why: 'He saw one at a party.',
    obeyed: 'He visited the infirmary and told it a joke. It was the long one.',
    caught: 'He found a bandage in the infirmary, and sat down until he felt better. He asked for a bandage.',
  },
  horses: {
    title: 'The Courtesy to Horses', law: 'Horses shall be asked, not told. Use their full names.',
    why: 'He said please to his horse and it nodded. It may have been a fly.',
    obeyed: 'He heard your knight ask a horse to gallop, wait for the answer, and thank it. The crowd loved it too.',
    caught: 'He heard someone say "giddy up". He has written to the horse.',
  },
} as const satisfies Record<string, DecreeText>;

export type DecreeId = keyof typeof DECREES;
export const DECREE_IDS = Object.keys(DECREES) as DecreeId[];

export const BANDS = ['doghouse', 'tolerated', 'liked', 'adored'] as const;
export type Band = (typeof BANDS)[number];
export const BAND_NAMES: Readonly<Record<Band, string>> = { doghouse: 'In the doghouse', tolerated: 'Tolerated', liked: 'Well thought of', adored: 'His favourite' };

export const WORDS = {
  proclaimed: (title: string, law: string): string => `A man with a trumpet reads out ${title}: "${law}"`,
  obeyed: (title: string): string => `The house will obey ${title}.`,
  ignored: (title: string): string => `The house has decided not to have heard about ${title}.`,
  silence: (title: string): string => `Nobody answered the man with the trumpet, so that is a no to ${title}.`,
  cost: (title: string): string => `Obeying ${title}`,
  prizes: (title: string): string => `Rode under ${title}`,
  turnips: 'A quarter of the wages went out as turnips',
  grumble: (title: string): string => `Word gets round about ${title}`,
  duty: (name: string, title: string): string => `${name} spent the week on ${title}, and learnt nothing.`,
  dutyTitle: { umbrella: 'umbrella duty' } as Readonly<Partial<Record<DecreeId, string>>>,
  lesson: 'dancing before breakfast',
  favour: (by: number): string => (by === 0 ? '' : ` Favour ${by > 0 ? '+' : '−'}${Math.abs(by)}.`),
  kept: (title: string): string => `A whole season of ${title}, and you stuck to it. Your liege has noticed.`,
  gotAway: (title: string): string => `${title} is over, and your liege never came to check. Nobody say anything.`,
  gift: 'Your liege sent a purse, and a poem. The poem is about himself.',
  asked: {
    done: 'You did as your liege asked.',
    tried: 'It went badly, but your liege liked that you tried.',
    declined: (quest: string): string => `Your liege asked for help with "${quest}" and heard nothing back.`,
  },
  no: {
    none: 'There is no decree to answer.',
    answered: 'You have already given your answer. He had it framed.',
    solo: 'By decree, one knight to a competition.',
    team: 'By decree, one knight to a competition, and this one needs a team.',
    fee: (cost: number): string => `It costs ${cost} crowns to enter, by decree`,
  },
} as const;
