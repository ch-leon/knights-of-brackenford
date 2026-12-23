// src/knights/melee/captain.ts — how a side runs itself when nobody is telling it what to do: where it
// stands people, what it shouts, and what gets overheard the night before.
import { other } from '../../match/joust';
import type { StatId } from '../../art/knights/roster';
import { branch, weighted } from '../people/roll';
import { shoutsLeft } from './melee';
import { standing } from './moves';
import { MELEE_TUNING as T } from './tuning';
import { POSTS, TEAM, type Fighter, type Man, type Melee, type Placing, type Post, type Shout, type Side } from './types';

/** How well a knight suits a post, on the same scale as their stats. */
export const fit = ({ stats }: Pick<Fighter, 'stats'>, post: Post): number =>
  Object.entries(T.fit[post]).reduce((sum, [stat, share]) => sum + stats[stat as StatId] * share, 0);

type Shape = Readonly<Record<Post, number>>;
/** Every way to share four knights between the three posts. */
export const SHAPES_OF_FOUR: readonly Shape[] = Array.from({ length: TEAM + 1 }, (_, front) =>
  Array.from({ length: TEAM + 1 - front }, (_, flank) => ({ front, flank, banner: TEAM - front - flank }))).flat();

const PLACINGS: readonly Placing[] = POSTS.flatMap((a) => POSTS.flatMap((b) => POSTS.flatMap((c) => POSTS.map((d) => [a, b, c, d] as const))));

/** The best use of these four in this shape. */
export function bestPlacing(team: readonly Fighter[], shape: Shape): Placing {
  const suits = PLACINGS.filter((p) => POSTS.every((post) => p.filter((x) => x === post).length === shape[post]));
  const worth = (p: Placing): number => p.reduce((sum, post, i) => sum + fit(team[i]!, post), 0);
  return suits.reduce((best, p) => (worth(p) > worth(best) ? p : best));
}

/** Shapes a rival captain likes, and how much. */
const TASTES = { '2-1-1': 5, '3-0-1': 3, '2-0-2': 3, '1-1-2': 3, '1-2-1': 3, '3-1-0': 2, '2-2-0': 1, '4-0-0': 1, '0-2-2': 1 } as const;
export function rivalPlacing(team: readonly Fighter[], seed: number): Placing {
  const [front, flank, banner] = weighted(branch(seed, 'placing'), TASTES).split('-').map(Number) as [number, number, number];
  return bestPlacing(team, { front, flank, banner });
}

export interface Rumour { post: Post; count: number; text: string }
/** One true thing about where they will stand, overheard before you place your own. */
export function rumour(placing: Placing, seed: number): Rumour {
  const post = branch(seed, 'rumour').pick(POSTS), count = placing.filter((p) => p === post).length;
  const where = { front: 'at the front', flank: 'creeping round the side', banner: 'minding the banner' }[post];
  const many = ['Nobody', 'One', 'Two', 'Three', 'All four'][count]!;
  return { post, count, text: `Overheard at supper: ${many.toLowerCase()} of them will be ${where}.` };
}

const undefended = (men: readonly Man[], side: Side): boolean => !standing(men, side).some((k) => k.at === side);

/** What a sensible captain would shout now, or null to save it. */
export function likelyShout(m: Melee, side: Side): Shout | null {
  const foe = other(side), mine = standing(m.men, side), theirs = standing(m.men, foe), down = TEAM - mine.length;
  if (!shoutsLeft(m, side) || m.heeding[side]) return null;
  if (m.pull[foe] >= 0.3 && theirs.some((k) => k.at === side) && undefended(m.men, side)) return 'shields';
  if (undefended(m.men, foe) && mine.some((k) => k.post !== 'banner' && k.at !== foe) && !theirs.some((k) => k.at === side)) return 'grab';
  if (down >= 2) return 'up';
  // Worth it only once the swords are properly out, and with nothing better left to save the breath for.
  const engaged = mine.filter((k) => theirs.some((f) => f.at === k.at)).length;
  return engaged >= 2 && (shoutsLeft(m, side) > T.shouts || m.beats.length >= T.beats / 2) ? 'charge' : null;
}

/** A rival captain knows the right shout more often than they get round to it. */
export function ownShout(m: Melee, side: Side, roll: number): Shout | null {
  const shout = likelyShout(m, side);
  return shout && roll < T.captain[shout] ? shout : null;
}
