// src/knights/joust/tells.ts — what the player is shown of a tell, and what they are told in words.
//
// The rival's body says it: the lance, the seat or the horse, and a nervous habit that says how far
// to trust them. The words are for anyone who asks for them, and always there for a screen reader.
// Nothing here knows whether a tell is true until the pass has been ridden.
import type { Fidget, Nerves } from '../../art/knights';
import { habitsOf, tellOf, type Habits, type Jouster, type JoustMatch, type Side, type Sign } from '../../match/joust';
import type { TextSize } from '../../core/state';

/** What a rider shows while they wait. */
export interface Showing { fidget?: Fidget; nerves?: Nerves }

/** Someone easy to read sweats, a bluffer whistles, and the rest sit still. It is who they are, so it never changes. */
const HABIT: Readonly<Record<Habits['face'], Nerves | undefined>> = { open: 'sweats', fair: undefined, poker: 'whistles' };
export const nervesOf = (r: Jouster): Nerves | undefined => HABIT[habitsOf(r).face];

export function showing(m: JoustMatch, side: Side): Showing {
  const tell = tellOf(m, side), nerves = nervesOf(m.riders[side]);
  return tell ? { fidget: tell.sign, ...(nerves ? { nerves } : {}) } : {};
}

const SEEN: Readonly<Record<Sign, string>> = { lance: 'pointing lance', seat: 'low seat', horse: 'restless horse' };
/** After the pass: what they showed and whether it was true, so the player learns the signs by riding. */
export function lesson(before: JoustMatch, side: Side, bluffed: boolean): string {
  const rider = before.riders[side], tell = tellOf(before, side), nerves = nervesOf(rider);
  if (!tell) return '';
  const moral = bluffed && nerves === 'whistles' ? ' Never trust a whistler.' : !bluffed && nerves === 'sweats' ? ' Sweat rarely lies.' : '';
  return `${rider.name}'s ${SEEN[tell.sign]} was ${bluffed ? 'a bluff' : 'honest'}.${moral}`;
}

/** Whether to print tells in words. The player's own choice wins; without one, bigger text asks for them. */
export const tellsInWords = (choice: boolean | undefined, textSize: TextSize | undefined): boolean => choice ?? (textSize !== undefined && textSize !== 'normal');
