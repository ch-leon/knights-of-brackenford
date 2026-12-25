// src/knights/quests/stories.ts — quests that come back: the words for every later part, and what each one
// follows. The first parts are ordinary quests in content.ts. Numbers are in tuning.ts, and the memory is in quests.ts.
//
// To add a part, write it in STORY_QUESTS like any other quest, then give it a row in FOLLOWS saying which
// endings lead to it. Its `recall` is the line that says how last time went. `{before}` is whoever went last
// time, who may not be who goes now, so the same grammar rules apply. Each ending leads to one part at most.
import type { QuestId, QuestText } from './content';
import type { Ending } from './types';

export const STORY_QUESTS = {
  // ── Baron Crumb, after "Siege of a very small castle" ─────────────────────
  crumbPond: {
    kind: 'war', source: 'liege', title: 'The pond declares independence',
    pitch: 'Baron Crumb has declared the pond a free republic and is ruling it from a raft. Your liege was very attached to that pond.',
    why: { strength: 'The raft is moored to everything he has left.', defense: 'He has run out of furniture. He has not run out of ducks.' },
    success: '{party} waded in and sank the navy, which was a bathtub. The baron came ashore for a towel and stayed for soup. Your liege has his pond back, and the far bank is yours.',
    failure: '{party} stormed the pond at dawn. It was deeper than it looked, and the ducks had been drilled. They came home bitten and frozen, and there is a duck on the baron\'s new flag.',
  },
  crumbBeds: {
    kind: 'war', source: 'liege', title: 'The baron has moved on to beds',
    pitch: 'Baron Crumb has rearmed. Every bed in the castle is up on the battlements and he is sleeping on the floor. Your liege wants another go while he\'s tired.',
    why: { strength: 'It takes four to throw a bed and one knight to catch it.', defense: 'They\'re four-posters. He starts with the posts.' },
    success: '{party} kept their heads down until the last mattress, then climbed the pile and in at a window. The baron was fast asleep. The field is yours, once somebody has moved the bedding.',
    failure: '{party} dodged every bed he had. Then he sent down the bath, and it was full. They came home flat, soaked and smelling of lavender, and the baron has crowned himself again.',
  },
  crumbPeace: {
    kind: 'court', source: 'liege', title: 'Baron Crumb would like a word',
    pitch: 'Baron Crumb wants to talk peace over dinner. One knight only, please. There is nothing left to sit on, and he\'s sensitive about it.',
    why: { piety: 'You\'ll have to admire the crown. It\'s a pie dish.', defense: 'He may still throw something. It\'s a habit now.' },
    success: '{lead} ate standing up, admired the crown and never once mentioned chairs. By pudding the baron had given up being a king. He is backing your house, and has ordered a sofa.',
    failure: '{lead} got as far as the soup, then asked if anyone else would like to sit down. There was a silence, and then there was a tureen. {lead} limped home wearing it. The baron is a king again.',
    patron: 'Baron Crumb',
  },

  // ── Duke Ansel, after "The duke's turn to invade" ─────────────────────────
  dukeSocks: {
    kind: 'war', source: 'liege', title: 'The duke has packed more socks',
    pitch: 'Duke Ansel has written again. He enjoyed last time so much that he\'s coming back, with four hundred pairs of dry socks. He hopes Tuesday suits.',
    why: { speed: 'Somebody has to get to the sock wagon first.', defense: 'He is still on time, and now he\'s comfortable.' },
    success: '{party} held the ridge just long enough for the sock wagon to roll into the river. The duke sat down, wrung out a boot and laughed until he had to be helped up. He has left you a pasture.',
    failure: '{party} got to the sock wagon and found the duke\'s champion having a nap in it. He woke up well rested. They came home in bandages and, to be fair, very good socks.',
  },
  dukeGuest: {
    kind: 'war', source: 'liege', title: 'The duke is staying for a bit',
    pitch: 'Duke Ansel won the valley and can\'t think of a reason to leave. He\'s lovely company. He has moved the kitchens round, and there are nine hundred pikes on the lawn.',
    why: { melee: 'He\'ll go if somebody beats his champion. He sounded hopeful.', defense: 'The champion warms up by knocking down a shed.' },
    success: '{party} beat the champion on the lawn, and the duke clapped longest. He packed, washed up, and signed over a meadow for the trouble. The kitchens are honestly better now.',
    failure: 'The champion still hasn\'t lost. {party} went through the hedge, the sundial and the good gate, in that order. The duke sent up some soup, made in your kitchen.',
  },
  dukeHobby: {
    kind: 'court', source: 'event', title: 'The duke needs a hobby',
    pitch: 'Duke Ansel is giving up invading and doesn\'t know what to do with his springs. He\'d like one knight to help him find a hobby. It can\'t have pikes in it.',
    why: { piety: 'It takes patience. He drew up a battle plan for the daisies.', speed: 'When he gets bored he looks at maps. Don\'t let him get bored.' },
    success: '{lead} tried him on fishing, then pottery, then bees, and it was the bees. He writes to them. The duke is backing your house from now on, and there will be a lot of honey.',
    failure: '{lead} suggested bees. The duke lined them up and gave them an order, and they took it badly. {lead} came home swollen to the shape of a cushion. The duke is looking at maps again.',
    patron: 'Duke Ansel',
  },

  // ── The griffin, after "One griffin, slightly used" ───────────────────────
  griffinEgg: {
    kind: 'search', source: 'villager', title: 'The griffin has laid an egg',
    pitch: 'The griffin that couldn\'t stay has stayed, and laid an egg in the miller\'s hat. Now something has pinched both. The miller would like the hat.',
    why: { speed: 'The trail is fresh, and so is the egg.', archery: 'Whoever took it has gone up a tree. A very tall tree.' },
    success: '{party} followed the trail to a magpie nest as big as a cart, and came down with the egg, the hat and most of the abbey\'s spoons. It hatched on the way home, in the hat. The shell makes a fine shield.',
    failure: '{party} got to the nest first, which is a bad place to be when a griffin gets there second. They came home pecked all over. The griffin has its egg back, and nobody has the hat.',
    gear: { name: 'the eggshell shield', like: 'shield', find: 'eggshell' },
  },
  griffinHats: {
    kind: 'search', source: 'villager', title: 'The griffin has a taste for hats',
    pitch: 'The griffin is still up Cold Tor, and it has moved on from the miller. The mayor, the abbot and two scarecrows are bareheaded, and it\'s nearly Sunday.',
    why: { speed: 'It can take a hat at full gallop. Your gallop.', archery: 'A hat on a line makes good bait, if you can cast it.' },
    success: '{party} rode up Cold Tor in the tallest hats in the village, lost them at once, and followed the griffin to its hoard. Everyone has a hat again. One is solid steel, and nobody will say whose it is.',
    failure: '{party} wore tall hats as bait, and it worked. The griffin carried them quite a way up before it had sorted the hats from the knights. They landed in a gorse bush. It kept the hats.',
    gear: { name: 'the hat nobody will own up to', like: 'helm', find: 'hat' },
  },
  griffinGone: {
    kind: 'search', source: 'event', title: 'Nobody has been robbed in days',
    pitch: 'The griffin has flown off, and the village finds that it misses it. The miller has left a hat out every night, just in case.',
    why: { speed: 'It went north, and there\'s a lot of north.', piety: 'It won\'t come for a shout. It might for an apology.' },
    success: '{party} found it three valleys away, sulking on a weathercock, and said sorry for everyone. It let them think they were leading it home. There is a claw on the doorstep, which means it likes you.',
    failure: '{party} found it on a weathercock and said all the right things. Then the wind changed. They came down with the weathercock and some of the roof. The griffin made its own way home, for lunch.',
    gear: { name: 'the griffin’s claw', like: 'lance', find: 'claw' },
  },

  // ── The Grey Lady, after "Two hundred years late" ─────────────────────────
  ghostDuets: {
    kind: 'court', source: 'villager', title: 'They are very happy, very loudly',
    pitch: 'The Grey Lady and her groom sing duets all night, through the walls. The priest hasn\'t slept. Is there somewhere nice they could go?',
    why: { piety: 'You can\'t tell newlyweds to hush. You can mention the seaside.', defense: 'When they\'re happy, things fly about.' },
    success: '{lead} found an old inn by the sea that had always wanted a ghost. Now it has two, and no free rooms until spring. The landlord is backing your house. The priest is asleep in the pulpit.',
    failure: '{lead} mentioned the seaside. The Grey Lady burst with joy, and so did the lectern, two pews and the bell. {lead} came home with a lump for each. The duets have harmonies now.',
    patron: 'the landlord of the haunted inn',
  },
  ghostPoems: {
    kind: 'court', source: 'villager', title: 'The sighing now rhymes',
    pitch: 'The Grey Lady has taken up poetry and reads it aloud at three in the morning. The groom might leave his mill for a really good letter.',
    why: { piety: 'It has to be sincere, and somebody has to fix the spelling.', speed: 'He throws millstones at slow postmen.' },
    success: '{lead} ran letters between the chapel and the mill all night. By the last one the groom was at the chapel door with flowers, see-through but well meant. The Grey Lady has opened the family vault to you.',
    failure: '{lead} mixed up the letters and gave him the one about his ears. Out came the millstones. The wedding is off, there are a great many bruises, and there\'s a new poem. It\'s about {lead}.',
    patron: 'the Grey Lady',
  },

  // ── The dragons of Ember Fell, after "The dragon is getting married" ──────
  dragonBaby: {
    kind: 'court', source: 'event', title: 'Somebody has to hold the baby',
    pitch: 'The dragons of Ember Fell have a baby, and there\'s to be a naming day. They would be honoured if one of your knights held it. Long gloves are advised.',
    why: { defense: 'It has wind. In a dragon that\'s serious.', piety: 'There are vows, and some of them are in Dragon.' },
    success: '{lead} held the baby through nine blessings and one enormous burp, and only lost a sleeve. It has been named after {lead}, more or less. Its godmother is four hundred years old and is backing your house.',
    failure: '{lead} did everything right, then tickled it. {lead} came home crisp round the edges. The baby cried when they left, which was sweet, and set fire to the gate.',
    patron: 'the baby dragon\'s godmother',
  },
  dragonDinner: {
    kind: 'court', source: 'event', title: 'A thank-you note, of sorts',
    pitch: 'The dragons of Ember Fell are sorry about the speech. The two families aren\'t speaking. Could a knight come to dinner and make them? Bring a bucket.',
    why: { piety: 'Start with the grandmothers. Always start with the grandmothers.', defense: 'It\'s a small table, and they all breathe out.' },
    success: '{lead} sat between the grandmothers and passed the salt until somebody laughed. By the cheese they were giving the speech again, out of the window this time. The dragons are your patrons now.',
    failure: '{lead} brought up the speech. Both families agreed at once that it was all {lead}\'s fault, and it brought them together. {lead} came home singed, having more or less done the job.',
    patron: 'the dragons of Ember Fell',
  },
} as const satisfies Record<string, QuestText>;

