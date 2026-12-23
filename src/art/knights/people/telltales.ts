// src/art/knights/people/telltales.ts — which traits you can see. Each is one small thing a knight carries, so
// you know somebody by looking. It never sits on the head: hats, hair and moods have that to themselves.
//
// To add one: a line here, small pixels in telltalesSmall.ts and a painting in telltalesLarge.ts.

/** By trait id (src/knights/people/traits.ts), with what it is in words. */
export const TELLTALES = {
  'iron-seat': 'a horseshoe', 'takes-notes': 'a notebook and quill', 'heavy-sleeper': 'a pillow', 'crowd-darling': 'a pink heart', 'show-off': 'a peacock feather',
  'carrot-pockets': 'a bunch of carrots', 'hay-fever': 'a spotted hanky', 'lone-wolf': 'a wolf\'s head badge', 'mother-hen': 'a chick', 'eagle-eye': 'a spyglass',
  'barn-door': 'an arrow, stuck in them', 'giant-killer': 'a catapult', hothead: 'a small fire', sunny: 'a sunflower', 'dragon-manners': 'a very small dragon',
  geese: 'a goose, watching', 'good-nose': 'a bag of gold', 'no-direction': 'a map', 'silver-tongue': 'a red rose', 'works-for-pie': 'a pie',
  'expensive-tastes': 'an enormous jewel', 'old-campaigner': 'old medals', homebody: 'a mug of tea', polishes: 'a dazzling shine', rusty: 'rust', 'lucky-socks': 'a stripy sock',
  'healing-hands': 'a bottle of tonic',
} as const;
export type Telltale = keyof typeof TELLTALES;

const isTelltale = (id: string): id is Telltale => Object.prototype.hasOwnProperty.call(TELLTALES, id);
/** What shows on somebody, in the order of their traits. Traits nobody could see are left out. */
export const telltalesOf = (who: { traits?: readonly string[] }): Telltale[] => (who.traits ?? []).filter(isTelltale).slice(0, 2);
