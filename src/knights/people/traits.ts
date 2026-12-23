// src/knights/people/traits.ts — what makes a knight worth the bother, or more bother than worth.
//
// The wage ones work from here. The ones for training, mending, quests and renown work through habits.ts,
// so if a line about one of those changes, its numbers should too. The ones for the saddle work the same way
// through joustTraits.ts. The rest are for the melee, archery, mood and gear, and do nothing yet. Each line says what happens first, then earns its joke.
import type { StatId } from '../../art/knights/roster';
import type { Order } from './tuning';

export interface Trait {
  id: string;
  name: string;
  /** What it does, in words. */
  effect: string;
  kind: 'good' | 'bad' | 'mixed';
  /** Two traits about the same thing never land on one knight. */
  about: 'saddle' | 'learning' | 'fame' | 'horse' | 'nerve' | 'injury' | 'team' | 'aim' | 'foes' | 'monsters' | 'searching' | 'court' | 'pay' | 'travel' | 'temper' | 'kit' | 'luck';
  /** Only for knights it makes sense on. */
  needs?: { stat?: readonly [StatId, number]; under?: readonly [StatId, number]; from?: number; to?: number; orders?: readonly Order[] };
  /** Weekly wage is multiplied by this. */
  wage?: number;
}

export const TRAITS: readonly Trait[] = [
  { id: 'iron-seat', name: 'Iron Seat', kind: 'good', about: 'saddle', effect: 'The first fall of the day is only a wobble. Getting them off a horse for dinner is also a job.' },
  { id: 'loose-stirrups', name: 'Loose Stirrups', kind: 'bad', about: 'saddle', effect: 'A cracked shield knocks them off, unless they set it first. Has a favourite patch of mud.' },
  { id: 'takes-notes', name: 'Takes Notes', kind: 'good', about: 'learning', effect: 'Learns faster from training. Will read the notes back to you.' },
  { id: 'heavy-sleeper', name: 'Heavy Sleeper', kind: 'bad', about: 'learning', effect: 'Sometimes misses a week of training. The bell has been moved closer twice.' },
  { id: 'perfectionist', name: 'Perfectionist', kind: 'mixed', about: 'learning', effect: 'Learns faster from training, but only half as much from a competition they lose. Sulks alphabetically.' },
  { id: 'crowd-darling', name: 'Crowd Darling', kind: 'good', about: 'fame', effect: 'Their wins earn the house more renown. They wave too much, and it works.' },
  { id: 'show-off', name: 'Show-off', kind: 'mixed', about: 'fame', effect: 'When ahead in a joust, scrapes break the lance. Worse on quests, where nobody is watching.' },
  { id: 'no-fuss', name: 'Hates a Fuss', kind: 'bad', about: 'fame', effect: 'Their wins earn less renown. Leaves by the kitchen door.' },
  { id: 'carrot-pockets', name: 'Carrot Pockets', kind: 'good', about: 'horse', effect: 'Their horse never tires of spurring, and a scrape on the charge breaks the lance. It is not loyalty, it is the carrots.' },
  { id: 'hay-fever', name: 'Hay Fever', kind: 'bad', about: 'horse', effect: 'In spring, one good hit a day only scrapes. Sneezes in full plate, which echoes.' },
  { id: 'cool-head', name: 'Cool Head', kind: 'good', about: 'nerve', effect: 'From the last pass on, a rival who out-guesses them gains nothing. Hums, which is worse.' },
  { id: 'wobbly-knees', name: 'Wobbly Knees', kind: 'bad', about: 'nerve', effect: 'From the last pass on, they cannot bluff and their good hits only scrape. You can hear the armour rattle.' },
  { id: 'thick-skull', name: 'Thick Skull', kind: 'good', about: 'injury', effect: 'Mends a week sooner. The physician could find nothing in there to hurt.' },
  { id: 'glass-jaw', name: 'Glass Jaw', kind: 'bad', about: 'injury', effect: 'Takes a week longer to mend. Once pulled a muscle bowing.' },
  { id: 'daredevil', name: 'Daredevil', kind: 'mixed', about: 'injury', effect: 'A cracked shield scores four, not three, but gets hurt worse when it goes wrong.' },
  { id: 'team-player', name: 'Team Player', kind: 'good', about: 'team', effect: 'Everyone beside them in the melee fights a bit better.' },
  { id: 'lone-wolf', name: 'Lone Wolf', kind: 'mixed', about: 'team', effect: 'Out-guessing a rival is worth half as much again in a joust. Worse in a melee. Eats lunch facing the wall.' },
  { id: 'mother-hen', name: 'Mother Hen', kind: 'good', about: 'team', needs: { from: 30 }, effect: 'Your two youngest knights learn faster while they are home. Everyone wears a scarf.' },
  { id: 'eagle-eye', name: 'Eagle Eye', kind: 'good', about: 'aim', needs: { stat: ['archery', 45] }, effect: 'Shoots straighter at long range. Can also see who took the last pie.' },
  { id: 'barn-door', name: 'Misses Barns', kind: 'bad', about: 'aim', needs: { under: ['archery', 25] }, effect: 'Hopeless in an archery contest. The barn has forgiven them.' },
  { id: 'giant-killer', name: 'Giant Killer', kind: 'good', about: 'foes', effect: 'Halves whatever a better rider has over them. Brings a box to stand on.' },
  { id: 'flat-track', name: 'Picks on Squires', kind: 'mixed', about: 'foes', effect: 'Scrapes break the lance against a weaker rider. Against a better one, good hits only scrape.' },
  { id: 'hothead', name: 'Hothead', kind: 'mixed', about: 'temper', effect: 'When behind, refuses to set a shield, and scrapes break the lance. Has been asked to count to ten. Got to two.' },
  { id: 'poor-loser', name: 'Poor Loser', kind: 'bad', about: 'temper', effect: 'A loss sours the whole hall\'s mood. The chessboard is in the moat.' },
  { id: 'sunny', name: 'Always Whistling', kind: 'good', about: 'temper', effect: 'Lifts the mood of the whole house. One tune, but they mean it.' },
  { id: 'dragon-manners', name: 'Good with Dragons', kind: 'good', about: 'monsters', effect: 'Better on monster quests. Opens with a compliment about the wings.' },
  { id: 'geese', name: 'Afraid of Geese', kind: 'bad', about: 'monsters', effect: 'Worse on monster quests. A goose counts, and always will.' },
  { id: 'good-nose', name: 'Nose for Treasure', kind: 'good', about: 'searching', effect: 'Brings more crowns back from a search. Never says what else was there.' },
  { id: 'no-direction', name: 'Holds the Map Upside Down', kind: 'bad', about: 'searching', effect: 'Quests take a week longer. The scenery was lovely.' },
  { id: 'silver-tongue', name: 'Silver Tongue', kind: 'good', about: 'court', effect: 'Better at weddings and court. Gets asked to speak at strangers\' weddings.' },
  { id: 'foot-in-mouth', name: 'Says It Out Loud', kind: 'bad', about: 'court', effect: 'Worse at weddings and court. Asked the duke if it was a wig.' },
  { id: 'works-for-pie', name: 'Works for Pie', kind: 'good', about: 'pay', wage: 0.75, effect: 'Asks for a smaller weekly wage. There must be pie.' },
  { id: 'expensive-tastes', name: 'Expensive Tastes', kind: 'bad', about: 'pay', wage: 1.3, effect: 'Wants a bigger weekly wage. The velvet is not negotiable.' },
  { id: 'fast-starter', name: 'Fast Starter', kind: 'mixed', about: 'nerve', effect: 'Scrapes break the lance in the first pass. From the last pass on, it is the other way round.' },
  { id: 'slow-burner', name: 'Slow Burner', kind: 'mixed', about: 'nerve', effect: 'Scrapes break the lance from the last pass on. In the first pass, it is the other way round.' },
  { id: 'old-campaigner', name: 'Old Campaigner', kind: 'good', about: 'travel', needs: { from: 38 }, effect: 'Better on long quests and wars. Can sleep standing up, and does.' },
  { id: 'homebody', name: 'Homebody', kind: 'bad', about: 'travel', effect: 'Worse on long quests and wars. Writes to their pillow.' },
  { id: 'polishes', name: 'Polishes Everything', kind: 'good', about: 'kit', effect: 'Their gear wears out more slowly. You can shave in the breastplate.' },
  { id: 'rusty', name: 'Left It in the Rain', kind: 'bad', about: 'kit', effect: 'Their gear wears out faster. Squeaks at funerals.' },
  { id: 'lucky-socks', name: 'Lucky Socks', kind: 'good', about: 'luck', effect: 'One miss a day turns into a scrape. The socks may not be washed.' },
  { id: 'healing-hands', name: 'Healing Hands', kind: 'good', about: 'injury', needs: { stat: ['piety', 50] }, effect: 'Hurt knights mend twice as fast while they are home and well. Cold hands, mind.' },
];

const byId = new Map(TRAITS.map((t) => [t.id, t]));
/** Throws on an id that isn't there, so a renamed trait can't show as a blank. */
export function trait(id: string): Trait {
  const t = byId.get(id);
  if (!t) throw new Error(`No trait ${id}`);
  return t;
}
