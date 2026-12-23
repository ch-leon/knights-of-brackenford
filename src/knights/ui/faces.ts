// src/knights/ui/faces.ts — portraits and small pictures for the house screens, painted once and copied after that.
import { HOUSES, STAT_ICONS, type Figure, type HouseId, type StatId } from '../../art/knights';
import { el } from '../../ui/dom';
import { css } from '../joust/backdrop';
import { likeness } from '../joust/hud';

const painted = new Map<string, HTMLElement>();
/** Someone's portrait. `size` is in CSS pixels. Hidden from screen readers: their name is always beside it. */
export function face(who: Figure, house: HouseId, size = 48): HTMLElement {
  const key = `${house}/${JSON.stringify(who.look)}/${who.traits?.join() ?? ''}`;
  let from = painted.get(key);
  if (!from) {
    painted.set(key, from = likeness(who, house));
    if (painted.size > 80) painted.delete(painted.keys().next().value!);
  }
  const copy = from.cloneNode() as HTMLElement;
  // A copied canvas comes out blank.
  if (from instanceof HTMLCanvasElement) (copy as HTMLCanvasElement).getContext('2d')!.drawImage(from, 0, 0);
  const node = el('span', { class: 'kh-face', attrs: { 'aria-hidden': 'true' } }, copy);
  node.style.width = node.style.height = `${size}px`;
  return node;
}

export const statIcon = (id: StatId): HTMLElement => el('img', { class: 'kh-icon', attrs: { src: STAT_ICONS[id], alt: '', draggable: 'false' } });
export const coin = (): HTMLElement => el('i', { class: 'kh-coin', attrs: { 'aria-hidden': 'true' } });
/** "120" with a coin, said as "120 crowns". */
export const crowns = (n: number): HTMLElement => el('span', { class: 'kh-crowns' }, coin(), String(n), el('span', { class: 'kn-spoken', text: ' crowns' }));

/** Give something a house's colours, as --cloth and --trim. */
export function dressed<T extends HTMLElement>(node: T, id: HouseId): T {
  node.style.setProperty('--cloth', css(HOUSES[id].cloth)); node.style.setProperty('--trim', css(HOUSES[id].trim));
  return node;
}
