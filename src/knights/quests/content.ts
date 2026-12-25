// src/knights/quests/content.ts — the words for every quest. No numbers: those are in tuning.ts.
//
// Writing one: `{party}` is everyone who went ("Torra", "Torra and Bram") and `{lead}` is the best suited
// of them. Any knight, or several, can be dropped in, so keep to the past tense, never put was, were or
// has straight after a name, and call them "they". Don't say how many weeks it took: that number moves.
// Nobody dies. A failure ends hurt and empty-handed. Tone: docs/hub/tone.md, in armour.
import type { StatId } from '../../art/knights/roster';
import { STORY_QUESTS } from './stories';
import type { GearFind, QuestKind, QuestSource } from './types';

export interface QuestText {
  kind: QuestKind;
  source: QuestSource;
  title: string;
  pitch: string;
  /** Why each stat matters here. Shown beside a knight's own number, so it has to read well for a high or a low one. */
  why: Partial<Record<StatId, string>>;
  success: string;
  failure: string;
  /** What is found, on quests that pay gear. */
  gear?: GearFind;
  /** Who is grateful, on quests that pay a patron. */
  patron?: string;
  /** Who turns up, on quests that pay a knight: how they are styled, and their one line on the past. */
  joins?: { titles: readonly ('Sir' | 'Dame')[]; background: string };
}

export const KIND_NAMES: Readonly<Record<QuestKind, string>> = { search: 'Search', war: 'War', court: 'Court', monster: 'Monster' };
export const SOURCE_NAMES: Readonly<Record<QuestSource, string>> = { liege: 'Your liege', villager: 'A villager', event: 'Village event' };

