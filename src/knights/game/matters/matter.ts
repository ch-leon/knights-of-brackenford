// src/knights/game/matters/matter.ts — what somebody can come to the morning court about. To add one: a file here with a
// Matter in it, a line in index.ts, and its name in src/knights/court/words.ts (docs/knights/court.md).
import type { MatterId } from '../../court';
import { HORSE_PRICES, PRICES, TEMPER } from '../../court/tuning';
import { atHome, knightIn, turnOf, type HouseKnight } from '../../house';
import { involving, type Fact, type FactKind } from '../../memory';
import type { PromiseId } from '../../promises';
import type { Game } from '../systems';

/** Somebody who could come this morning. */
export interface Caller {
  /** The id of one of your knights, of somebody in VILLAGERS, or of a family. */
  who: string;
  /** Any other knights it is about. If one of them leaves the house, nobody comes about it any more. */
  about?: readonly string[];
  /** How strongly they feel. The strongest get in first: use the strength of the facts behind it (src/knights/memory/). */
  pull?: number;
  /** It ends this week, whatever you do: a bid, a contract. These always get in, before anybody else. */
  ends?: true;
}

/** Something a knight will remember. The court writes it down, and tells the player who before they choose. */
export interface Mark {
  who: readonly string[];
  did: Extract<FactKind, 'granted' | 'refused' | 'unanswered'>;
  /** Who got their way instead. */
  instead?: readonly string[];
  /** Left out, it counts for as much as WEIGHTS says. */
  weight?: number;
}

/** What comes of something. The court takes the payment, sends people off and writes the memories, all from this. */
export interface Upshot {
  /** What happens next, in a line or two. Shown once it has been saved. */
  then: string;
  /** What it moves. Below nothing is a price, and an answer you can't afford can't be given. */
  crowns?: number;
  renown?: number;
  /** Knights who spend this week on it, so they can't ride or train. */
  away?: { who: readonly string[]; title: string };
  marks?: readonly Mark[];
  /** You give whoever came your word on this. */
  promise?: PromiseId;
  /** One of your knights who leaves the house for good, and whom they go after. */
  leaves?: { who: string; after: readonly string[] };
  /** Anything else it does. Say what in `more`. */
  also?(game: Game): Game;
}
export interface Answer extends Upshot {
  /** What you say. */
  say: string;
  /** Anything it does that the court can't work out from the rest, in a few words: "Pip learns a lot". */
  more?: string;
}

export interface Scene {
  /** A line or two, in their own words. */
  says: string;
  /** Two or three. Keep one that costs no crowns, so an empty purse still has a choice. */
  answers: readonly Answer[];
  /** What happens if you never answer. `warning` is shown before you put them off, `then` goes in the week's books. */
  never: Omit<Upshot, 'away' | 'promise'> & { warning: string };
}

export interface Matter {
  id: MatterId;
  /** Village business comes last, one at a time, whoever has the most `pull` first, and goes home when the week ends. */
  silly?: true;
  /** Weeks before anybody else can come about it, if COURT's own number doesn't suit. What ends this week never waits. */
  again?: number;
  /** Everybody who could come about it this morning. The court picks. */
  callers(game: Game): readonly Caller[];
  /** Whether there is still anything to decide, for something that can be settled elsewhere before they are answered. Asked before every scene. */
  stands?(game: Game, visit: { who: string; about: readonly string[] }): boolean;
  /** What is said, worked out again whenever it is looked at. */
  scene(game: Game, visit: { who: string; about: readonly string[] }): Scene;
}

// ── For writing them ───────────────────────────────────────────────────────

/** Somebody who is certainly in the house. The court drops a visit before its scene is asked for, if one of them has gone. */
export const the = (game: Game, id: string | undefined): HouseKnight => { const k = id === undefined ? undefined : knightIn(game.house, id); if (!k) throw new Error(`No knight called ${id}`); return k; };
/** Crowns, as weeks of this knight's wage. */
export const wages = (k: Pick<HouseKnight, 'wage'>, weeks: number): number => Math.max(5, Math.round(k.wage * weeks));
/** The last turn this person came about this, or 0. */
export const lastCame = (game: Game, matter: MatterId, who: string): number => game.court.came[`${matter}/${who}`] ?? 0;
/** What has been done to this knight, of these kinds, since they last came about it. */
export const doneTo = (game: Game, matter: MatterId, id: string, ...kinds: readonly FactKind[]): Fact[] =>
  involving(game.memory, { person: id }).filter((f) => kinds.includes(f.what) && f.to.people.includes(id) && f.turn >= lastCame(game, matter, id));
export const isFresh = (game: Game, f: Fact): boolean => turnOf(game.house) - f.turn <= TEMPER.fresh;
/** Whoever is at home, a different one or two from week to week. */
export function pickHome(game: Game, matter: MatterId, n: number): string[] {
  const home = atHome(game.house), from = [...matter].reduce((sum, c) => sum + c.charCodeAt(0), game.house.seed + turnOf(game.house) * 5);
  return home.length < n ? [] : Array.from({ length: n }, (_, i) => home[(from + i) % home.length]!.id);
}
/** One of these ways of putting it, a different one from week to week. */
export const oneOf = (game: Game, ...ways: readonly string[]): string => ways[turnOf(game.house) % ways.length]!;
export const yes = (...who: string[]): Mark => ({ who, did: 'granted' });
export const no = (...who: string[]): Mark => ({ who, did: 'refused' });
export const ignored = (...who: string[]): Mark => ({ who, did: 'unanswered' });
/** One of them got their way over the other, and both will know. */
export const sided = (winner: string, loser: string): Mark[] => [{ who: [winner], did: 'granted', instead: [loser] }, { who: [loser], did: 'refused', instead: [winner] }];
export { HORSE_PRICES, PRICES, TEMPER };