export type StoryQuestId = keyof typeof STORY_QUESTS;

/** One way into a later part: the quest before it, how that ended, and how it is remembered. */
export interface Follows { quest: QuestId; ending: Ending; recall: string }

export const FOLLOWS: Readonly<Record<StoryQuestId, readonly Follows[]>> = {
  crumbPond: [{ quest: 'siege', ending: 'success', recall: '{before} took his gate, then his tower, then a rest.' }],
  crumbBeds: [{ quest: 'siege', ending: 'failure', recall: 'He dropped a wardrobe on {before}.' }],
  crumbPeace: [
    { quest: 'crumbPond', ending: 'success', recall: '{before} sank his navy and lent him a towel.' },
    { quest: 'crumbPond', ending: 'failure', recall: '{before} lost to his ducks. There\'s one on the flag.' },
    { quest: 'crumbBeds', ending: 'success', recall: '{before} climbed in over his mattresses while he slept.' },
    { quest: 'crumbBeds', ending: 'failure', recall: 'He emptied a bath over {before}. The bath went too.' },
  ],
  dukeSocks: [{ quest: 'duke', ending: 'success', recall: '{before} held the valley until he ran out of dry socks.' }],
  dukeGuest: [{ quest: 'duke', ending: 'failure', recall: 'He went straight through {before}, then lent them a cart.' }],
  dukeHobby: [
    { quest: 'dukeSocks', ending: 'success', recall: '{before} put his socks in the river. He has never laughed so much.' },
    { quest: 'dukeSocks', ending: 'failure', recall: '{before} woke his champion up. It was not a long fight.' },
    { quest: 'dukeGuest', ending: 'success', recall: '{before} beat his champion on your own lawn.' },
    { quest: 'dukeGuest', ending: 'failure', recall: '{before} lost to his champion, the hedge and the sundial.' },
  ],
  griffinEgg: [{ quest: 'griffin', ending: 'success', recall: '{before} got a net over it, and it followed them home.' }],
  griffinHats: [{ quest: 'griffin', ending: 'failure', recall: 'It saw off {before} on Cold Tor and kept the hat.' }],
  griffinGone: [
    { quest: 'griffinEgg', ending: 'success', recall: '{before} brought its egg home in the hat.' },
    { quest: 'griffinEgg', ending: 'failure', recall: 'It found {before} in its nest and took it the wrong way.' },
    { quest: 'griffinHats', ending: 'success', recall: '{before} found its hoard and gave all the hats back.' },
    { quest: 'griffinHats', ending: 'failure', recall: '{before} went up with the hats and came down without them.' },
  ],
  ghostDuets: [{ quest: 'ghost', ending: 'success', recall: '{before} stood witness at midnight. There was some weeping.' }],
  ghostPoems: [{ quest: 'ghost', ending: 'failure', recall: '{before} asked the groom nicely. He answered in millstones.' }],
  dragonBaby: [{ quest: 'dragonWedding', ending: 'success', recall: '{before} kept both families apart and danced with all of them.' }],
  dragonDinner: [{ quest: 'dragonWedding', ending: 'failure', recall: '{before} got every guest into the pond and went in last.' }],
};

/** What the first part says when its story comes round again. It has to make sense however the last telling ended. */
export const AGAIN: Readonly<Partial<Record<QuestId, string>>> = {
  siege: 'Baron Crumb has locked his gate again and is once more a king. It\'s a new gate and he\'s very proud of it. Your liege sighed for some time, then asked for you.',
  duke: 'Duke Ansel has tried staying at home and it didn\'t suit him. The letter is as lovely as ever, and he asks after everyone by name. Kindly hold the valley.',
  griffin: 'Someone has sold the miller another large chicken. It has left, and taken the new hat. The miller wants it known that he asked questions this time.',
  ghost: 'The Grey Lady and her groom have had words, and after two hundred years they know a lot of them. He\'s back in the mill. She\'s back to sighing. Go and have a word.',
  dragonWedding: 'There\'s another wedding at Ember Fell. The bride is a cousin, both families are coming, and one of them is still flammable. They\'ve asked for a knight by return of post.',
};
