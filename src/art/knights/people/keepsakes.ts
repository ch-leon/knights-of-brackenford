// src/art/knights/people/keepsakes.ts — which traits you can see. Each is one small thing a knight carries, so
// you know somebody by looking. It never sits on the head: hats, hair and moods have that to themselves.
//
// To add one: a line here, small pixels in keepsakesSmall.ts and a painting in keepsakesLarge.ts.

/** By trait id (src/knights/people/traits.ts), with what it is in words. */
export const KEEPSAKES = {
  'iron-seat': 'a horseshoe', 'takes-notes': 'a notebook and quill', 'heavy-sleeper': 'a pillow', 'crowd-darling': 'a pink heart', 'show-off': 'a peacock feather',
  'carrot-pockets': 'a bunch of carrots', 'hay-fever': 'a spotted hanky', 'lone-wolf': 'a wolf\'s head badge', 'mother-hen': 'a chick', 'eagle-eye': 'a spyglass',
  'barn-door': 'an arrow, stuck in them', 'giant-killer': 'a catapult', hothead: 'a small fire', sunny: 'a sunflower', 'dragon-manners': 'a very small dragon',
  geese: 'a goose, watching', 'good-nose': 'a bag of gold', 'no-direction': 'a map', 'silver-tongue': 'a red rose', 'works-for-pie': 'a pie',
  'expensive-tastes': 'an enormous jewel', 'old-campaigner': 'old medals', homebody: 'a mug of tea', polishes: 'a dazzling shine', rusty: 'rust', 'lucky-socks': 'a stripy sock',
  'healing-hands': 'a bottle of tonic',
} as const;
export type Keepsake = keyof typeof KEEPSAKES;

const isKeepsake = (id: string): id is Keepsake => Object.prototype.hasOwnProperty.call(KEEPSAKES, id);
/** What shows on somebody, in the order of their traits. Traits nobody could see are left out. */
export const keepsakesOf = (who: { traits?: readonly string[] }): Keepsake[] => (who.traits ?? []).filter(isKeepsake).slice(0, 2);
