// src/knights/house/supperWords.ts — everything that gets said over supper.
//
// Writing one: `{name}` is who it is about and `{other}` is somebody else at the table, who wasn't there when
// it happened. A line with `{other}` is only used when there is somebody. TOPIC_WORDS lists what else each
// topic may use. Any knight can be dropped in, so call them "they". After a fall or a failed quest `{name}`
// is in the infirmary, not at the table. Say only what the topic promises, and nobody dies.
//
// Every topic needs at least one line that works for anybody and has no `{other}` in it.
//
// This is gossip, not news: small, petty and mostly about the food. The Brackenford Crier does headlines.
// Tone: docs/hub/tone.md, in armour.
import type { KnightId, StatId } from '../../art/knights/roster';
import type { QuestId, QuestKind } from '../quests';
import type { CompetitionId } from '../tourney';

export const SUPPER_TOPICS = [
  'won', 'mixed', 'lost', 'fell', 'contest', 'questWon', 'questLost', 'unpaid', 'backPay', 'joined', 'left', 'raise', 'fit', 'stat', 'quiet', 'empty',
] as const;
export type SupperTopic = (typeof SUPPER_TOPICS)[number];

export interface SupperLine {
  say: string;
  /** Only after these: a competition, a quest or a kind of quest, or a stat that went up. */
  on?: readonly (CompetitionId | QuestId | QuestKind | StatId)[];
  /** Only about these knights: a named one, or anybody with this trait (an id from people/traits.ts). */
  by?: readonly (KnightId | (string & {}))[];
}

const WHO = ['name', 'other'];
export const TOPIC_WORDS: Readonly<Record<SupperTopic, readonly string[]>> = {
  won: [...WHO, 'event'], mixed: [...WHO, 'event'], lost: [...WHO, 'event'], fell: [...WHO, 'event'], contest: [...WHO, 'event'],
  questWon: [...WHO, 'quest'], questLost: [...WHO, 'quest'],
  unpaid: WHO, backPay: WHO, joined: WHO, left: WHO, raise: WHO, fit: WHO, stat: WHO, quiet: WHO, empty: [],
};

