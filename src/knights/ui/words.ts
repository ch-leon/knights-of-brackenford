// src/knights/ui/words.ts — how the screens put things. Everything a competition says about itself, in plain words.
import { COMPETITION_NUMBERS, legsCost, SHAPE_NAMES, type CompetitionId, type Legs, type Offer } from '../tourney';
import type { Finished, Game } from '../game';
import { knightIn } from '../house';

export const list = (words: readonly string[]): string => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);
export const plural = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`;
export const percent = (part: number): string => `${Math.round(part * 100)}%`;
export const ORDINAL = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'] as const;

export const LEGS_WORDS: Readonly<Record<Legs, string>> = { fresh: 'Fresh', fine: 'Fine', tired: 'Tired', spent: 'Spent' };
/** What their legs are doing to these knights, in one line. */
export function legsText(names: readonly string[], legs: Legs): string {
  const who = `${list(names)} ${names.length === 1 ? 'is' : 'are'}`;
  if (legs === 'fresh') return `${who} well rested.`;
  if (legs === 'fine') return `${who} good to ride. Riding every week would soon tire them.`;
  return `${who} ${legs}: ${legsCost(legs)} off every stat in competitions${legs === 'spent' ? ', and twice as likely to be hurt' : ''}.${legs === 'spent' ? ' Being sent out like this costs loyalty.' : ''}`;
}

/** "Knockout, 4 riders". Nobody rides anything in an odd contest. */
export function shapeOf(id: CompetitionId): string {
  const { shape, riders, asHouse } = COMPETITION_NUMBERS[id];
  if (shape === 'contest' && asHouse) return `${SHAPE_NAMES.house}, ${riders / 2} a side on foot`;
  return shape === 'duel' ? SHAPE_NAMES.duel : `${SHAPE_NAMES[shape]}, ${shape === 'bridge' ? plural(riders - 1, 'challenger') : plural(riders, shape === 'contest' ? 'knight' : 'rider')}`;
}
/** Who may enter, or null for anybody. */
export function whoFor(id: CompetitionId): string | null {
  const { orders, noBetterThan, renown } = COMPETITION_NUMBERS[id];
  const all = [...(orders ? [`${list(orders.map((o) => `${o}s`))} only`] : []), ...(noBetterThan === undefined ? [] : [`Riders rated ${noBetterThan} or less`]), ...(renown ? [`Houses with ${renown} renown`] : [])];
  return all.length ? `${all.join('. ')}.` : null;
}
export function howMany(id: CompetitionId, [few, most]: readonly [number, number] = COMPETITION_NUMBERS[id].enter): string {
  return few === most ? `Send ${plural(few, 'knight')}` : `Send ${few} to ${most} knights`;
}
/** The main events: the ones worth ringing on a calendar. */
export const isBig = (o: Pick<Offer, 'competition' | 'hosted'>): boolean => o.hosted !== undefined || o.competition === 'quarterday' || o.competition === 'grand';

/** "Torra: Won it". One for each knight, best first; a house's knights share one. */
export function howItWent(game: Game, f: Finished): string {
  const name = (id: string): string => knightIn(game.house, id)?.name ?? 'Somebody who has left';
  if (!f.finishes.length) return 'Nobody of yours rode';
  const same = f.finishes.every((o) => o.for === f.finishes[0]?.for);
  return same ? `${list(f.finishes.map((o) => name(o.knightId)))}: ${f.finishes[0]?.for ?? ''}` : f.finishes.map((o) => `${name(o.knightId)}: ${o.for}`).join('. ');
}
