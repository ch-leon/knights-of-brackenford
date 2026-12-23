// src/knights/lodgers/content.ts — who the strange lodgers are, and everything said about them.
import type { BuildingId } from '../../art/knights/village/catalogue';
import type { QuestId } from '../quests';

export const LODGER_IDS = ['dragon', 'griffin', 'key', 'lady'] as const;
export type LodgerId = (typeof LODGER_IDS)[number];
export const isLodgerId = (v: unknown): v is LodgerId => LODGER_IDS.includes(v as LodgerId);

export interface LodgerText {
  name: string;
  /** In the middle of a sentence: "the dragon". */
  short: string;
  /** The quest that sends it your way when it goes well. */
  quest: QuestId;
  /** What it says for itself at the gate. */
  gate: string;
  /** How it is getting on, once it lives here. */
  home: string;
  helps: string;
  nuisance: string;
  /** Without this building it is no help at all. */
  needs?: BuildingId;
  /** Said as it leaves for the home you found it. */
  leaves: string;
}

export const LODGER_TEXT: Readonly<Record<LodgerId, LodgerText>> = {
  dragon: {
    name: 'The dragon with hiccups', short: 'the dragon', quest: 'cellar',
    gate: 'Small, polite and slightly on fire. It has references from a wine cellar, and says the hiccups are nearly gone. Hic.',
    home: 'Sleeps in the forge and calls it a bit draughty. The smith has not needed to buy coal since. Or eyebrows.',
    helps: 'The smithy earns 3 more crowns a visit', nuisance: 'Now and then a hiccup shuts a building for a week', needs: 'smithy',
    leaves: 'The dragon has gone to a baker in Ember Fell. The baker is thrilled. The bread is very well done.',
  },
  griffin: {
    name: 'The griffin, slightly used', short: 'the griffin', quest: 'griffin',
    gate: 'It was told it couldn’t stay, so it went round to the other side of the gate and is trying again. It has brought you a hat.',
    home: 'Goes out searching all day and brings things home. Nobody has worked out how to tell it to stop.',
    helps: 'Most weeks it finds something worth a few crowns', nuisance: 'The market earns 2 crowns less a visit. It takes hats',
    leaves: 'The griffin has gone to live with a shepherd on Cold Tor. The sheep were not consulted.',
  },
  key: {
    name: 'The opinionated key', short: 'the key', quest: 'well',
    gate: 'A small enchanted key, left on the step. It knocked. It has already found four things wrong with the gate.',
    home: 'Hangs by the kitchen door and tells everybody how they should be doing that. It is usually right, which is worse.',
    helps: 'Each week one knight at home learns more, by being told how', nuisance: 'Now and then it locks a knight in the pantry, and they miss a week’s training',
    leaves: 'The key has gone to a locksmith’s in town. It rang the bell on the way in and asked for the manager.',
  },
  lady: {
    name: 'The Grey Lady', short: 'the Grey Lady', quest: 'ghost',
    gate: 'Newly married, two hundred years late, and looking for somewhere with thicker curtains. She came through the gate. Not when it was open.',
    home: 'Teaches at the chapel by day. By night she walks the barracks at two, sighing. Then again at three.',
    helps: 'The chapel gives another Piety lesson a visit', nuisance: 'The barracks give 25 less Energy. She sighs all night', needs: 'chapel',
    leaves: 'The Grey Lady has taken a tower by the sea with her husband. It has no roof. They say it’s perfect.',
  },
};

/** What the griffin drags in. Each is sold, or taken back for a reward. */
export const FINDS = [
  'a goose, livid', 'most of a scarecrow', 'one very good boot', 'a bishop’s umbrella', 'somebody’s washing, still on the line', 'a sign saying Beware of the Griffin', 'a wheel of cheese with a bite out of it',
  'a silver spoon and a baby’s complaint', 'a rival’s left gauntlet', 'a wedding cake, top layer only', 'three hats', 'the same boot again',
] as const;

/** What the key told them, after "The key told Pip". */
export const ADVICE = [
  'to bend the knees', 'that it had seen better swordwork from a hinge', 'to hold it by the other end', 'where to stand, at length', 'that confidence is not the same as aim', 'to try it again, but well',
] as const;

export const LODGER_WORDS = {
  arrives: (name: string): string => `${name} is at the gate, and would like to stay`,
  givesUp: (short: string): string => `${short[0]!.toUpperCase()}${short.slice(1)} got tired of waiting at the gate and left`,
  sentOn: (short: string): string => `You sent ${short} on its way`,
  movesIn: (short: string): string => `${short[0]!.toUpperCase()}${short.slice(1)} moved in`,
  singed: (building: string): string => `The dragon hiccuped. The ${building} is singed, and shut for a week`,
  shut: 'Shut this week. It is still smoking.',
  found: (what: string): string => `The griffin came home with ${what}`,
  advice: (name: string, what: string): string => `The key told ${name} ${what}`,
  locked: (name: string): string => `The key locked ${name} in the pantry to think about it. No training for them this week`,
  full: (places: number): string => `There is only room for ${places}. Find one of them a home first.`,
  notHere: 'They have already gone.',
} as const;