const quests = {
  // ── Searches and finds ───────────────────────────────────────────────────
  griffin: {
    kind: 'search', source: 'villager', title: 'One griffin, slightly used',
    pitch: 'Someone sold the miller a griffin as a large chicken. It has left, and taken the miller\'s hat. The miller would like the hat.',
    why: { speed: 'It has wings and you have a horse.', archery: 'A net on an arrow only works if the arrow gets there.' },
    success: '{party} followed a trail of worried sheep up Cold Tor and got a net over the griffin at the second try. The hat is back with the miller. The griffin followed them home and has been told it can\'t stay.',
    failure: '{party} cornered the griffin on Cold Tor. The griffin saw it the other way round. They limped home covered in scratches, and the miller has been advised to buy a new hat.',
    gear: { name: 'the griffin-feather helm', like: 'helm', find: 'helm' },
  },
  heir: {
    kind: 'search', source: 'liege', title: 'The heir is missing again',
    pitch: 'Lord Pellam has mislaid his heir for the third time this year. A quiet search, please. The last one had a parade.',
    why: { speed: 'The heir has a good head start and a better horse.', piety: 'Innkeepers only talk to an honest face.' },
    success: '{party} found the heir two valleys over, working in a bakery and quite good at it. A deal was struck. Lord Pellam gets his heir back on weekdays, and buns.',
    failure: '{party} tried every inn between here and the coast. A disagreement over the last bill involved a staircase. The heir wandered home alone and asked where everyone was.',
    gear: { name: 'Lord Pellam\'s second-best sword', like: 'sword', find: 'sword' },
  },
  toe: {
    kind: 'search', source: 'villager', title: 'The toe of Saint Odd',
    pitch: 'The abbey has lost its holiest relic, a toe. The monks are sure it was there at breakfast.',
    why: { piety: 'You\'ll know the real toe when you feel it. Apparently.', speed: 'A pedlar left in a hurry, and so should you.' },
    success: '{party} caught up with a pedlar carrying twelve toes and picked the right one first go. The monks wept. The pedlar has been asked to think about his life.',
    failure: '{party} chased the pedlar into a bog, which the pedlar knew well and they did not. They came home with a twisted knee and a shocking cold. The toe is still at large.',
    gear: { name: 'Saint Odd\'s spare chalice', like: 'chalice', find: 'chalice' },
  },
  well: {
    kind: 'search', source: 'villager', title: 'The well that answers back',
    pitch: 'The village well has started giving advice. Some of it is good, which is worse. Someone has to go down and see who\'s talking.',
    why: { piety: 'It fibs to anyone who sounds nervous.', defense: 'It\'s a long way down and the bucket is small.' },
    success: 'At the bottom {party} found an enchanted key with strong opinions and nobody to share them with. It lives at the keep now. The steward has moved rooms.',
    failure: 'The well told {party} the rope was fine. The rope was not fine. They are out, bandaged, and no longer taking its advice.',
    gear: { name: 'the opinionated key', like: 'key', find: 'key' },
  },
  cheese: {
    kind: 'search', source: 'event', title: 'The map in the cheese',
    pitch: 'A treasure map has turned up inside the harvest cheese. Nobody can explain it, and nobody has stopped eating.',
    why: { speed: 'The whole village has seen the map. It\'s a race.', archery: 'The X is tiny. It wants a sharp eye.' },
    success: '{party} worked out that the map was upside down about a mile before everyone else did. Under the X: some coins, a fine shield, and a note saying "well done".',
    failure: '{party} dug eleven holes, then walked home in the dark and found nine of them again. The map was upside down. The cheese was excellent.',
    gear: { name: 'the shield under the X', like: 'shield', find: 'crossed' },
  },
  lute: {
    kind: 'search', source: 'event', title: 'The lute that won\'t stop',
    pitch: 'A lute that plays itself has run off from the spring fair with a stable boy attached. It is somewhere in the mist, doing love songs. He would like to stop.',
    why: { speed: 'It keeps moving. So does the mist.', piety: 'Enchanted things behave for the pure of heart.' },
    success: '{party} followed the love songs into the mist and sang back, badly, until the lute gave up. The stable boy is asleep. The fair threw in a horn that only plays when asked.',
    failure: '{party} followed the music into the mist and straight off a small cliff. The lute played something sad about it. They say it was moving, for the first hour.',
    gear: { name: 'the horn that waits its turn', like: 'horn', find: 'horn' },
  },

  // ── Wars ─────────────────────────────────────────────────────────────────
  geese: {
    kind: 'war', source: 'liege', title: 'The Goose War',
    pitch: 'Lord Hask\'s geese have crossed the border, and Lord Hask says they live there now. Your liege calls the banners.',
    why: { defense: 'Four hundred geese, all at knee height.', melee: 'Behind the geese are some actual soldiers.' },
    success: 'It took two battles and a great deal of bread. {party} held the ford, the geese changed sides, and Lord Hask signed a treaty with feathers in it. The ford meadow is yours.',
    failure: '{party} held the ford against the soldiers. Nobody had made a plan for the geese. They limped home with nothing and won\'t discuss it with anyone who keeps poultry.',
  },
  siege: {
    kind: 'war', source: 'liege', title: 'Siege of a very small castle',
    pitch: 'Baron Crumb has locked his gate and declared himself a king. His kingdom is one tower and a pond. Your liege wants it back, with the pond.',
    why: { strength: 'The ram weighs more than the castle.', defense: 'He throws furniture.' },
    success: 'The baron ran out of furniture. {party} took the gate, then the tower, then a rest, because that was all of it. Your liege kept the pond and gave you the field.',
    failure: '{party} got a ladder up on the first day. A wardrobe came down on the second. They were carted home, and the baron has started on the beds.',
  },
  trolls: {
    kind: 'war', source: 'event', title: 'The bridge trolls unite',
    pitch: 'The trolls have formed a guild and shut every bridge in the county. Talks broke down when somebody said "billy goat".',
    why: { strength: 'A troll respects anyone who can win an arm wrestle.', melee: 'Some of them would rather just fight.' },
    success: '{party} won two bridges by force and the rest by arm wrestling, which everyone agreed was fairer. Tolls are down, spirits are up, and the old toll field is yours.',
    failure: '{party} took the first bridge. The trolls took it back with them still on it. The river was cold, the rocks were not soft, and the trolls waved.',
  },
  duke: {
    kind: 'war', source: 'liege', title: 'The duke\'s turn to invade',
    pitch: 'Duke Ansel invades every year. He always writes first, and it\'s always a lovely letter. Kindly hold the valley.',
    why: { defense: 'He brings a great many pikes, and he is never late.', melee: 'His champion has never lost. It\'s in the letter.' },
    success: '{party} held the valley until the duke\'s army ran out of dry socks. He has given up in writing, praised everyone by name, and left you two very good pastures.',
    failure: 'The duke arrived on time and went straight through. {party} came home bandaged, on a cart he kindly lent them. He has written to ask how everyone is feeling.',
  },
  barrow: {
    kind: 'war', source: 'villager', title: 'The skeletons want their hill',
    pitch: 'Sheep have grazed Barrow Hill for years. Last night the previous owners climbed out and objected. There are about three hundred of them.',
    why: { strength: 'They fall apart if you hit them hard. Then they put themselves back.', piety: 'They won\'t cross a proper blessing.' },
    success: 'Night after night {party} knocked the front row to bits, until nobody knew whose legs were whose. The skeletons agreed to share. They get the nights. You get the grazing.',
    failure: '{party} did well until the skeletons found their drums. Nobody slept after that, and it showed. They were carried off the hill, quite gently, by the enemy.',
  },
  pies: {
    kind: 'war', source: 'liege', title: 'The pie rebellion',
    pitch: 'The town of Lower Mump has risen up over the pie tax. The barricade is made of pies. Your liege wants it down before it goes off.',
    why: { melee: 'They have ladles, and they mean it.', strength: 'The crust has set.' },
    success: '{party} went over the barricade, then through it, then back for seconds. The tax is gone, your liege says that was his idea, and the mill field at Lower Mump is yours.',
    failure: 'The rebels had been saving the hot gravy. {party} fell back in good order, then in no order. They came home scalded and hungry, which seemed unfair.',
  },

  // ── Weddings and court ───────────────────────────────────────────────────
  escort: {
    kind: 'court', source: 'liege', title: 'A bride, eleven chests and a harp',
    pitch: 'Lady Wenna is marrying over the hills and needs an escort. She says she packs light. It\'s eleven chests and a harp.',
    why: { defense: 'There are bandits on the hill road, and the harp is slow.', piety: 'The aunts are coming too. It will take patience.' },
    success: '{party} got the bride, the aunts, eleven chests and most of the harp over the hills in time. The aunts have never been listened to so nicely. They\'d like to support your house.',
    failure: 'The bandits never turned up. The harp came off the cart on the steep bit, and {party} tried to catch it. That\'s a lot of bruises in the key of G. Lady Wenna got married without them.',
    patron: 'Lady Wenna\'s aunts',
  },
  champion: {
    kind: 'court', source: 'event', title: 'If anyone objects',
    pitch: 'The groom\'s uncle objects to the wedding and demands trial by combat. The groom has a sore wrist. It came on when he saw the uncle.',
    why: { melee: 'It\'s a real fight, next to a real cake.', defense: 'The uncle is built like a barn and swings like the door.' },
    success: '{lead} beat the uncle fair and square, then helped him up, and the whole hall sighed. The wedding went ahead. The uncle cried through the speeches and wants to back your house.',
    failure: 'It turns out the uncle used to do this for a living. {lead} went into the cake, then through the table under it. The couple eloped in the fuss, so it worked out for someone.',
    patron: 'the uncle',
  },
  matchmaker: {
    kind: 'court', source: 'villager', title: 'Must like frogs',
    pitch: 'A wandering knight will join any house that can find them a sweetheart. There is a list of what they\'re after. "Must like frogs" is underlined.',
    why: { piety: 'It takes a kind ear and a straight face.', speed: 'There are nine villages to ask.' },
    success: 'In the ninth village {party} found a pond-keeper with exactly the same list. There was a long silence, then a lot of talk about newts. The wandering knight is yours. So are some frogs.',
    failure: '{party} asked around nine villages and got slapped in eight. In the ninth it was a whole family. The wandering knight has decided to focus on the frogs.',
    joins: { titles: ['Sir', 'Dame'], background: 'Wandered for years with a list. Has stopped wandering, and brought the frogs.' },
  },
  dragonWedding: {
    kind: 'court', source: 'event', title: 'The dragon is getting married',
    pitch: 'The dragon of Ember Fell is getting married, and both families are coming. One of them is flammable. The bride would like a knight there to keep the peace.',
    why: { piety: 'Both families will want you to take their side.', defense: 'Stand near the top table and you\'ll see why.' },
    success: '{party} sat the dragons by the window and the in-laws by the pond, and danced with everybody. Nothing got burnt that wasn\'t dinner. The happy couple are now your patrons.',
    failure: 'It was the best man\'s speech that did it. {party} got every guest into the pond and went in last. They are singed all over, and there was no thank-you note.',
    patron: 'the dragons of Ember Fell',
  },
  duchess: {
    kind: 'court', source: 'liege', title: 'Please win, then leave',
    pitch: 'The Duchess of Marl is holding a contest of courtesy for her niece\'s hand. The niece has asked, in private, for somebody to win it and go home.',
    why: { speed: 'There is dancing. There is so much dancing.', piety: 'The manners are judged by four bishops.' },
    success: '{lead} won the dancing, the manners and the napkin folding, wished the niece all the best, and left. The niece caught up at the second milestone with a sword and a packed lunch, asking about beds.',
    failure: '{lead} got through the manners and most of the napkins. Then came the dancing. Two bishops and a candlestick came down on the same toes, and they were {lead}\'s. The niece is still looking for a way out.',
    joins: { titles: ['Dame'], background: 'The Duchess of Marl\'s niece. Left home with a sword, a packed lunch and no plans to marry.' },
  },
  ghost: {
    kind: 'court', source: 'villager', title: 'Two hundred years late',
    pitch: 'The chapel ghost missed her own wedding two hundred years ago and will not stop sighing. The groom is haunting a mill. Go and have a word.',
    why: { piety: 'Ghosts can tell if you mean it.', speed: 'He only appears between midnight and one.' },
    success: '{party} talked the groom out of his mill and stood witness at midnight. It was a lovely service, if chilly. The Grey Lady has opened the family vault to your house, and gone quiet.',
    failure: 'The groom did not want to leave the mill, and said so with the millstones. {party} came home black and blue. The sighing is worse, and now it has words.',
    patron: 'the Grey Lady',
  },

  // ── Monsters ─────────────────────────────────────────────────────────────
  shoes: {
    kind: 'monster', source: 'villager', title: 'Something in the woods',
    pitch: 'There\'s something in the woods. It\'s big, it hums, and it has eaten every left shoe in the village.',
    why: { archery: 'Nobody who got close came back with both shoes.', strength: 'By the footprints, it won\'t be pushed around.' },
    success: '{party} ran it out of the woods and over the county line, and it coughed up forty shoes on the way. Your house is all the village talks about. That, and whose shoe is whose.',
    failure: '{party} found it. It was bigger than the humming suggested. They came home with cracked ribs and no left shoes.',
  },
  cellar: {
    kind: 'monster', source: 'villager', title: 'Dragon, small, indoors',
    pitch: 'A young dragon has moved into the tavern cellar and is sitting on the ale. Feelings in the village are running very high.',
    why: { defense: 'It\'s a small cellar and a warm dragon.', strength: 'Somebody has to carry it up the stairs.' },
    success: '{party} went down behind a wet door and came up carrying the dragon, which had hiccups. It has a job at the smithy now. The village has bought them a great many drinks.',
    failure: '{party} went down behind a wet door. It dried faster than expected. They have a cough and no eyebrows, and the tavern is serving water.',
  },
  hedge: {
    kind: 'monster', source: 'liege', title: 'The hedge has teeth',
    pitch: 'Your liege\'s hedge maze has started biting. Four gardeners are up a statue, and there\'s a garden party coming.',
    why: { melee: 'Think of it as pruning something that prunes back.', speed: 'The paths close up behind you.' },
    success: '{party} cut a path to the statue, a path back, and, since they were there, a rather good peacock. The gardeners are down. Your liege is telling everyone.',
    failure: '{party} went in by the gate and came out over the top. The gardeners shouted advice throughout. {party} came home full of thorns, and the garden party has been moved indoors.',
  },
  serpent: {
    kind: 'monster', source: 'villager', title: 'The lake has a landlord',
    pitch: 'A lake serpent is charging the fishermen rent. It wants fish, which is what they were trying to catch in the first place.',
    why: { archery: 'You only get to see the head for a moment.', defense: 'The rest of it comes up under the boat.' },
    success: '{party} sat in a rowing boat until the serpent came up for its rent, then put an arrow through the contract. It has left for a quieter lake. The ballad is on its ninth verse.',
    failure: '{party} rowed out to argue. The serpent sank the boat, which it said was in the terms. They swam home, and have been by the fire ever since, bruised and sneezing.',
  },
  giant: {
    kind: 'monster', source: 'event', title: 'Giant asleep on the north road',
    pitch: 'A giant has lain down across the north road for a nap. It has been nine days. The queue has its own market now.',
    why: { strength: 'It takes four oxen to roll it, and the oxen said no.', archery: 'Its ear is a very long way up.' },
    success: '{party} rolled the giant halfway, then put an arrow with a bell on it right beside its ear. It sat up, said sorry to the whole queue, and left. People are calling it a battle. Let them.',
    failure: '{party} got the giant to roll over. Nobody had agreed which way. They were dug out by the front of the queue, to some applause.',
  },
  basilisk: {
    kind: 'monster', source: 'event', title: 'Basilisk in the bathhouse',
    pitch: 'One look from it turns you to stone, so the bathhouse is full of very surprised statues. It does wear off. Nobody can say when.',
    why: { archery: 'You have to shoot backwards, using a mirror.', speed: 'It\'s quick, and the floor is wet.' },
    success: '{party} backed in with a mirror and a good deal of front. The basilisk got one look at itself and left to have a think. The statues are thawing, and every one of them has a story about you.',
    failure: '{party} took a mirror. Steam, it turns out, is bad for mirrors. They came home stiff as a board and half granite, and somebody had hung towels on them.',
  },
} as const satisfies Record<string, QuestText>;

/** Every quest, the later parts of the stories included (stories.ts). */
export type QuestId = keyof typeof quests | keyof typeof STORY_QUESTS;
export const QUESTS: Readonly<Record<QuestId, QuestText>> = { ...quests, ...STORY_QUESTS };
export const QUEST_IDS = Object.keys(QUESTS) as readonly QuestId[];
/** Whether a save's quest is one this version knows. */
export const isQuest = (id: unknown): id is QuestId => typeof id === 'string' && Object.prototype.hasOwnProperty.call(QUESTS, id);