export const SUPPER_LINES: Readonly<Record<SupperTopic, Readonly<Record<string, SupperLine>>>> = {
  /** Rode, and won every joust. Their side may still have lost, if it was house against house. */
  won: {
    bigger: { say: '{name} has told the story three times. The other rider gets bigger every time.' },
    asked: { say: '{other} asked how {event} went. That was before the bread came out.' },
    forks: { say: '{name} is showing {other} how it was done, with two forks. One fork is having a terrible day.' },
    barely: { say: '"I barely noticed," says {name}, who has barely mentioned anything else.' },
    rule: { say: '{name} says the winner gets the big pie. {other} has asked to see that rule written down.' },
    horse: { say: '{name} says the horse did most of it. The horse was not offered any pie.' },
    grand: { on: ['grand'], say: '{name} won everything at the Grand Tourney and still had to wash up. It was {name}\'s turn.' },
    quarterday: { on: ['quarterday'], say: '"It\'s only a cup," says {name}, drinking out of it slowly, where everyone can see.' },
    novices: { on: ['novices'], say: 'The boots were the loudest thing in the hall, until {name} started talking.' },
    heavies: { on: ['heavies'], say: '{name} won by refusing to move, and is doing it again now, in front of the pie.' },
    pigfair: { on: ['pigfair'], say: 'A pig has followed {name} home. {name} says it\'s a fan.' },
    grudge: { on: ['grudge'], say: '{name} got the last word in the end. It was "hat".' },
    stranger: { on: ['stranger'], say: '"You never got their name?" says {other}. "It\'s very loud in a helmet," says {name}.' },
    goose: { on: ['goose'], say: '"So I rode for the goose?" says {name}. "For the farmer," says {other}. "About the goose," says {name}. "Yes," says {other}.' },
    neighbours: { on: ['neighbours'], say: '"It was never about the hedge," says {name}, who has brought home some of the hedge.' },
    banners: { on: ['banners'], say: '{name} was told to iron the banner and got a taste for it. {other}\'s socks have creases.' },
    cheese: { on: ['cheese'], say: 'Cheese soup tonight, cheese pie tomorrow. {name} has fed us until about March.' },
    garden: { on: ['garden'], say: '{name} won so politely that the loser sent a thank-you note.' },
    bridge: { on: ['bridge'], say: '{name} spent all day on a bridge and would like to sit in a chair. {other} is in it.' },
    ogre: { on: ['ogre'], say: '{name} sorted the ogre\'s toll money into two piles: "ogre" and "supper".' },
    torra: { by: ['torra'], say: 'Torra was asked for a speech. "Won," said Torra, and passed the potatoes.' },
    cael: { by: ['cael'], say: 'Cael says it was all in the wrist. Nobody had asked about the wrist.' },
    pip: { by: ['pip'], say: '"Did you see? Did you all see?" Everybody saw. Pip was standing on the table by then.' },
    iri: { by: ['iri'], say: 'Iri won without a hair out of place. {other} has started carrying a comb.' },
    hesper: { by: ['hesper'], say: 'Hesper is not one to boast, and has now said so four times.' },
    bram: { by: ['bram'], say: 'Bram celebrated quietly. The new table comes on Tuesday.' },
    osric: { by: ['osric'], say: 'Osric thanked heaven for the win, then asked heaven to pass the mustard.' },
    aldous: { by: ['aldous'], say: 'Aldous has drawn {event} on the tablecloth, with arrows. Nobody may move the gravy.' },
    darling: { by: ['crowd-darling', 'show-off'], say: '{name} waved on the way in to supper. {name} waved at the stew.' },
    fuss: { by: ['no-fuss'], say: '{name} won, and has asked us not to make a thing of it. We have made a cake of it.' },
  },
  /** Won at least one and lost at least one. */
  mixed: {
    some: { say: '{name} won some and lost some, and has so far mentioned some.' },
    well: { say: '"It was going so well," says {name}, and tells us how well. Then it is time for bed.' },
    goodBit: { say: '{name} tells {event} up to the good bit, then asks if anyone wants more pie.' },
    end: { say: '{other} wants to know how the story ends. {name} says that was the end.' },
    middle: { say: '{name} says it is the middle of a joust that counts. {other} was fairly sure it was the end.' },
    pip: { by: ['pip'], say: 'Pip won one. Pip would like the other one looked into.' },
    aldous: { by: ['aldous'], say: 'Aldous reports a victory, followed by "events".' },
  },
  /** Rode and won nothing, but came home in one piece. */
  lost: {
    lance: { say: '{name} says the lance was bent. {other} has been out to look at the lance.' },
    gravy: { say: '"Next time," says {name}, to the gravy.' },
    loudly: { say: 'Nobody mentioned {event} at supper. They did it very loudly.' },
    bread: { say: '"How did it go?" says {other}. "Is there more bread?" says {name}.' },
    saddle: { say: '{name} has found eleven things wrong with the saddle, and supper is only half over.' },
    grand: { on: ['grand'], say: '{name} says it was an honour just to be asked. {name} says it with a mouth full of somebody else\'s pie.' },
    pigfair: { on: ['pigfair'], say: '{other} has stopped asking {name} what the stain is.' },
    grudge: { on: ['grudge'], say: '{name} has stopped wearing the hat.' },
    stranger: { on: ['stranger'], say: '{name} wants it written down that the stranger cheated. Nobody can say how. That\'s how good it was.' },
    goose: { on: ['goose'], say: 'The wrong farmer got the goose, says {name}. The goose seemed fine about it.' },
    neighbours: { on: ['neighbours'], say: '{name} has started saying "good evening" to the hedge in a certain way.' },
    cheese: { on: ['cheese'], say: 'No cheese tonight. Nobody look at {name}.' },
    bridge: { on: ['bridge', 'ogre'], say: '"It\'s a perfectly good bridge," says {name}. "Let them have a go on it."' },
    torra: { by: ['torra'], say: '"Hm," says Torra, about {event}. It\'s the most anyone has got out of Torra all day.' },
    cael: { by: ['cael'], say: 'Cael blames the light, the wind and the other rider, who was in the way.' },
    pip: { by: ['pip'], say: 'Pip lost, but got to stroke somebody else\'s horse, so it\'s hard to say.' },
    bram: { by: ['bram'], say: 'Bram took it well. The door will be back on by the weekend.' },
    aldous: { by: ['aldous'], say: 'Aldous calls it "a planned withdrawal". {other} has asked to see the plan.' },
    poorLoser: { by: ['poor-loser'], say: '{name} did not throw the plate. {name} put it down very fast.' },
    perfectionist: { by: ['perfectionist'], say: '{name} has written down everything that went wrong at {event}. There is an index.' },
  },
  /** Came off a horse at a competition and got hurt. The infirmary has them. */
  fell: {
    tactical: { say: '{name} says it was a tactical lie-down.' },
    started: { say: 'A note has come from {name} in the infirmary. It says "the horse started it".' },
    potato: { say: '{other} has been acting out {name}\'s fall with a spoon and a potato. The potato is very good.' },
    high: { say: '{other} wondered how high up a horse is. {name} sent word from the infirmary: "Higher."' },
    fuss: { say: '{name} says the physician is making a fuss. {name} says it lying down, and very quietly.' },
    grand: { on: ['grand'], say: '{name}\'s mother was at the Grand Tourney. She has written. It\'s four pages.' },
    novices: { on: ['novices'], say: '{name} now knows which end of the lance is which. It was the other one.' },
    heavies: { on: ['heavies'], say: '"I didn\'t fall," says {name}, from bed. "I was put down, like a wardrobe."' },
    pigfair: { on: ['pigfair'], say: '{name} has the infirmary to themselves tonight. It isn\'t the injury. It\'s the smell.' },
    grudge: { on: ['grudge'], say: '"It was the principle," says {name}, whose hat no longer goes on over the bandage.' },
    stranger: { on: ['stranger'], say: '{name} says the stranger whispered "sorry, love" on the way past, and isn\'t ready to talk about it.' },
    goose: { on: ['goose'], say: '"The goose laughed," says {name}. The physician has written it down.' },
    neighbours: { on: ['neighbours'], say: 'The hedge broke {name}\'s fall. Then it broke some of {name}.' },
    banners: { on: ['banners'], say: 'The banner was ironed for the day. {name} was flattened separately.' },
    cheese: { on: ['cheese'], say: '{name} remembers nothing after the words "mind the cheese".' },
    garden: { on: ['garden'], say: '{name} is sorry about the roses, and has brought most of the thorns home to prove it.' },
    bridge: { on: ['bridge', 'ogre'], say: '{name} would like whoever measured that bridge to come and measure it again.' },
    pip: { by: ['pip'], say: 'Pip has asked if the bandage can be bigger, so that people can see it from the road.' },
    torra: { by: ['torra'], say: '"Ow," said Torra. The physician has asked everyone to give Torra some space.' },
    daredevil: { by: ['daredevil'], say: '{name} would do it again. {name} tried to, on the way to the infirmary.' },
    glassJaw: { by: ['glass-jaw'], say: 'The infirmary keeps a bed made up for {name}. It has a little name plate now.' },
  },
  /** Anything that isn't jousting. The diary doesn't say how it went, and they may be hurt, so say nothing about either. */
  contest: {
    looked: { say: '{name} says it went better than it looked. {event} looked like a lot.' },
    word: { on: ['pies'], say: '{name} would like everybody to stop saying "pie".' },
    slice: { on: ['pies'], say: '{other} has put a slice aside for {name}, to see what happens.' },
    fault: { on: ['dragons'], say: '{name} says the dragon knew the way, so nothing was anybody\'s fault.' },
    form: { on: ['dragons'], say: '{name} has given the dragon back. The form had a box for "singed".' },
    rhyme: { on: ['poetry'], say: '{name} rhymed "valour" with "more or less". It is still being discussed.' },
    encore: { on: ['poetry'], say: '{other} says that what {name} did at {event} is not to be done in the hall.' },
    ready: { on: ['hats'], say: '{name} says a scarecrow should be ready for anything.' },
    parrot: { on: ['popinjay'], say: '{name} says the parrot looked at them first.' },
    beams: { on: ['popinjay'], say: '{name} can\'t stop looking up. {other} has gone to check the beams for parrots.' },
    hats: { on: ['hats'], say: 'Since {event}, {other} keeps a hand on their hat whenever {name} is mentioned.' },
  },
  questWon: {
    horses: { say: '{name} is back, and has a story. {other} has gone to see about the horses.' },
    order: { say: '{name} missed these beds, this table and these people, in that order.' },
    there: { say: '"You had to be there," says {name}. {other} is quite happy not to have been.' },
    again: { say: '{name} is home, and asked what we were having. Then had it. Then asked again.' },
    search: { on: ['search'], say: '{name} can find anything now, says {name}. {other} has asked about the other ladle.' },
    war: { on: ['war'], say: '{name} says the food was better at the war. The cook heard.' },
    court: { on: ['court'], say: '{name} has come back from court holding a mug with one finger out. {other} gives it a week.' },
    monster: { on: ['monster'], say: '"It was this big," says {name}, who has had to go outside to show us.' },
    griffin: { on: ['griffin'], say: 'The griffin can\'t stay. It has been given a blanket, a bowl and a name, but it can\'t stay.' },
    heir: { on: ['heir'], say: 'Fresh buns tonight, made by a lord\'s own heir. {name} says all quests should end in buns.' },
    well: { on: ['well'], say: 'The new key says the stew needs salt. Nobody asked the key.' },
    lute: { on: ['lute'], say: '{name} is still humming one of the lute\'s songs, and has been asked to finish it outside.' },
    geese: { on: ['geese'], say: 'There are geese at the window. {name} says they\'re on our side now. They don\'t look it.' },
    duke: { on: ['duke'], say: '{other} thinks we should let the duke win next year, to be polite. He writes such nice letters.' },
    pies: { on: ['pies'], say: 'Barricade for supper again. {name} is on the crust.' },
    matchmaker: { on: ['matchmaker'], say: 'There\'s a frog in the gravy. {name} says that\'s how you know it went well.' },
    ghost: { on: ['ghost'], say: 'It\'s very quiet without the ghost sighing. {other} has been filling in.' },
    shoes: { on: ['shoes'], say: '{other} has a left shoe again, thanks to {name}. It\'s not {other}\'s left shoe.' },
    cellar: { on: ['cellar'], say: 'The dragon came over from the smithy for supper. The soup was hot, then it was gone, then so was the bowl.' },
    serpent: { on: ['serpent'], say: 'They sang all nine verses about the serpent. {name} thought it could do with a tenth.' },
    giant: { on: ['giant'], say: '{name} can wake a giant with one arrow. {other} still missed breakfast.' },
    dragons: { by: ['dragon-manners'], on: ['monster'], say: '{name} only told it that it had lovely teeth. {name} says you should try it, {other}.' },
    homebody: { by: ['homebody'], say: '{name} is home, and has gone up to say hello to the pillow.' },
    lost: { by: ['no-direction'], say: '{name} came home by the scenic route. It is not on the way. It is not on the map.' },
  },
  /** Always hurt, so always in the infirmary. */
  questLost: {
    plan: { say: '"We had a plan," says {name}, from bed. Nobody has ever seen the plan.' },
    broth: { say: '{other} took {name} some broth and came back with the whole story. It was a long broth.' },
    nearly: { say: '{name} says it nearly worked. {name} says so whenever anybody opens the infirmary door.' },
    search: { on: ['search'], say: '{name} didn\'t find it, but did find a loose step, a low beam and a second loose step.' },
    war: { on: ['war'], say: 'The war was mostly walking, says {name}, and then it was mostly running.' },
    court: { on: ['court'], say: '{name} would like to go somewhere safer next time, such as a war.' },
    monster: { on: ['monster'], say: '"It was this big," says {name}, who can\'t lift that arm yet.' },
    griffin: { on: ['griffin'], say: 'The griffin flew over at supper time. It was wearing the hat.' },
    well: { on: ['well'], say: 'The well has asked after {name}. Nobody is to answer it.' },
    cheese: { on: ['cheese'], say: '{name} says the map was wrong. The map was upside down. The map was fine.' },
    lute: { on: ['lute'], say: 'Somebody hummed a love song outside the infirmary. {name} threw a boot.' },
    geese: { on: ['geese'], say: '{name} has sent back the feather pillow.' },
    siege: { on: ['siege'], say: '{name} was hit by a wardrobe. {other} wants to know if it was a nice one.' },
    duke: { on: ['duke'], say: 'A get-well card has come from the duke for {name}. There\'s a pressed flower in it.' },
    barrow: { on: ['barrow'], say: '{other} was drumming on the table with two spoons. {name} can hear it from the infirmary, and has asked very nicely.' },
    pies: { on: ['pies'], say: '{name} would like supper sent over without gravy, please, from now on.' },
    champion: { on: ['champion'], say: '"It was a lovely cake," says {name}, who has seen it from the inside.' },
    duchess: { on: ['duchess'], say: 'The physician says {name} will dance again. The physician has never seen {name} dance.' },
    cellar: { on: ['cellar'], say: '{name} has no eyebrows, so nobody can tell how they feel about it.' },
    hedge: { on: ['hedge'], say: '{other} has pulled forty thorns out of {name}, and counted them out loud.' },
    serpent: { on: ['serpent'], say: '{name} has now read the serpent\'s terms. It does say about the boat.' },
    basilisk: { on: ['basilisk'], say: '{name} is still half stone, and nice and cool. {other} has stood the milk there.' },
    geeseFear: { by: ['geese'], say: '{name} wants to know if there will be geese next time. {name} has asked for that in writing.' },
  },
  /** Nobody got all their wages. {name} is whoever is loudest about it. */
  unpaid: {
    nothing: { say: '"I\'m not saying anything," says {name}, who has been not saying it since noon.' },
    bread: { say: '{name} has started charging for passing the bread.' },
    bowl: { say: '{name} has put an empty bowl in the middle of the table. It has a label. The label says "wages".' },
    ham: { say: '{name} asked to be paid in ham. The cook has moved the ham.' },
    polite: { say: '{name} said "please" and "thank you" all through supper. It was horrible.' },
    knock: { say: '{name} has offered to look for the wages in the wine cellar, for as long as it takes.' },
    song: { say: '{name} has written a song about wages. It has one word and a great many verses.' },
    candle: { say: '{name} is sharing one candle with {other}, to make a point. {other} has the end that drips.' },
    pie: { by: ['works-for-pie'], say: '{name} says pie is as good as money. The others have asked {name} to stop helping.' },
    velvet: { by: ['expensive-tastes'], say: '{name} is down to one velvet cushion, and has told us all about the other one.' },
  },
  /** Wages were late, and now there is nothing owing. */
  backPay: {
    friends: { say: '{name} has been paid, and is friends with everyone again, one at a time, in order of rank.' },
    bit: { say: 'The wages came. {name} bit a crown to check it was real. It was. The tooth was not.' },
    lend: { say: '{name} has been paid at last. {other} has just remembered lending {name} something.' },
  },
  joined: {
    seat: { say: '{name} is new, and sat in {other}\'s seat. Nobody has breathed since.' },
    goodNight: { say: '{name} asked if the food is always like this. {other} said no, this is a good night.' },
    bed: { say: '{other} told {name} that the bed by the window is the best one. It is not the best one.' },
    lastPlace: { say: '{name} says they did it differently at the last place. That\'s three times now. {other} is counting.' },
    suppers: { say: '{name} is new here, and has had three suppers. Nobody has said that it\'s one each.' },
    stories: { say: '{name} laughed at one of {other}\'s stories. Nobody had told {name} there are more.' },
  },
  /** {name} is somebody who doesn't live here any more, in full: "Dame Torra Flint". */
  left: {
    elbows: { say: 'There\'s a gap at the table where {name} sat. {other} has both elbows in it.' },
    boots: { say: '{other} misses {name} already, and is wearing the boots {name} left behind.' },
    eyes: { say: 'Nobody cried when {name} left. {other} had something in both eyes.' },
    cook: { say: '{name} has left, and nobody has told the cook. There is a lot of stew.' },
    pie: { say: '{name} has gone. We cut the pie the same as always, and then nobody wanted the spare bit. Then {other} did.' },
  },
  /** They have just signed for more than they were on. */
  raise: {
    sum: { say: '{name} did a sum on the table in gravy. It came out as more money, and you signed it.' },
    better: { say: '"I\'m not greedy," says {name}. "I\'m just better than I was."' },
    chair: { say: '{other} asked what {name} is on these days. "A chair," said {name}.' },
    tastes: { by: ['expensive-tastes'], say: '{name} is spending the extra on velvet. {name} says it as if it were bread.' },
  },
  /** Out of the infirmary. */
  fit: {
    scar: { say: '{name} is out of the infirmary, and will show anyone the scar. {other} was eating.' },
    pudding: { say: '{name} is better. {other} had been getting {name}\'s pudding. There has been a long look.' },
    plate: { say: '{name} is well enough to carry a plate again, and has taken the news badly.' },
    bed: { say: '{name} is up and about, and says you can\'t get a decent lie-in anywhere else.' },
    skull: { by: ['thick-skull'], say: '{name} is fine. The physician tapped it twice and it rang.' },
  },
  /** Nothing much happened, but {name} got better at something. */
  stat: {
    jar: { on: ['strength'], say: '{name} opened the jar. We are still finding the jar.' },
    wrestle: { on: ['strength'], say: 'There was arm wrestling after the pudding. {name} won. The table lost.' },
    potatoes: { on: ['speed'], say: '{name} is getting quicker. {other} looked away for a moment and has no potatoes.' },
    first: { on: ['speed'], say: '{name} was first to supper again, and would like it to count as training.' },
    roll: { on: ['defense'], say: '{other} threw a roll. {name} blocked it without looking up. More rolls have been sent for.' },
    sausage: { on: ['defense'], say: 'Nobody can get the last sausage off {name}. {name} has brought the shield to the table.' },
    carve: { on: ['melee'], say: '{name} carved the chicken in two strokes. The third was the table.' },
    straw: { on: ['melee'], say: '"The straw man started it," says {name}.' },
    pea: { on: ['archery'], say: '{name} can land a pea in a mug from the far end of the hall. {other} was drinking from it.' },
    candles: { on: ['archery'], say: '{name} shot out all the candles from the doorway. It was very good. It is also very dark.' },
    grace: { on: ['piety'], say: '{name} said a few words before supper. Supper is now cold.' },
    forgiven: { on: ['piety'], say: '{name} has forgiven {other}. {other} would like to know what for.' },
    torra: { by: ['torra'], say: '"Good week," says Torra. {other} had to sit down.' },
    cael: { by: ['cael'], say: 'Cael has fed Pudding the horse, and eaten pudding the pudding, and is fairly sure it was that way round.' },
    pip: { by: ['pip'], say: 'Pip fell asleep in the custard. It has been a big week.' },
    iri: { by: ['iri'], say: 'Iri says the cape is for riding. {other} has shut it in the door twice since the bread.' },
    hesper: { by: ['hesper'], say: 'Hesper stood guard over the last pie all night. Around midnight, the pie was lost.' },
    bram: { by: ['bram'], say: 'Bram asked for a fork. Everyone was so surprised that nobody had one ready.' },
    osric: { by: ['osric'], say: 'Osric blessed the stew. Then Osric looked at the stew, and blessed it again.' },
    aldous: { by: ['aldous'], say: 'Aldous called for order at supper. {other} ordered the pie.' },
    notes: { by: ['takes-notes'], say: '{name} took notes all through supper. {other} is in them.' },
    whistle: { by: ['sunny'], say: 'That tune again. {name} has added a verse.' },
    hen: { by: ['mother-hen'], say: '{name} has cut up {other}\'s meat. {other} is a grown knight.' },
    mustard: { by: ['no-direction'], say: '{name} went to fetch the mustard, and hasn\'t been seen since the first course.' },
    honest: { by: ['foot-in-mouth'], say: '{name} told the cook the truth. It\'s bread tonight.' },
    honk: { by: ['geese'], say: 'Something honked in the yard. {name} is eating under the table tonight.' },
    carrots: { by: ['carrot-pockets'], say: '{name} reached for a clean handkerchief and put four carrots on the table. Nobody asked.' },
  },
  /** Nothing happened at all. */
  quiet: {
    mustard: { say: '"Pass the mustard," says {name}. That was the big moment.' },
    stew: { say: '{name} says it was stew last night too. The cook says it is the same stew.' },
    lid: { say: '{name} and {other} can\'t agree if a pie with no lid is a pie. There has been a vote. There will be another.' },
    spoon: { say: '{name} has a new spoon. We have all had a look at it.' },
    bowl: { say: '{name} would like to know who keeps putting the empty jug back.' },
    rain: { say: '{name} thinks it might rain. We all had a turn at that one.' },
    pie: { say: 'There was one slice of pie left. {name} was very brave about it, and then had it.' },
    story: { say: '{other} has started the one about the ladder. {name} has heard the one about the ladder.' },
    chair: { say: '{name} says one leg of the bench is short. {other} says it isn\'t the bench.' },
  },
  /** Everybody is out or in bed, and there is nothing to say about it. */
  empty: {
    cook: { say: 'Nobody came to supper. The cook ate very well.' },
    echo: { say: 'There was nobody at the table. The dog had the good chair, and everything else.' },
  },
};
