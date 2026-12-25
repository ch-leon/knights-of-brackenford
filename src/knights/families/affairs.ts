// src/knights/families/affairs.ts — what families come to court about once they live here: what each of them wants, and the quarrels
// between those who can't stand each other. All words and choices. Who comes and when is src/knights/game/affairs.ts.
//
// Each has a first chapter, and some answers have a `next`: a chapter that comes back seasons later, because of what you said.
// `{k}` is a knight of yours who is at home. The ids and the names of the chapters are in saves, so they never change.
import type { FamilyId } from './content';

/** A family, or the knight in it. */
export type Side = FamilyId | 'knight';
export interface AffairAnswer {
  say: string;
  then: string;
  /** Crowns, in shares of a week's wages (`pay` in tuning.ts), so that it always costs something. `earn` is the same coming in. */
  pay?: 1 | 2 | 3;
  earn?: 1 | 2;
  renown?: number;
  /** The knight spends the week on it. */
  away?: string;
  /** Who gets their way, above nothing, and who doesn't, below it. Up to 3 either way. */
  feel?: Readonly<Partial<Record<Side, number>>>;
  /** This family has to leave. Whoever is glad of it, or isn't, is worked out from who likes them. */
  out?: FamilyId;
  /** The chapter this leads to. */
  next?: string;
}
export interface Chapter {
  /** Whoever does the talking. */
  by: FamilyId;
  says: string;
  /** Two or three, with anything that can't be undone last. */
  answers: readonly AffairAnswer[];
  /** What happens if they never get an answer, and what it leads to. */
  never: { then: string; next?: string };
}
export interface Affair {
  /** For a quarrel, the two families, who both have to live here. Otherwise the one who wants something. */
  between: readonly [FamilyId] | readonly [FamilyId, FamilyId];
  /** It is about this knight and nobody else. */
  knight?: string;
  /** The only weeks of a season it comes up in. */
  weeks?: readonly number[];
  first: Chapter;
  later?: Readonly<Record<string, Chapter>>;
}

