// src/knights/ui/screens/stranger.ts — the case of the Masked Stranger: your notebook on the left, and
// everybody it could still be on the right. `about` is where Back goes, as "screen" or "screen:about".
import { HOUSES, isKnightId, PORTRAITS, portraitArt, type Figure, type HouseId } from '../../../art/knights';
import { el } from '../../../ui/dom';
import { strangerCase, suspectLook, type Desk, type Game, type OpenScreen } from '../../game';
import type { Suspect } from '../../rivals';
import { ensureHouseStyles, screen } from '..';

export const CASE_CSS = `
.kn .cs { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); gap: 12px; align-items: start; }
.kn .cs-book { display: grid; gap: 8px; padding: 12px 16px; }
.kn .cs-book ol { margin: 0; padding: 0; list-style: none; display: grid; gap: 8px; counter-reset: clue; }
.kn .cs-book li { counter-increment: clue; display: grid; grid-template-columns: 1.6em minmax(0, 1fr); }
.kn .cs-book li::before { content: counter(clue); font: 400 var(--kn-text-name)/1.2 var(--kn-pixel); color: var(--kn-soft); }
.kn .cs-side { display: grid; gap: 10px; }
.kn .cs-faces { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 8px; }
.kn .cs-faces li { display: grid; grid-template-columns: 48px minmax(0, 1fr); gap: 8px; align-items: center; padding: 6px; }
.kn .cs-face { width: 48px; height: 48px; border-radius: 6px; image-rendering: pixelated; object-fit: cover; display: grid; place-items: center; background: var(--kn-raised); font: 400 var(--kn-text-title)/1 var(--kn-pixel); }
.kn .cs-faces b { display: block; font: 400 var(--kn-text-name)/1.05 var(--kn-pixel); overflow-wrap: anywhere; }
.kn .cs-past { display: grid; gap: 6px; margin-top: 4px; } .kn .cs-past li { display: grid; }
@media (max-width: 640px) { .kn .cs { grid-template-columns: minmax(0, 1fr); } }
`;
const STYLE_ID = 'kn-case-styles';

/** Flour comes off. The headwear doesn't. */
const BAKER: Figure['look'] = {
  build: 'heavy', head: 'cap', metal: 'steel', weapon: 'dagger', emblem: 'sun', raises: 'weapon',
  face: { skin: 'fair', hair: 'bald', hairColour: 'brown', beard: 'moustache', expression: 'bright', iris: 'brown', mark: 'none', headgear: 'wrap' },
};
function face(game: Game, { id, kind, title }: Suspect): HTMLElement {
  if (kind === 'old' && isKnightId(id)) return el('img', { class: 'cs-face', attrs: { src: PORTRAITS[id], alt: '' } });
  const seen: { look: Figure['look']; house: HouseId } | null = kind === 'baker' ? { look: BAKER, house: 'sun-templar' } : suspectLook(game, id);
  if (!seen) return el('span', { class: 'cs-face', text: title[0]!, attrs: { 'aria-hidden': 'true' } });
  const art = portraitArt(seen.look, seen.house), node = el('canvas', { class: 'cs-face', attrs: { 'aria-hidden': 'true' } });
  node.width = art.w; node.height = art.h;
  node.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(art.data), art.w, art.h), 0, 0);
  return node;
}
/** What you would remember about them, in one line. */
export const whoTheyAre = ({ kind, order, house }: Suspect): string =>
  kind === 'baker' ? 'Almost certainly not' : kind === 'old' ? `${order}. Used to live here` : `${order}, ${HOUSES[house!].name}`;

/** The line over the suspects. */
export function headline(clues: number, left: number, ruledOut: number): string {
  if (!clues) return 'It could be anybody';
  return left === 1 ? 'It can only be one person' : `It could be any of ${left} people${ruledOut ? `. ${ruledOut} ruled out` : ''}`;
}
/** "calendar" or "entry:s1-w4-stranger", as `Desk.go` wants it. */
export function backTo(about?: string): [screen: string, about?: string] | null {
  if (!about) return null;
  const at = about.indexOf(':');
  return at < 0 ? [about] : [about.slice(0, at), about.slice(at + 1)];
}

export function open(desk: Desk<Game>, about?: string): OpenScreen {
  ensureHouseStyles();
  if (!document.getElementById(STYLE_ID)) document.head.append(el('style', { text: CASE_CSS, attrs: { id: STYLE_ID } }));
  const node = el('div', { attrs: { style: 'display:contents' } }), from = backTo(about);
  const back = { name: from ? 'Back' : 'Back to the village', go: () => (from ? desk.go(...from) : desk.home()) };

  function draw(): void {
    const game = desk.game(), { clues, suspects, ruledOut } = strangerCase(game), past = [...game.stranger.unmasked].reverse();
    const book = el('article', { class: 'kn-card kn-paper cs-book' }, el('h2', { text: 'What you have noticed' }),
      clues.length ? el('ol', {}, ...clues.map((c) => el('li', {}, el('span', { text: c })))) : el('p', { text: 'Nothing yet. Every time you meet the Stranger, something gives them away a little.' }),
      el('small', { text: 'Beat them in the saddle and the mask comes off.' }));
    const line = el('ul', { class: 'cs-faces', attrs: { 'aria-label': 'Suspects' } }, ...suspects.map((s) => el('li', { class: 'kn-card' }, face(game, s), el('div', {}, el('b', { text: s.title }), el('small', { text: whoTheyAre(s) })))));
    const solved = past.length ? [el('div', { class: 'kn-card' }, el('h2', { text: 'Under the mask before' }),
      el('ul', { class: 'cs-past' }, ...past.map((u) => el('li', {}, el('b', { text: u.title }), el('small', { text: `Unmasked by ${u.by}, season ${u.season}, week ${u.week}. You promised not to tell.` })))))] : [];
    node.replaceChildren(screen({
      title: 'Who is the Masked Stranger?', back,
      body: [el('div', { class: 'cs' }, el('div', { class: 'cs-side' }, book, ...solved), el('section', { class: 'cs-side', attrs: { 'aria-label': 'Who it could be' } }, el('h2', { text: headline(clues.length, suspects.length, ruledOut) }), line))],
    }));
  }
  draw();
  return { node, changed: draw };
}
