// src/knights/ui/screens/rivals.ts — the seven rival houses: a list down the left, one in full on the right, and
// whatever other systems add (rivalParts.ts). `about` is a house's id, a rider's id, or a part's page.
import { css } from '../../joust/backdrop';
import { HOUSES, type HouseId } from '../../../art/knights';
import { el } from '../../../ui/dom';
import { openAt, rivalBook, type Desk, type Game, type HousePage, type OpenScreen, type RiderPage } from '../../game';
import { FEUD_NAMES, type RivalRecord } from '../../rivals';
import { face } from '../faces';
import { picker, screen, toned } from '../parts';
import { PARTS, said, seenAs, type RivalPart } from '../rivalParts';
import { plural } from '../words';

/** "You have won 2 of 5 jousts, and 1 of 3 this season." */
export function recordText({ met, won, metNow, wonNow }: RivalRecord): string {
  if (!met) return 'You have never met.';
  const all = `You have won ${won} of ${plural(met, 'joust')}`;
  return `${all}${metNow === met ? ', all this season' : metNow ? `, and ${wonNow} of ${metNow} this season` : ''}.`;
}
/** How the house rides, as far as anybody here knows. */
export function ridingText({ riding, more }: Pick<HousePage, 'riding' | 'more'>): string {
  const again = `Joust them ${more === 1 ? 'once' : `${more} times`} more`;
  if (!riding) return `Nobody here knows how they ride. ${again} to hear a rumour.`;
  return riding.name ? riding.text : `Rumour: ${riding.text} ${again} to be sure.`;
}
const metText = ({ met, won }: Pick<HousePage, 'met' | 'won'>): string => (met ? `Won ${won} of ${met}` : 'Never met');

function dressed<T extends HTMLElement>(node: T, id: HouseId): T {
  node.style.setProperty('--cloth', css(HOUSES[id].cloth)); node.style.setProperty('--trim', css(HOUSES[id].trim));
  return node;
}

export const open = (desk: Desk<Game>, about?: string): OpenScreen => openWith(PARTS, desk, about);

export function openWith(parts: readonly RivalPart[], desk: Desk<Game>, about?: string): OpenScreen {
  const pages = parts.flatMap((p) => p.page ?? []);
  let page = pages.find((p) => p.id === about)?.id ?? 'houses', shown = openAt(rivalBook(desk.game()), about).house;
  const list = el('div', { class: 'kh-roster', attrs: { role: 'group', 'aria-label': 'Rival houses' } }), card = el('div', { class: 'kh-rivals' });
  const houses = el('div', { class: 'kh-split is-list' }, list, card), other = el('div', { class: 'kh-rivals' });
  const tabs = picker('What to look at', [{ id: 'houses', label: 'Houses' }, ...pages], (id) => { page = id; draw(); });

  function rider(game: Game, { rider: r, record, feud, honour }: RiderPage): HTMLElement {
    return el('li', { class: 'kn-card' }, face(seenAs(parts, game, r), r.house, 64), el('div', {},
      el('h3', { text: r.title }), el('p', { class: 'kn-soft', text: `${r.order}, rated ${r.overall}` }), el('p', { text: recordText(record) }),
      ...(feud ? [el('p', {}, toned('mixed', honour ? `${FEUD_NAMES[feud]}. A Matter of Honour would be with them.` : FEUD_NAMES[feud]))] : record.settled ? [el('p', {}, toned('good', 'Settled, and no hard feelings'))] : []),
      ...said(parts, (p) => p.rider?.(game, r))));
  }
  function draw(): void {
    const game = desk.game(), book = rivalBook(game), at = openAt(book, shown), extra = pages.find((p) => p.id === page);
    tabs.show(page); houses.hidden = !!extra; other.hidden = !extra;
    if (extra) { other.replaceChildren(...extra.draw(desk)); return; }
    list.replaceChildren(...book.map((h) => dressed(el('button', { class: 'kn-btn kn-plain kh-pick kh-flag', attrs: { type: 'button', 'aria-pressed': String(h === at) }, onClick: () => { shown = h.house; draw(); } },
      el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label', text: HOUSES[h.house].name }), el('small', { text: h.feud ? `${metText(h)}. ${FEUD_NAMES[h.feud]}` : metText(h) }))), h.house)));
    card.replaceChildren(
      dressed(el('section', { class: 'kn-card kh-flag' }, el('h2', { text: at.riding?.name ? `${HOUSES[at.house].name}: ${at.riding.name}` : HOUSES[at.house].name }), el('p', { text: ridingText(at) }), ...said(parts, (p) => p.house?.(game, at))), at.house),
      el('ul', { class: 'kh-foes' }, ...at.riders.map((r) => rider(game, r))));
  }
  draw();
  const right = said(parts, (p) => p.button?.(desk));
  const node = screen({
    title: 'Your rivals', back: { name: 'Back to the village', go: () => desk.home() }, body: [houses, other],
    ...(pages.length ? { left: [tabs.node] } : {}), ...(right.length ? { right } : {}),
  });
  return { node, changed: draw };
}