export const AFFAIRS = {
  // ── Quarrels ─────────────────────────────────────────────────────────────
  barley: {
    between: ['hobb', 'sallow'],
    first: {
      by: 'hobb', says: 'Thirty sheep in my barley. Dunstan says they were only looking. One of them looked at half an acre. I want them kept off the lane by my field. For good.',
      answers: [
        { say: 'The sheep keep off that lane.', feel: { hobb: 1, sallow: -1 }, next: 'longWay', then: 'Dunstan takes the long way round to the grass. It adds an hour, twice a day. He doesn\u2019t complain. He tells the sheep.' },
        { say: 'Sheep stray, Hobb. Build a better fence.', feel: { sallow: 1, hobb: -1 }, next: 'fence', then: 'Hobb builds a fence. It is a very good fence. He seems to have built it mostly for looking over.' },
        { say: 'I\u2019ll pay for a wall between you.', pay: 2, then: 'It is a fine wall. Hobb says it\u2019s on his side, Dunstan says it\u2019s on his, and the sheep are standing on it.' },
      ],
      never: { then: 'Nobody told the sheep anything, so they went back for the other half.', next: 'fence' },
    },
    later: {
      longWay: {
        by: 'sallow', says: 'You sent us the long way round, for Hobb\u2019s barley. We\u2019ve lost two lambs on that road. I\u2019m not shouting. I thought you should know what a field of barley costs.',
        answers: [
          { say: 'Use the short lane again. I\u2019ll square it with Hobb.', feel: { sallow: 2, hobb: -1 }, then: 'You square it with Hobb. It takes all afternoon, and he is still not square.' },
          { say: 'I\u2019m sorry. Let me pay for the lambs.', pay: 2, feel: { sallow: 1 }, then: 'Dunstan takes it. He buys two lambs, and names them both after you, which may or may not be kind.' },
          { say: 'The lane stays shut.', feel: { sallow: -2, hobb: 1 }, then: 'Dunstan says that\u2019s clear enough. He looks at the road for a while before he starts down it.' },
        ],
        never: { then: 'Dunstan stopped waiting. He says that the sheep had told him to expect it.' },
      },
      fence: {
        by: 'hobb', says: 'I built the fence. They came round it, over it, and in one case through my kitchen. I\u2019ve been fair. It\u2019s Sallow or me, and I was here first.',
        answers: [
          { say: '{k} will guard your field all week.', away: 'Guarding the barley from sheep', feel: { hobb: 1, knight: -1 }, then: 'By Wednesday {k} knows all thirty by name. By Friday {k} suspects one of them of being in charge.' },
          { say: 'The Sallows stay. Learn to live with it.', feel: { sallow: 1, hobb: -2 }, then: 'Hobb goes home and takes the \u201cwelcome\u201d off his gate. Nobody had known that it said that.' },
          { say: 'Then the Sallows have to go.', out: 'sallow', then: 'The Sallows are packed by noon. They have always been good at it. Hobb watches from behind the fence, and doesn\u2019t wave.' },
        ],
        never: { then: 'Hobb has begun to count the sheep out loud, at night, by your window.' },
      },
    },
  },
  millstream: {
    between: ['tull', 'mossop'],
    first: {
      by: 'tull', says: 'The Mossops have dammed the stream for their brewhouse. Will gets up in the night to look at the water. We\u2019ve lost one farm to a river. Please.',
      answers: [
        { say: 'The dam comes down.', feel: { tull: 1, mossop: -1 }, next: 'buckets', then: 'Bertram takes it down himself, one stone at a time, and says sorry to each of them. The stream runs off as if nothing had happened.' },
        { say: 'It\u2019s one small pond, Elsa. It stays.', feel: { mossop: 1, tull: -1 }, next: 'flood', then: 'Elsa nods. That night there is a light in the Tulls\u2019 window, and somebody standing at it until morning.' },
        { say: 'I\u2019ll pay to move the brewhouse downstream.', pay: 3, then: 'It moves, barrel by barrel. Will Tull carries most of them. He would have carried the building.' },
      ],
      never: { then: 'Nobody said the dam should come down, so it got a bit bigger.', next: 'flood' },
    },
    later: {
      buckets: {
        by: 'mossop', says: 'You had our dam down, so we carry every drop by hand. Dot has arms like a wrestler. It\u2019s cost us a season\u2019s ale. We\u2019d like something for that, or our dam back.',
        answers: [
          { say: 'Build it again. Properly, this time.', feel: { mossop: 2, tull: -2 }, then: 'It is a proper dam. Will Tull walks out to look at it every evening, with Little Will on his shoulders, quite high up.' },
          { say: 'Here\u2019s something for the ale.', pay: 2, feel: { mossop: 1 }, then: 'Bertram says that covers it. Dot says that it covers half of it, and picks him up to make the point.' },
          { say: 'No dam. Not next to the Tulls.', feel: { mossop: -2, tull: 1 }, then: 'The Mossops go home. There is no singing from the brewhouse tonight, and it turns out that you had been listening for it.' },
        ],
        never: { then: 'The Mossops sent you an empty barrel. It had a note in it, asking you to imagine.' },
      },
      flood: {
        by: 'tull', says: 'The dam went in the night. It took the bean rows and the duck house. Everybody\u2019s out. Will has counted them all, twice. You said it was one small pond.',
        answers: [
          { say: 'You told me, and I didn\u2019t listen. I\u2019ll put it right.', pay: 3, feel: { tull: 2 }, then: 'New rows, a new duck house, and a bank as high as a horse. Will sleeps through the night. Elsa sends word, at dawn, that he did.' },
          { say: 'It was the Mossops\u2019 dam. They can pay for it.', feel: { tull: 1, mossop: -2 }, then: 'The Mossops pay in ale, then in barrels, then in the good chairs. Nobody at either house is speaking.' },
          { say: 'Nobody was hurt. Plant again.', feel: { tull: -3 }, then: 'They plant again. They have had practice.' },
        ],
        never: { then: 'The Tulls dug the bean rows out by themselves. People stopped to help. Somebody asked where you were.' },
      },
    },
  },
  bees: {
    between: ['harrow', 'crabb'],
    first: {
      by: 'harrow', says: 'Her bees have stung the mare. On the nose, twice. She bolted, and it took me till dark to find her. I want those hives moved.',
      answers: [
        { say: 'The hives move to the far side.', feel: { harrow: 1, crabb: -1 }, next: 'quietHives', then: 'The widow moves them at dusk, one at a time. She tells each of them who decided it.' },
        { say: 'The bees were there first. Move the mare.', feel: { crabb: 1, harrow: -1 }, next: 'offFood', then: 'Bess moves the mare. The mare moves back. Bess says that she isn\u2019t going to argue with her on your behalf.' },
        { say: '{k} can stand between them with a blanket.', away: 'Standing between bees and a horse', feel: { knight: -1 }, then: '{k} is stung eleven times and kicked once, and can now tell you which is worse.' },
      ],
      never: { then: 'The bees and the mare settled it between them. The bees won.', next: 'offFood' },
    },
    later: {
      quietHives: {
        by: 'crabb', says: 'They didn\u2019t care for the new place. Half of them have gone, and nothing near it has set fruit since. I\u2019m not cross. They are. They\u2019d like to hear it from you.',
        answers: [
          { say: 'I\u2019ll come and tell them I\u2019m sorry.', renown: -2, feel: { crabb: 2 }, then: 'You say sorry to a box, in front of the whole village. Something in it hums. The widow says that means yes.' },
          { say: 'Put the hives back. The mare can move.', feel: { crabb: 2, harrow: -2 }, then: 'The hives go back. By evening they are humming. Bess leads the mare past them at a run, looking straight ahead.' },
          { say: 'They\u2019re bees.', feel: { crabb: -2 }, then: 'The widow says that she\u2019ll tell them you said so. She does. You keep your windows shut all week.' },
        ],
        never: { then: 'The widow told the bees you were busy. They have started coming to see for themselves.' },
      },
      offFood: {
        by: 'harrow', says: 'She won\u2019t walk past the hives, so she won\u2019t go out, and now she won\u2019t eat. Somebody with no bees has offered me a quiet field. I\u2019d rather not take it.',
        answers: [
          { say: 'I\u2019ll rent you a quiet field of our own.', pay: 3, feel: { harrow: 2 }, then: 'It has long grass, a stream and no opinions. The mare eats for two days without looking up.' },
          { say: 'Do whatever is best for the mare.', feel: { harrow: -2 }, then: 'Bess says that\u2019s what people say when they\u2019ve stopped listening. She takes the mare\u2019s supper out to her, by hand.' },
          { say: 'Then the widow will have to go.', out: 'crabb', then: 'The widow goes at dusk, when they\u2019re all indoors. In the morning it is very quiet, and it goes on being quiet.' },
        ],
        never: { then: 'Bess has moved the mare into her own kitchen. It is a small kitchen.' },
      },
    },
  },
  oldSoldier: {
    between: ['vane', 'fennimore'],
    first: {
      by: 'vane', says: 'There\u2019s an old soldier in the new play. He salutes a goose. People laugh before he\u2019s come on. I\u2019ve had three lords, and none of them made me funny. I want it stopped.',
      answers: [
        { say: 'No more plays about people who live here.', feel: { vane: 1, fennimore: -1 }, next: 'trees', then: 'Lucian bows, and burns the script. He burns it very slowly, page by page, reading out the good bits.' },
        { say: 'It\u2019s only a play, Corin.', feel: { fennimore: 1, vane: -1 }, next: 'cabbage', then: 'Corin says \u201cVery good\u201d, in the voice he keeps for things that aren\u2019t. The play runs all week. They add a second goose.' },
        { say: 'I\u2019ll pay for a new last act. He wins a battle.', pay: 2, then: 'He wins it by accident, with the goose. Corin says the footwork was sound. Nobody dares to ask whose.' },
      ],
      never: { then: 'The play ran on. Corin went to see it, in the end. He stood at the back, at attention.', next: 'cabbage' },
    },
    later: {
      trees: {
        by: 'fennimore', says: 'You told us who we can\u2019t be funny about, so we\u2019ve only done trees. Three acts of trees! The audience leaves in autumn. Let us do somebody. We\u2019d settle for you.',
        answers: [
          { say: 'Then make it me.', renown: -3, feel: { fennimore: 2 }, then: 'It runs for two hours. The horse has all your best lines. You laugh once, late, and the whole barn turns round to look.' },
          { say: 'Oh, do the old soldier again.', feel: { fennimore: 2, vane: -2 }, then: 'He is back, and so is the goose. Up at the Vanes\u2019, three men are cleaning their boots without saying a word.' },
          { say: 'I like trees.', feel: { fennimore: -2, vane: 1 }, then: 'Lucian says that he understands. He does it as a tree.' },
        ],
        never: { then: 'The Fennimores put on a play called \u201cThe Empty Chair\u201d. It was your chair.' },
      },
      cabbage: {
        by: 'vane', says: 'A boy saluted me with a cabbage. My sons hoped I hadn\u2019t seen. I\u2019ve stood at your gate in the rain, and now they laugh when I stand up. I\u2019m asking once more.',
        answers: [
          { say: '{k} will salute you, every morning. Properly.', feel: { vane: 2, knight: -1 }, then: 'Every morning, at six, with the full turn. By the end of the week the boy with the cabbage has started doing it properly too.' },
          { say: 'Nobody means it, Corin.', feel: { vane: -2, fennimore: 1 }, then: 'Corin says no, he doesn\u2019t suppose they do. He doesn\u2019t stand at the gate that night. You had never noticed that he did.' },
          { say: 'The Fennimores can pack their cart.', out: 'fennimore', then: 'They play one last night, to nobody, and take their bows to the empty lane. Corin salutes as the cart goes by. It isn\u2019t clear that he meant to.' },
        ],
        never: { then: 'Old Corin has stopped saluting anybody. He says he\u2019s saving them.' },
      },
    },
  },
  smoke: {
    between: ['reed', 'brandt'],
    first: {
      by: 'reed', says: 'I hung out forty yards of white cloth. The Brandts lit the kiln. I now have forty yards of grey. Konrad said that he was sorry, and that at least it wasn\u2019t a shed.',
      answers: [
        { say: 'The kiln goes out on drying days.', feel: { reed: 1, brandt: -1 }, next: 'hedge', then: 'The kiln goes out. Konrad sits beside it with a bucket anyway, in case it changes its mind.' },
        { say: 'I need the charcoal. Dry it indoors.', feel: { brandt: 1, reed: -1 }, next: 'cough', then: 'Ansa says of course. She says it the way Cael does, so you know.' },
        { say: 'I\u2019ll buy the grey.', pay: 2, then: 'Everybody gets a cloak. From a distance, you now have a house of pigeons.' },
      ],
      never: { then: 'It is mostly grey now, on washing days. Some of it is the washing.', next: 'cough' },
    },
    later: {
      hedge: {
        by: 'brandt', says: 'You said to let the kiln go out. You can\u2019t hurry a kiln. We had to light it again on a windy day, because it was the only day left. It\u2019s about your hedge. What there was of it.',
        answers: [
          { say: 'Is anybody hurt? Then never mind the hedge.', pay: 1, feel: { brandt: 2 }, then: 'Ilse sits down on the step and doesn\u2019t get up for some time. Nobody has ever said \u201cnever mind\u201d to them before.' },
          { say: 'Light it when you like, from now on.', feel: { brandt: 1, reed: -2 }, then: 'The smoke goes straight up on Monday, and straight across the Reeds\u2019 line on Tuesday. Wren waves at it, with one arm.' },
          { say: 'You\u2019ll pay for the hedge.', earn: 1, feel: { brandt: -2 }, then: 'They pay, in small coins, out of a bucket. Konrad asks if it will be written down anywhere. It will.' },
        ],
        never: { then: 'The Brandts planted a new hedge at night, in the wrong place, and hoped.' },
      },
      cough: {
        by: 'reed', says: 'I dry it indoors, as you said. Wren coughs all night now. Cael wants to give her his bed, and sleep in the barn. He told me not to tell you. So I\u2019m telling you.',
        answers: [
          { say: 'Wren can have a warm room in the keep.', pay: 2, feel: { reed: 2 }, then: 'Wren sleeps for two days. On the third, she beats everybody at the butts, and coughs only to put them off.' },
          { say: 'It\u2019s only until spring.', feel: { reed: -2 }, then: 'Ansa says that it\u2019s always only until something. Cael is in the barn that night, saying he likes it.' },
          { say: 'Then the Brandts have to go.', out: 'brandt', then: 'The Brandts put the fire out before they leave. They put it out three times, to be sure. The air is very clean, and rather cold.' },
        ],
        never: { then: 'Cael has been sleeping in the barn. He said it was for the exercise.' },
      },
    },
  },
  hammer: {
    between: ['pike', 'finch'],
    first: {
      by: 'pike', says: 'Jory Finch sold me a hammer. Good hammer. I know it\u2019s good, because it\u2019s mine. He wrapped it. I paid for the wrapping.',
      answers: [
        { say: 'Give it all back, Jory. All of it.', feel: { pike: 1, finch: -1 }, next: 'honest', then: 'Jory gives back the hammer, four spoons and a weathercock. Nobody had reported the weathercock.' },
        { say: 'Can you prove it was him?', feel: { finch: 1, pike: -1 }, next: 'anvil', then: 'Marta holds up the hammer. It says PIKE on it. Jory says that\u2019s a kind of fish.' },
        { say: '{k} can go through his cart with him.', away: 'Going through a pedlar\u2019s cart', feel: { knight: -1 }, then: '{k} finds nothing at all, and comes home without a belt.' },
      ],
      never: { then: 'Marta has nailed her hammers down. It makes them harder to use.', next: 'anvil' },
    },
    later: {
      honest: {
        by: 'finch', says: 'I\u2019ve been honest, and it\u2019s awful. Nobody tells me anything. I used to know what Lady Strake had for breakfast. Say the word, and I\u2019ll go back to not mentioning things.',
        answers: [
          { say: 'Then don\u2019t mention it to me.', renown: -2, feel: { finch: 2, pike: -1 }, then: 'Jory brightens like a lamp. It was eggs. By evening there are three hammers missing and a great deal of news.' },
          { say: 'Stay honest, and I\u2019ll pay you for news.', pay: 2, feel: { finch: 1 }, then: 'Jory has never had a wage. He keeps taking it out to look at it, in case it\u2019s somebody else\u2019s.' },
          { say: 'I like you better like this.', feel: { finch: -2, pike: 1 }, then: 'Jory says that you\u2019re the first. He looks at the road, and then, for once, at nothing of yours.' },
        ],
        never: { then: 'Jory Finch took that as a yes. You are missing a door knocker.' },
      },
      anvil: {
        by: 'pike', says: 'You wanted proof. It\u2019s the anvil. It\u2019s gone. And this morning Jory Finch offered me a very good price on an anvil.',
        answers: [
          { say: 'I\u2019ll buy it back, and that\u2019s the end of it.', pay: 3, feel: { pike: 1, finch: 1 }, then: 'You pay Jory for Marta\u2019s anvil. Marta carries it home. Everybody has what they wanted, except you, who have a receipt.' },
          { say: 'An anvil doesn\u2019t just walk off, Marta.', feel: { pike: -3 }, then: 'Marta says no, it doesn\u2019t. She looks at you for as long as it takes to be sure you\u2019ve understood. She borrows Wat\u2019s.' },
          { say: 'Out, Jory. Leave the anvil.', out: 'finch', then: 'Jory leaves the anvil, bows, and is gone. For a week people keep finding their own things in their own houses.' },
        ],
        never: { then: 'Marta went and got her anvil back herself. She won\u2019t say how. Jory won\u2019t either.' },
      },
    },
  },
  ropes: {
    between: ['larch', 'rook'],
    first: {
      by: 'larch', says: 'The twins have put ropes all through our wood, for rabbits. Hild was upside down until noon. She isn\u2019t a rabbit. I want them out before Twig finds one.',
      answers: [
        { say: 'The ropes come down.', feel: { larch: 1, rook: -1 }, next: 'turnips', then: 'The twins take down nineteen ropes. Oswald counts them. He is sure that there were twenty, and walks home on the grass.' },
        { say: 'Keep to the big path. They feed half the barn.', feel: { rook: 1, larch: -1 }, next: 'twig', then: 'The Larches keep to the big path. They sing louder on it, so that everybody knows where they are.' },
        { say: '{k} will walk the wood and find every rope.', away: 'Finding ropes in the wood', feel: { knight: -1 }, then: '{k} finds all nineteen, the hard way.' },
      ],
      never: { then: 'Nobody said anything about the ropes. There are more ropes.', next: 'twig' },
    },
    later: {
      turnips: {
        by: 'rook', says: 'No ropes, so no rabbit. Everybody\u2019s had turnip for a month. We could put some back up. Or we could go after something bigger, a bit further off, that\u2019s somebody\u2019s.',
        answers: [
          { say: 'Put the ropes back up.', feel: { rook: 2, larch: -2 }, then: 'There is rabbit by Thursday. There is also Oswald, by Thursday, from one foot, singing something without any words.' },
          { say: 'Something bigger? I didn\u2019t hear that.', renown: -3, feel: { rook: 2 }, then: 'There is venison for everybody. Your liege writes to ask if you have seen a deer. He describes it. You had seconds of it.' },
          { say: 'Turnip is good for people.', feel: { rook: -2, larch: 1 }, then: 'The twins look at each other, and then at you, and then at the turnip. They leave without making a sound, which is worse.' },
        ],
        never: { then: 'The twins found something bigger by themselves. Nobody has said whose it was.' },
      },
      twig: {
        by: 'larch', says: 'Twig hung in a tree by one foot until dark. He\u2019s six. He isn\u2019t hurt. He sang, so that we\u2019d find him. We didn\u2019t come here to be hunted.',
        answers: [
          { say: 'No more ropes. I was wrong about them.', renown: -2, feel: { larch: 2, rook: -1 }, then: 'You say it in front of everybody. Twig says it was a good rope, actually, and asks the twins to show him the knot.' },
          { say: 'He\u2019s all right. That\u2019s what matters.', feel: { larch: -3 }, then: 'Oswald says yes. That is what matters. The next morning, for the first time, nobody is singing.' },
          { say: 'The twins have to go.', out: 'rook', then: 'You go to tell them, and they have gone. There is a rabbit on the step, cleaned and tied, with a very neat bow.' },
        ],
        never: { then: 'The Larches took the ropes down with axes. They took down some of the trees as well.' },
      },
    },
  },
  truth: {
    between: ['dunnock', 'quince'],
    first: {
      by: 'dunnock', says: 'Orla told a man at market that I\u2019m no carpenter. Well, I\u2019m not. But he knows people I owe money to. Could you ask her to lie? Just about me. Just on Thursdays.',
      answers: [
        { say: 'Leave Wat\u2019s name out of it, Orla.', feel: { dunnock: 1, quince: -1 }, next: 'saidNothing', then: 'Orla says that she will say nothing. She says it as if it were a medicine, and you will be the one taking it.' },
        { say: 'She doesn\u2019t lie, and I won\u2019t ask her to.', feel: { quince: 1, dunnock: -1 }, next: 'twoMen', then: 'Wat says he quite understands. He goes home by three different roads.' },
        { say: 'I\u2019ll tell them all that he\u2019s my carpenter.', renown: -2, then: 'You say so, loudly, at market. A woman orders six chairs. She gets them. She has told everybody about the chairs.' },
      ],
      never: { then: 'Nobody spoke to Orla, so Orla spoke to everybody.', next: 'twoMen' },
    },
    later: {
      saidNothing: {
        by: 'quince', says: 'You asked me not to say what I see, so I didn\u2019t. {k} has walked on a cracked foot for two weeks, and I said nothing, as instructed. Is that how you\u2019d like it?',
        answers: [
          { say: 'No. Say what you see, whoever it upsets.', feel: { quince: 2, dunnock: -2 }, then: 'She starts with you. It takes a while. Outside, somebody with a chair is already walking faster.' },
          { say: 'Bed, {k}. Now. Orla, thank you.', away: 'In bed, with a foot up', feel: { quince: 1, knight: -1 }, then: '{k} says that it hardly hurts. Orla touches it with one finger, and {k} says something else.' },
          { say: 'I only meant about Wat.', feel: { quince: -2 }, then: 'Orla says that the truth doesn\u2019t come in halves. She says it politely, which from Orla is a very bad sign.' },
        ],
        never: { then: 'Orla has gone on saying nothing. {k} has gone on limping.' },
      },
      twoMen: {
        by: 'dunnock', says: 'There are two men at the tavern asking for a fletcher. She pointed at me. I was holding a chair at the time. They want all of it by Friday, or they want me.',
        answers: [
          { say: 'Here. Go and pay them.', pay: 3, feel: { dunnock: 2 }, then: 'Wat pays. He comes back by the front gate, in daylight, whistling. He has a surprisingly nice whistle.' },
          { say: '{k} will walk them off my land.', away: 'Walking two men to the county line', feel: { dunnock: 1 }, then: '{k} walks them to the county line, and carries their bags, so that it is harder to be angry about it.' },
          { say: 'A debt is a debt, Wat.', feel: { dunnock: -3, quince: 1 }, then: 'They take his good bow, his bad bow and the cart. They leave the chairs. They sat on one first.' },
        ],
        never: { then: 'Wat Dunnock spent the week in the well. He says that it was a coincidence.' },
      },
    },
  },

  // ── What each of them wants ──────────────────────────────────────────────
  seedlings: {
    between: ['hobb'],
    first: {
      by: 'hobb', says: 'Your lot ride over my seedlings to save a minute. Last week {k} saved a minute, and I lost a row of beans. I\u2019d sooner have the beans.',
      answers: [
        { say: 'From now on, everybody goes round by the lane.', feel: { hobb: 1, knight: -1 }, then: '{k} goes round by the lane, sighing loudly enough to be heard from the field. Hobb hears it. He quite enjoys it.' },
        { say: 'They have to practise somewhere, Hobb.', feel: { knight: 1, hobb: -1 }, next: 'hoofprints', then: 'Hobb looks at the hoofprints, and puts a small stick in each one, with a label. The labels all say \u201cbean\u201d.' },
        { say: 'Here\u2019s the price of a row of beans.', pay: 1, then: 'Hobb buys more beans, and plants them in exactly the same place. You begin to see how this will go.' },
      ],
      never: { then: 'Hobb moved the row himself. It is now a maze, and one of the horses is still in it.', next: 'hoofprints' },
    },
    later: {
      hoofprints: {
        by: 'hobb', says: 'That\u2019s the third row. I\u2019ve stopped planting the edge. There\u2019s a strip of good soil out there growing hoofprints, and it comes out of your bread as well as mine.',
        answers: [
          { say: 'Round by the lane, as of today. I mean it.', feel: { hobb: 2, knight: -1 }, then: 'Hobb plants the edge again the same evening, before you can change your mind. {k} is told where the lane is.' },
          { say: 'I\u2019ll pay you for the strip.', pay: 2, feel: { hobb: 1 }, then: 'Hobb takes it. He says it\u2019s the best crop he has had off that strip. He says it was a joke. It is hard to tell.' },
          { say: 'It\u2019s my land, Hobb.', feel: { hobb: -3 }, then: 'Hobb takes off his hat. He says yes, so he\u2019s been told, by four of you now. He puts it back on, and goes.' },
        ],
        never: { then: 'Hobb has put a sign up on the strip. It says \u201cYours\u201d.' },
      },
    },
  },
  tam: {
    between: ['tull'],
    first: {
      by: 'tull', says: 'It\u2019s Tam. He\u2019s thirteen. He\u2019s made a shield out of the lid of the well. We do need the lid. And we wondered if one of your knights might have him for a week.',
      answers: [
        { say: '{k} can have him for the week.', away: 'Showing Tam Tull how it\u2019s done', feel: { tull: 2 }, then: '{k} teaches him to fall off. Tam says that it\u2019s the best week of his life, through a split lip, to everybody.' },
        { say: 'You need him on the farm.', feel: { tull: -1 }, next: 'bridge', then: 'Tam salutes, properly, and walks home. The lid goes back on the well. It is quiet at the Tulls\u2019 tonight.' },
        { say: 'He can have a real shield. An old one.', pay: 1, feel: { tull: 1 }, then: 'It is too big for him. He sleeps under it. Bet says that from the door he looks like a tortoise.' },
      ],
      never: { then: 'Tam waited by your gate every evening this week. On Sunday it rained, and he waited under the lid.', next: 'bridge' },
    },
    later: {
      bridge: {
        by: 'tull', says: 'Tam ran off to ride for some other house. He got to the bridge, and couldn\u2019t cross the water. He\u2019s outside, in a blanket. He\u2019d like to ask you himself, this time.',
        answers: [
          { say: 'Then he can ask {k}, and start in the morning.', away: 'Showing Tam Tull how it\u2019s done', feel: { tull: 3 }, then: 'Tam asks. His voice goes in the middle of it. {k} pretends to think about it for as long as anybody could stand.' },
          { say: 'He can sweep the stables. {k} will show him.', feel: { tull: 1, knight: -1 }, then: 'Tam sweeps them as if they were a chapel. {k} has been told to teach sweeping, and has a good deal to say about it.' },
          { say: 'Take him home, and be kind about it.', feel: { tull: -2 }, then: 'They take him home, and they are kind about it. He gives you back the blanket, folded.' },
        ],
        never: { then: 'Nobody came out to see Tam, so after a while the Tulls took him home. He left the blanket on your step.' },
      },
    },
  },
  mare: {
    between: ['harrow'],
    first: {
      by: 'harrow', says: 'Lady Catchpole\u2019s man is at the gate. He says that the mare\u2019s hers. On paper, she is. By everything else you could name, she\u2019s mine. What do I tell him?',
      answers: [
        { say: 'Tell him to come and ask me.', renown: -3, feel: { harrow: 2 }, then: 'You tell him this mare has never heard of Lady Catchpole. The mare bites him, which he says proves that she has.' },
        { say: 'What does her ladyship want for her?', pay: 3, feel: { harrow: 1 }, then: 'She wants a great deal. You pay it. Bess reads the paper twice, and gives it to the mare, who eats it.' },
        { say: 'If it\u2019s her horse, it\u2019s her horse.', feel: { harrow: -3 }, next: 'mareBack', then: 'The mare goes off down the lane, looking back. Bess doesn\u2019t come out until after dark.' },
      ],
      never: { then: 'Bess dealt with the man herself. He has gone home without his hat, and somebody will be hearing about it.' },
    },
    later: {
      mareBack: {
        by: 'harrow', says: 'She\u2019s back. She\u2019s jumped two hedges and a river, and she\u2019s standing in my kitchen. Lady Catchpole\u2019s man is an hour behind her. I\u2019m not asking you what\u2019s legal.',
        answers: [
          { say: 'What mare?', renown: -3, feel: { harrow: 3 }, then: 'He searches everywhere but the kitchen, where Bess says that somebody is having a bath. Somebody whinnies. You cough.' },
          { say: 'I\u2019ll buy her. I should have the last time.', pay: 3, feel: { harrow: 2 }, then: 'It costs you more than it would have, and you both know it. Bess says nothing for a bit, and then says \u201cWell\u201d.' },
          { say: 'She has to go back, Bess.', feel: { harrow: -3 }, then: 'It takes three men to lead her out. Bess holds the gate for them, and then goes on holding it.' },
        ],
        never: { then: 'By the time anybody looked, Bess had hidden the mare so well that it took her a day to find her.' },
      },
    },
  },
  drillYard: {
    between: ['vane'],
    first: {
      by: 'vane', says: 'We\u2019ve been drilling in the lane. On Tuesday a cart went through us. We held the line. We\u2019d rather hold it somewhere else. Could we have your yard in the mornings?',
      answers: [
        { say: 'It\u2019s yours until noon. {k} can lie in.', feel: { vane: 1, knight: -1 }, then: '{k} had not wanted to lie in. Nobody can. It is three men and a drum, and it starts at five.' },
        { say: 'I\u2019ll have one dug for you.', pay: 2, feel: { vane: 1 }, then: 'It is exactly square. The Vanes spend the first morning admiring the corners.' },
        { say: 'My knights need it more than you do.', feel: { vane: -1, knight: 1 }, then: 'Corin says \u201cUnderstood\u201d. On Wednesday they hold the line against a hay wagon.' },
      ],
      never: { then: 'The Vanes went on drilling in the lane. The carts have started going round by the river.' },
    },
  },
  midwinter: {
    between: ['reed'], knight: 'cael', weeks: [9, 10, 11],
    first: {
      by: 'reed', says: 'It\u2019ll be midwinter soon, and Cael says that he\u2019s busy. He isn\u2019t. He thinks you can\u2019t spare him. Would you tell him that you can? Only for a week.',
      answers: [
        { say: 'He\u2019s all yours. Feed him.', away: 'Home for midwinter', feel: { reed: 2, knight: 1 }, then: 'Cael comes back a size bigger, in a new vest, and says that it was fine. He says it with his whole face.' },
        { say: 'I can\u2019t spare him.', feel: { reed: -2, knight: -1 }, then: 'Ansa says that she\u2019ll keep him a plate. Cael says it doesn\u2019t matter. He says it to the plate, some days later.' },
        { say: 'Bring your table up to the hall. All of you.', pay: 2, feel: { reed: 1, knight: 1 }, then: 'There are too many people and not enough chairs. Ansa tells nine knights to sit up straight, and nine knights do.' },
      ],
      never: { then: 'Ansa kept a plate warm for Cael all week. Then she gave it to the dog, who said thank you.' },
    },
  },
  buckles: {
    between: ['pike'],
    first: {
      by: 'pike', says: 'I watched your lot ride out. I\u2019ve seen better buckles on a goat. Give me {k}\u2019s gear for a week, all of it, and nobody says a word while I\u2019m hitting it.',
      answers: [
        { say: 'It\u2019s all yours. {k} can manage in a shirt.', away: 'Waiting for some trousers', feel: { pike: 1 }, then: 'It comes back shining, and it fits. {k} had never known that it was supposed to.' },
        { say: 'Come and show my smith what you mean.', pay: 1, feel: { pike: 1 }, then: 'Marta shows Wat what she means. Wat has asked for a raise, an apprentice and a sit-down.' },
        { say: 'I have a smith, Marta.', feel: { pike: -1 }, then: 'Marta says \u201cDo you?\u201d and leaves it there. A buckle falls off the wall by itself.' },
      ],
      never: { then: 'Marta fixed a buckle on every knight who walked past her this week. She didn\u2019t ask them. Nor did she unfasten them first.' },
    },
  },
  gate: {
    between: ['sallow'],
    first: {
      by: 'sallow', says: 'There\u2019s a man selling a gate. It shuts. We watched it. Oswin went a bit quiet. We\u2019ve got nineteen eggs and a hat to put towards it.',
      answers: [
        { say: 'Keep the hat. I\u2019ll buy the gate.', pay: 2, feel: { sallow: 2 }, then: 'They open it and shut it until it is dark. The sheep line up to look. You can see them thinking.' },
        { say: '{k} can mend the old one.', away: 'Mending a gate, with sheep watching', feel: { sallow: 1 }, then: 'It shuts now, if you lift it, lean on it and say \u201cplease\u201d. {k} smells very strongly of sheep.' },
        { say: 'I\u2019m not made of gates, Dunstan.', feel: { sallow: -1 }, next: 'lists', then: 'They thank you for your time, and leave you an egg. Something woolly is waiting for them outside, on the wrong side of your fence.' },
      ],
      never: { then: 'Somebody else bought the gate. The Sallows went to see it off.', next: 'lists' },
    },
    later: {
      lists: {
        by: 'sallow', says: 'They\u2019ve got out. They\u2019re in the lists. They\u2019ve been round twice, and there\u2019s a crowd. I\u2019d call them in, only one of them has started to win.',
        answers: [
          { say: 'Let them run. Charge people for seats.', renown: -3, earn: 1, feel: { sallow: 1 }, then: 'The one with the black face wins by a length. Nobody in the county has forgotten it, and nobody will let you.' },
          { say: 'Buy a gate. Any gate. Today.', pay: 3, feel: { sallow: 2 }, then: 'The price of gates has gone up since the last time. The man selling them has heard about the sheep.' },
          { say: 'I want them in by supper, or I\u2019ll have them for it.', feel: { sallow: -3 }, then: 'They are in by supper. The Sallows count them, twice, and don\u2019t look at you once.' },
        ],
        never: { then: 'The sheep are still in the lists. They have found the flags, and they liked them.' },
      },
    },
  },
  questions: {
    between: ['finch'],
    first: {
      by: 'finch', says: 'Somebody\u2019s told you that I sell things that belonged to people. I\u2019d only ask you not to ask. If you don\u2019t ask, I don\u2019t have to lie, and I\u2019m told that I\u2019m very good at it.',
      answers: [
        { say: 'Ask you about what?', renown: -2, feel: { finch: 1 }, then: 'Jory says that you\u2019re a rare person. He shakes your hand. You count your rings. They are all there, and one is new.' },
        { say: 'Where did you get that ring, Jory?', renown: 1, feel: { finch: -2 }, then: 'Jory tells you. It takes until supper, and four people come and collect things. The market thinks well of you. Jory looks smaller.' },
        { say: 'Just sell me back whatever\u2019s mine.', pay: 1, feel: { finch: 1 }, then: 'You buy back two gloves, a ladle and the lid of something. He gives you a very fair price.' },
      ],
      never: { then: 'Jory took your silence for manners. The candlesticks went on Thursday.' },
    },
  },
  bill: {
    between: ['cole'],
    first: {
      by: 'cole', says: 'Lady Strake has found us. It\u2019s the same bill, and some more on top, for the finding. She\u2019ll take Gran\u2019s chair instead. We only wanted a year with nobody at the door.',
      answers: [
        { say: 'I\u2019ll pay it, and that\u2019s the last she hears.', pay: 2, feel: { cole: 2 }, next: 'aYear', then: 'You get a receipt, with a bill for the receipt. The Coles read it aloud, every word, and put it on the fire.' },
        { say: 'Nobody comes on my land for a chair.', renown: -3, feel: { cole: 2 }, next: 'aYear', then: 'Her man goes home without it. Lady Strake tells the whole county that you don\u2019t pay. Gran Cole tells them that you do.' },
        { say: 'You do owe it, Martin.', feel: { cole: -3 }, next: 'chair', then: 'The chair goes on the cart. Gran Cole stands in the road and watches it go. She\u2019s eighty. She stands for quite some time.' },
      ],
      never: { then: 'They took the chair on Friday. Nobody had said that they couldn\u2019t.', next: 'chair' },
    },
    later: {
      aYear: {
        by: 'cole', says: 'We\u2019ve had a whole year, and nobody\u2019s knocked. Gran wants you to have this. It\u2019s soup. She says you\u2019ll find that there\u2019s enough salt in it, for once.',
        answers: [
          { say: 'Then come in, all of you, and have it with me.', pay: 1, feel: { cole: 2 }, then: 'There are five spoons, so it goes round the table twice. Isolde has some advice for you, as one ruler to another.' },
          { say: '{k} hasn\u2019t eaten. Give it to {k}.', feel: { knight: 1, cole: 1 }, then: '{k} has three bowls, and cries a bit, and says that it\u2019s the salt.' },
        ],
        never: { then: 'The soup was left on your step. Somebody ate it. There are paw prints.' },
      },
      chair: {
        by: 'cole', says: 'Gran\u2019s not getting up today. She says it\u2019s nothing, only that she\u2019d like to sit by the window, and there isn\u2019t a thing to sit on. She asked if anybody had a chair.',
        answers: [
          { say: 'She can have mine.', renown: -2, feel: { cole: 3 }, then: 'It goes down on a cart. You stand at supper all week, and nobody mentions it, and everybody sees. By Sunday she is up, and rude about the cushion.' },
          { say: '{k} will go and get the old one back.', away: 'Getting a chair back from Lady Strake', feel: { cole: 2 }, then: '{k} comes home at midnight with a chair, a black eye and no wish to discuss it. Gran sits down. \u201cThere,\u201d she says.' },
          { say: 'I\u2019ll have some soup sent down.', feel: { cole: -2 }, then: 'She eats it in bed. She sends the bowl back, washed. There is nothing in it, and it is hard to look at.' },
        ],
        never: { then: 'Martin Cole made his mother a chair himself. It took all week. It\u2019s better than any of yours.' },
      },
    },
  },
  oak: {
    between: ['larch'],
    first: {
      by: 'larch', says: 'Your carpenter\u2019s put a cross on the old oak. Best lances in the county, he says. It was here before the keep. It\u2019s the one tree that we don\u2019t sing at. We sing to it.',
      answers: [
        { say: 'The oak stays. {k} can ride with ash.', feel: { larch: 2, knight: -1 }, then: 'The Larches sing to it that night, all three of them. {k} had already chosen a branch.' },
        { say: 'I\u2019ll buy lances somewhere else.', pay: 2, feel: { larch: 2 }, then: 'They come from Lord Grubb. They are mostly hedge. The oak drops an acorn on your head, and Hild says that means thank you.' },
        { say: 'It\u2019s a tree, Oswald. Cut it down.', earn: 2, feel: { larch: -3 }, next: 'wind', then: 'Oswald does it himself. He says that if anybody\u2019s going to, it should be somebody who knows its name.' },
      ],
      never: { then: 'The Larches have been taking turns to sit in the oak. Twig has the night shift, and most of the pies.' },
    },
    later: {
      wind: {
        by: 'larch', says: 'Do you know what the old oak did? It stopped the wind. We\u2019ve lost eleven young ones since, and half a roof. You can\u2019t get it back. I\u2019d just like to know if you\u2019re sorry.',
        answers: [
          { say: 'I am. Show me where to plant the next one.', renown: -1, pay: 1, feel: { larch: 2 }, then: 'It comes up to your knee. Oswald says to come back in four hundred years, and he nearly smiles. Twig is teaching it a song.' },
          { say: 'I\u2019ll pay for the roof.', pay: 2, feel: { larch: 1 }, then: 'It\u2019s a good roof. Oswald says so. He says that it wasn\u2019t what he asked.' },
          { say: 'They were very good lances.', feel: { larch: -2 }, then: 'Oswald nods. He has heard that they broke.' },
        ],
        never: { then: 'The Larches have a new song. It isn\u2019t about a log.' },
      },
    },
  },
  flowers: {
    between: ['crabb'],
    first: {
      by: 'crabb', says: 'They\u2019d like flowers, all along the lane. And nothing with hoofs on it before noon. They\u2019ve written it down. Well, I have. They were quite firm about it.',
      answers: [
        { say: 'Flowers it is, the whole length of it.', pay: 2, feel: { crabb: 2 }, then: 'It is a very fine lane. The horses think so too. They have eaten the first twenty yards.' },
        { say: 'No hoofs. {k} can lead the horses round.', feel: { crabb: 1, knight: -1 }, then: '{k} goes the long way round with nine horses, every morning, followed by one bee, to make sure.' },
        { say: 'Please tell them no. Gently.', feel: { crabb: -1 }, then: 'She tells them, gently. You hear the hum change from across the green.' },
      ],
      never: { then: 'The bees didn\u2019t get an answer, so they came to ask you for one. All of them. During supper.' },
    },
  },
  shed: {
    between: ['brandt'],
    first: {
      by: 'brandt', says: 'Somebody\u2019s made up a song about the shed. It has a chorus. People stop talking when Ilse comes in, and then one of them hums. Could you have it stopped?',
      answers: [
        { say: 'Nobody hums it under my roof. That\u2019s you, {k}.', feel: { brandt: 1, knight: -1 }, then: '{k} had written the second verse, and was proud of it. The hall is silent when Ilse comes in. Somebody taps a foot.' },
        { say: 'I\u2019ll build you a new shed.', pay: 3, feel: { brandt: 2 }, then: 'It\u2019s a lovely shed. Konrad goes to look at it every night, with a bucket.' },
        { say: 'You have to admit, it\u2019s a good chorus.', feel: { brandt: -2, knight: 1 }, then: 'Konrad admits that it is. He goes home. Ilse was waiting to hear what you\u2019d said.' },
      ],
      never: { then: 'The song has reached the next village. It has a dance now.' },
    },
  },
  debt: {
    between: ['dunnock'],
    first: {
      by: 'dunnock', says: 'I bought a very good bow, with somebody\u2019s money, and then I sat on it. Now there\u2019s a man going from house to house with a list. He has lovely handwriting. I saw my name.',
      answers: [
        { say: 'I\u2019ll clear it. All of it.', pay: 3, feel: { dunnock: 2 }, then: 'Wat takes off the false beard, and then the real one, to celebrate. Nobody recognises him. He finds that he misses it.' },
        { say: 'Tell him you work for me. I\u2019ll say so too.', renown: -2, feel: { dunnock: 1 }, then: 'The man writes that down, beautifully. By market day everybody knows who keeps company with whom.' },
        { say: 'That\u2019s between you and his list.', feel: { dunnock: -2 }, then: 'Wat says fair enough. He sleeps in a different tree each night, and makes the arrows by feel.' },
      ],
      never: { then: 'The man with the list came, and was sold a chair. He won\u2019t be back.' },
    },
  },
  firstSack: {
    between: ['mossop'], weeks: [9, 10, 11],
    first: {
      by: 'mossop', says: 'The barley\u2019s in! We\u2019d like the first of it. Well, most of it. You\u2019d have ale by Friday. Only your kitchen says that it\u2019s for bread, and Joan\u2019s sitting on it.',
      answers: [
        { say: 'Let them have it. We can eat turnip.', feel: { mossop: 2, knight: -1 }, then: 'There is ale by Friday. There is turnip on Friday too, and on Saturday. {k} asks if you can toast a turnip.' },
        { say: 'Have it, and I\u2019ll buy flour for the kitchen.', pay: 2, feel: { mossop: 1 }, then: 'Joan gets off the sack when she sees the flour, and not before. The Mossops have started on a song about her.' },
        { say: 'Bread first. Then we\u2019ll see.', feel: { mossop: -2 }, then: 'It is very good bread. Bertram has a slice, and says that you can hardly taste what it could have been.' },
      ],
      never: { then: 'By Friday, Joan and the Mossops had both had enough of waiting, and the mice had had enough barley.' },
    },
  },
  shoulder: {
    between: ['quince'],
    first: {
      by: 'quince', says: 'I told {k} to rest that shoulder. I have just seen {k} carrying a horse. Not riding it. I can mend people, or I can talk to a wall. Which am I here for?',
      answers: [
        { say: 'A week in bed, {k}. Orla\u2019s orders.', away: 'In bed, on Orla\u2019s orders', feel: { quince: 2, knight: -1 }, then: '{k} is in bed by noon. Orla sits by the door with some knitting, and it is not clear what it is, but {k} is worried.' },
        { say: 'My knights know their own shoulders.', feel: { knight: 1, quince: -2 }, then: 'Orla says \u201cEvidently\u201d, and writes down the date. She says that you\u2019ll both want it later.' },
        { say: 'I\u2019ll pay you double, for the trouble.', pay: 1, feel: { quince: 1 }, then: 'She buys a bell with it, and hangs it on {k}. Now everybody can hear when somebody isn\u2019t resting.' },
      ],
      never: { then: 'Orla has started mending the wall. She says that it listens.' },
    },
  },
  frontRow: {
    between: ['fennimore'],
    first: {
      by: 'fennimore', says: 'We open on Friday! It\u2019s about somebody who runs a great house, and makes one dreadful mistake. It\u2019s nobody you know. We\u2019ve kept you a seat. It has a lamp on it.',
      answers: [
        { say: 'I\u2019ll be in the front row.', renown: -2, feel: { fennimore: 2 }, then: 'It is somebody you know. Marguerite does your walk. The worst of it is that you go home and find you do walk like that.' },
        { say: '{k} will go, and tell me all about it.', away: 'Going to the theatre for you', feel: { fennimore: 1 }, then: '{k} went, and says that it was very moving, and that you probably shouldn\u2019t ask who it was about.' },
        { say: 'I\u2019m washing my armour on Friday.', feel: { fennimore: -2 }, then: 'They play to a lit and empty chair. Everybody agrees that the chair was the best thing in it, and very like you.' },
      ],
      never: { then: 'The Fennimores held the curtain for you until midnight. The hens had gone home by then.' },
    },
  },
  deer: {
    between: ['rook'],
    first: {
      by: 'rook', says: 'You\u2019ve got a lot of deer. You had. We\u2019d sooner nobody counted them for a bit. There\u2019s a haunch of something in it, for your kitchen. It fell.',
      answers: [
        { say: 'I\u2019ve never been any good at counting.', renown: -2, feel: { rook: 2 }, then: 'It fell very well. It fell with an onion. Everybody has seconds, and nobody says the word.' },
        { say: 'Those are the liege\u2019s deer. Put it back.', renown: 1, feel: { rook: -2 }, then: 'They put it back. They sit it up, against a tree, looking natural. It doesn\u2019t fool the liege\u2019s forester, but it does move him.' },
        { say: 'I\u2019ll buy the next one. With a receipt.', pay: 2, feel: { rook: 1 }, then: 'The twins turn the receipt over, and hold it up to the light. They have never seen one from the front.' },
      ],
      never: { then: 'Nobody told the twins not to. There are fewer deer. The ones that are left look over their shoulders.' },
    },
  },
} as const satisfies Readonly<Record<string, Affair>>;
export type AffairId = keyof typeof AFFAIRS;
export const AFFAIR_IDS = Object.keys(AFFAIRS) as AffairId[];
export const affair = (id: AffairId): Affair => AFFAIRS[id];
/** This chapter of it, or undefined if this version has never heard of it. */
export const chapter = (id: AffairId, at: string | null): Chapter | undefined => (at === null ? affair(id).first : affair(id).later?.[at]);
