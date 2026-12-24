// src/knights/captain/captain.ts — who leads, who looks up to whom, and how far what one knight feels travels to the others. Pure:
// each function takes the knights and gives back new ones or an answer. What it does to loyalty is written down by src/knights/game/memory.ts.
import { feelingBetween, type Changed } from '../bonds';
import { overallAs } from '../people';
import { CAPTAIN, NAMED_HEROES } from './tuning';
import { WHY_UP, type Follower, type Hero, type Reach, type WhyUp } from './types';
import { OVER_IT, STARTS } from './words';

// ── Reading it ─────────────────────────────────────────────────────────────

export const captainOf = <K extends Follower>(knights: readonly K[]): K | undefined => knights.find((k) => k.captain);
/** Whoever they look up to today: somebody who still lives here, and whom they are speaking to. */
export function heroOf<K extends Follower>(k: Follower, knights: readonly K[]): K | undefined {
  const hero = k.hero && knights.find((o) => o.id === k.hero!.id);
  return hero && feelingBetween(k, hero) !== 'notSpeaking' ? hero : undefined;
}
export const admirersOf = <K extends Follower>(id: string, knights: readonly K[]): K[] => knights.filter((k) => heroOf(k, knights)?.id === id);

// ── Changing it ────────────────────────────────────────────────────────────

function without<K extends Follower>(k: K, what: 'hero' | 'captain'): K { const { [what]: _, ...rest } = k; return rest as K; }

/** Make this one captain, and nobody else. */
export const led = <K extends Follower>(knights: readonly K[], id: string, turn: number): K[] =>
  knights.map((k) => (k.id === id ? { ...k, captain: { since: turn, owed: 0 } } : k.captain ? without(k, 'captain') : k));

/** This one has been taught by that one, and looks up to them from now on, whoever it was before. Not if they are Not Speaking. */
export const taughtBy = <K extends Follower>(knights: readonly K[], pupil: string, teacher: string, turn: number): K[] => knights.map((k) => {
  const by = knights.find((o) => o.id === teacher);
  return k.id === pupil && by && by !== k && feelingBetween(k, by) !== 'notSpeaking' ? { ...k, hero: { id: teacher, over: 'taught', since: turn, owed: 0 } } : k;
});

const rated = (k: Follower): number => overallAs(k.stats, k.order);
/** Whom this knight would start to look up to: whoever taught them, then a friend who is better than they are, then the best of their class. */
function wouldLookUpTo(k: Follower, knights: readonly Follower[], turn: number): [Follower, WhyUp] | null {
  const could = knights.filter((o) => o.id !== k.id && Math.max(o.joined, k.joined) + CAPTAIN.together <= turn + 1 && feelingBetween(k, o) !== 'notSpeaking' && o.hero?.id !== k.id);
  const story = (NAMED_HEROES as Readonly<Record<string, string | undefined>>)[k.id], taught = could.find((o) => o.id === story);
  if (taught) return [taught, 'taught'];
  const friend = could.find((o) => feelingBetween(k, o) === 'friends' && rated(o) > rated(k));
  if (friend) return [friend, 'friend'];
  const [best] = could.filter((o) => o.order === k.order).sort((a, b) => rated(b) - rated(a));
  return best && rated(best) >= rated(k) + CAPTAIN.better ? [best, 'best'] : null;
}

/** A week on. Anybody who has quarrelled with their hero thinks again, and anybody without one may find one. They keep the one they have, even once they are better. */
export function lookUp<K extends Follower>(knights: readonly K[], turn: number): Changed<K> {
  const lines: { knightId: string; text: string }[] = [], say = (text: string, a: Follower, b: Follower): void => { lines.push({ knightId: a.id, text: text.split('{a}').join(a.name).split('{b}').join(b.name) }); };
  const now = knights.map((k): K => {
    const { hero } = k, who = hero && knights.find((o) => o.id === hero.id);
    if (hero && who) {
      if (feelingBetween(k, who) !== 'notSpeaking') return k;
      say(OVER_IT, k, who);
      return without(k, 'hero');
    }
    // Their hero has gone. Somebody who went without a word, such as to retire, is missed from now.
    if (hero && hero.gone === undefined) return { ...k, hero: { ...hero, gone: turn } };
    if (hero && turn - hero.gone! < CAPTAIN.mourns) return k;
    const next = wouldLookUpTo(k, knights, turn);
    if (!next) return hero ? without(k, 'hero') : k;
    say(STARTS[next[1]], k, next[0]);
    return { ...k, hero: { id: next[0].id, over: next[1], since: turn, owed: 0 } };
  });
  return { knights: now.some((k, i) => k !== knights[i]) ? now : knights, lines };
}

/** These points reached these knights, from this one. */
export interface Felt { readonly from: string; to: readonly string[]; readonly as: Reach; points: number }
/**
 * What moved each knight, by id, shared out to everybody who feels it with them. Whatever is too small to be felt yet is kept for next
 * time. Nothing is passed on twice: what you feel for somebody else goes no further than you.
 */
export function shared<K extends Follower>(knights: readonly K[], moved: Readonly<Record<string, number>>): { knights: readonly K[]; felt: Felt[] } {
  const felt: Felt[] = [];
  const reach = (owed: number, as: Reach, from: string, to: readonly string[]): number => {
    const points = Math.trunc(owed / CAPTAIN.oneIn[as]) + 0, same = felt.find((f) => f.from === from && f.as === as && f.points === points);
    if (points && to.length) { if (same) same.to = [...same.to, ...to]; else felt.push({ from, to, as, points }); }
    return owed - points * CAPTAIN.oneIn[as];
  };
  const now = knights.map((k): K => {
    const hero = heroOf(k, knights), mine = moved[k.id], theirs = hero && moved[hero.id];
    const next = theirs ? { ...k, hero: { ...k.hero!, owed: reach(k.hero!.owed + theirs, 'hero', hero.id, [k.id]) } } : k;
    return mine && k.captain ? { ...next, captain: { ...k.captain, owed: reach(k.captain.owed + mine, 'captain', k.id, knights.filter((o) => o !== k).map((o) => o.id)) } } : next;
  });
  return { knights: now, felt };
}

// ── Saving ─────────────────────────────────────────────────────────────────

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object';
const isWhole = (n: unknown): boolean => Number.isInteger(n);
export const isCaptaincy = (v: unknown): boolean => isRecord(v) && isWhole(v.since) && isWhole(v.owed);
export const isHero = (v: unknown): v is Hero => isRecord(v) && typeof v.id === 'string' && WHY_UP.some((w) => w === v.over) && isWhole(v.since) && isWhole(v.owed) && (v.gone === undefined || isWhole(v.gone));
