// src/knights/ui/moods.ts — how a family feels, what that does, and every reason for it. Used by the Land page and the village's own panel.
import { el } from '../../ui/dom';
import { HOBB_FURIOUS, LEAVING_WORDS, MOOD_MEANS } from '../estate';
import { MOOD, MOOD_NAMES, MOOD_TEXT, type FamilyId, type MoodWord } from '../families';
import { leavesOn, moodOf, type Game } from '../game';
import { turnOf } from '../house';
import { signed, type Tone } from './marks';
import { button, toned } from './parts';
import { plural } from './words';

/** How much of the answer to "why?" is showing. */
export type Asked = 'nothing' | 'most' | 'all';
const TONE: Readonly<Record<MoodWord, Tone | null>> = { furious: 'bad', grumbling: 'bad', content: null, settled: 'good', devoted: 'good' };

/** What this mood means for you, in one line. */
export const meansNow = (id: FamilyId, word: MoodWord): string => (id === 'hobb' && word === 'furious' ? HOBB_FURIOUS : MOOD_MEANS[word]);
/** "Leaving in 4 weeks unless they feel better.", or null. */
export function leavingText(game: Game, id: FamilyId): string | null {
  const on = leavesOn(game, id);
  return on === null ? null : LEAVING_WORDS.in(plural(Math.max(1, on - turnOf(game.house) + 1), 'week'));
}

/** The word, which is the button, what it does, and the reasons once you ask. They add up to the number, so nothing is ever a mystery. */
export function moodOfThem(game: Game, id: FamilyId, asked: Asked, ask: (next: Asked) => void): HTMLElement {
  const { now, word, reasons } = moodOf(game, id), tone = TONE[word], open = asked !== 'nothing', going = leavingText(game, id);
  const shown = asked === 'all' ? reasons : reasons.slice(0, MOOD.reasons), more = reasons.length - shown.length;
  const why = button(MOOD_NAMES[word], () => ask(open ? 'nothing' : 'most'), { note: open ? 'Hide why' : 'Why?' });
  why.node.setAttribute('aria-expanded', String(open));
  return el('div', { class: 'kh-loyal' },
    el('div', { class: 'kh-row' }, why.node, tone === 'bad' ? toned('bad', meansNow(id, word)) : el('p', { text: meansNow(id, word) })),
    ...(going ? [el('p', {}, toned('bad', going))] : []),
    ...(open ? [el('div', { class: 'kh-why' },
      el('p', { text: `Mood ${now} out of 100. ${MOOD_TEXT.start(MOOD.start)}` }),
      ...(shown.length ? [el('ul', {}, ...shown.map((r) => el('li', {}, toned(r.points > 0 ? 'good' : 'bad', signed(r.points)), el('span', { text: r.text }))))] : []),
      ...(more ? [button(`Show ${more} more`, () => ask('all')).node] : []))] : []));
}
