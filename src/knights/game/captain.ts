// src/knights/game/captain.ts — choosing your captain, and what anything you are about to do would cost with everybody who feels it.
// Who looks up to whom is src/knights/captain/. What they feel goes through the long memory, in memory.ts.
import { captainOf, led } from '../captain';
import { knightIn, note, turnOf } from '../house';
import { LOYALTY_NAMES, loyaltyWord, TURNED, type LoyaltyWord } from '../loyalty';
import { WEIGHTS } from '../memory';
import type { LetterId } from '../neighbours';
import { answerPost, ours, putOnRecord, sendAway } from './memory';
import { keepWord } from './promises';
import type { Game } from './systems';

const SAY = {
  stranger: 'They don\u2019t live here any more.',
  already: (name: string): string => `${name} is your captain already.`,
  first: (name: string): string => `${name} is your captain. They have moved a chair to the end of the table, to see how it looks.`,
  instead: (name: string, old: string): string => `${name} is your captain now. ${old} has handed over the good whistle, and walked off without saying anything.`,
};

/** Choose your captain. Whoever it was before takes it badly. */
export function makeCaptain(game: Game, id: string): { ok: true; game: Game } | { ok: false; message: string } {
  const { house } = game, k = knightIn(house, id), old = captainOf(house.knights);
  if (!k) return { ok: false, message: SAY.stranger };
  if (old === k) return { ok: false, message: SAY.already(k.name) };
  const next: Game = { ...game, house: note({ ...house, knights: led(house.knights, id, turnOf(house)) }, { what: 'news', knightId: id, text: old ? SAY.instead(k.name, old.name) : SAY.first(k.name) }) };
  const told = old ? putOnRecord(next, [{ what: 'stoodDown', by: ours(game), to: ours(game, old.id), other: ours(game, id), weight: WEIGHTS.stoodDown }]) : next;
  return { ok: true, game: keepWord(told, id, 'captain') };
}

// ── What it would do, before you do it ─────────────────────────────────────

/** What something does to one knight's loyalty. `turns` is the word they would drop to, if it is a bad one. */
export interface Ripple { id: string; name: string; points: number; turns?: LoyaltyWord }
/** Everybody still here whose loyalty is not what it was. It is worked out by doing it, so it is never wrong about what is about to happen. */
const between = (before: Game, after: Game): Ripple[] => after.house.knights.flatMap((k): Ripple[] => {
  const was = knightIn(before.house, k.id)?.loyalty.now ?? k.loyalty.now, points = k.loyalty.now - was, word = loyaltyWord(k.loyalty.now);
  return points ? [{ id: k.id, name: k.name, points, ...(points < 0 && TURNED[word] && word !== loyaltyWord(was) ? { turns: word } : {}) }] : [];
}).sort((a, b) => a.points - b.points);
type Done = { ok: true; game: Game } | { ok: false };
const after = (game: Game, done: Done): Ripple[] | null => (done.ok ? between(game, done.game) : null);

/** What the others would feel if you sent this knight away, or null if they can't go. */
export const ifTheyWent = (game: Game, id: string): Ripple[] | null => after(game, sendAway(game, id));
/** The same, if you sold them by giving this answer to a letter. */
export const ifSold = (game: Game, letter: LetterId, choice: number): Ripple[] | null => after(game, answerPost(game, letter, choice));
/** The same, if you made them captain. */
export const ifCaptain = (game: Game, id: string): Ripple[] | null => after(game, makeCaptain(game, id));

const listed = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
/** "Pip and Bram lose 10 loyalty, and Pip will be Restless. Cael loses 1." Nothing at all if nobody minds. */
export function rippleText(ripples: readonly Ripple[]): string {
  return [...new Set(ripples.map((r) => r.points))].map((points) => {
    const all = ripples.filter((r) => r.points === points), turned = [...new Set(all.flatMap((r) => (r.turns ? [r.turns] : [])))];
    const verb = `${points < 0 ? 'lose' : 'gain'}${all.length === 1 ? 's' : ''}`;
    return `${listed(all.map((r) => r.name))} ${verb} ${Math.abs(points)} loyalty${turned.map((w) => `, and ${listed(all.filter((r) => r.turns === w).map((r) => r.name))} will be ${LOYALTY_NAMES[w]}`).join('')}.`;
  }).join(' ');
}
