// src/knights/quests/letters.ts — what knights write home halfway through a long quest, and what you can say
// back. Every quest away for LETTERS.from weeks or more needs one. The numbers are in tuning.ts, the rules in road.ts.
//
// Written by whoever leads, about "we", which has to read well for one knight on their own too (they have a
// horse). It must be true however the quest ends, so nothing is won or lost in a letter. Tone: docs/hub/tone.md.
import type { QuestId } from './content';

export interface Letter {
  text: string;
  /** Go for more. On a button, so a few words. */
  push: string;
  /** Take less, and be surer of it. */
  safe: string;
}

export const LETTER: Readonly<Partial<Record<QuestId, Letter>>> = {
  // Searches
  heir: { text: 'We have found an inn where the heir was seen on Tuesday, leaving by the window. The landlord says he knows more. He says it with his hand out.', push: 'Follow the window', safe: 'Pay the landlord' },
  griffinGone: { text: 'Still going north. We passed a scarecrow with no hat and a very smug look, so we must be close. There is a short way over the tops, if the wind holds.', push: 'Over the tops', safe: 'Keep to the road' },
  // Wars
  geese: { text: 'The geese hold the high ground. We could go for their leader, a large one called Gerald. Or we could wait. They do seem to like bread.', push: 'Go for Gerald', safe: 'Send for more bread' },
  siege: { text: 'He has thrown both armchairs and we think he is down to the dining set. We could rush the gate now. Or sit here and let him run out of chairs.', push: 'Rush the gate', safe: 'Let him run out' },
  trolls: { text: 'The trolls have offered us jobs. There is a pension. Failing that, they will wrestle us for all the bridges at once, best of three. Please advise.', push: 'All the bridges at once', safe: 'One bridge at a time' },
  duke: { text: 'The duke sent a cake over, with a note about where he means to attack on Thursday. It is either very kind or very clever. The cake is lemon.', push: 'Set a trap for Thursday', safe: 'Dig in and eat the cake' },
  barrow: { text: 'Every night we knock them down, and every morning they are up again looking for a leg. There is a way into the barrow round the back. It is dark and it hums.', push: 'Go in after them', safe: 'Bless the fence' },
  pies: { text: 'The barricade is steak on the left and apple on the right. We could go straight through the middle. Or we could eat our way in, from the pudding end.', push: 'Through the middle', safe: 'Start with the apple' },
  crumbPond: { text: 'The republic has sent an ambassador. It is a duck. It has given us until noon, or we think that is what it meant. We could wade in early.', push: 'Wade in early', safe: 'Talk to the duck' },
  crumbBeds: { text: 'He has thrown nine beds and the pile is nearly up to the window. One more night and we could climb it. Or we could climb it now, while it is still wobbling.', push: 'Climb it now', safe: 'Wait for one more bed' },
  dukeSocks: { text: 'We can see the sock wagon from here. It is guarded by one man and he is asleep. This seems too easy, and we have thought that before.', push: 'Go for the wagon', safe: 'Hold the ridge' },
  dukeGuest: { text: 'The duke has asked if we would like to stay for the week. We explained that it is our castle. His champion offers us a bout on the lawn, winner takes the meadow.', push: 'Winner takes the meadow', safe: 'Ask for best of three' },
  // Weddings and court
  escort: { text: 'The harp has fallen off twice. The aunts know a short way through the woods, and so do some men who are following us. The long way has a nice tea room.', push: 'Through the woods', safe: 'The tea room way' },
  matchmaker: { text: 'Four villages so far, and four slaps. We could read the list aloud in the market square. It would be quick. It would also be the bit about frogs.', push: 'Read it out loud', safe: 'Ask one at a time' },
  dragonWedding: { text: 'The two families have been put at the same table. We could move them now, before the soup, or get everyone dancing and hope. The best man is still writing.', push: 'Get everyone dancing', safe: 'Move the tables' },
  duchess: { text: 'Through to the last three. The other two have capes. There is a chance to show off in the napkin round, and a swan has been mentioned.', push: 'Fold the swan', safe: 'Fold a neat square' },
  dukeHobby: { text: 'Fishing is out. He kept trying to surround them. He is asking about bees, and also about something called fencing, which we think he has misheard on purpose.', push: 'A great many bees', safe: 'One small beehive' },
  ghostDuets: { text: 'We have found two inns by the sea. One is cosy. The other is huge, on a cliff, and the landlord calls the draughts a feature.', push: 'The one on the cliff', safe: 'The cosy one' },
  // Monsters
  serpent: { text: 'It has been up twice. It wants to see our fishing papers. We could row out over the deep bit, where it sleeps, or stay in the shallows and complain loudly.', push: 'Row out over the deep', safe: 'Complain from the shallows' },
};
