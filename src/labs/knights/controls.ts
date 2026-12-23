// src/labs/knights/controls.ts — the buttons. Each group builds once and is told what is chosen,
// so nothing is torn down under a finger.
import {
  GEAR_ICONS, HOUSES, KNIGHTS, PORTRAITS, STAT_ICONS, STAT_IDS, STAT_NAMES, STATE_NAMES, STATES, type HouseId, type KnightId, type Mode, type State,
} from '../../art/knights';
import { HOUSE_IDS, KNIGHT_IDS } from './state';

type Child = Node | string;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: { class?: string; text?: string; attrs?: Record<string, string> } = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (props.class) n.className = props.class;
  if (props.text !== undefined) n.textContent = props.text;
  for (const [k, v] of Object.entries(props.attrs ?? {})) n.setAttribute(k, v);
  if (children.length) n.append(...children);
  return n;
}
export function button(label: Child, onTap: () => void, props: { class?: string; attrs?: Record<string, string> } = {}): HTMLButtonElement {
  const b = h('button', { ...props, attrs: { type: 'button', ...props.attrs } }, label);
  b.addEventListener('click', onTap);
  return b;
}
export const picture = (src: string, alt = ''): HTMLImageElement => h('img', { attrs: { src, alt, draggable: 'false', decoding: 'async' } });

/** A tab across to the other lab. Both labs watch for the address changing and start afresh. */
export const labLink = (label: string, hash: string, spoken: string): HTMLAnchorElement => h('a', { class: 'kl-back kl-hop', text: label, attrs: { href: hash, 'aria-label': spoken } });
/** Start again when the address names a different lab, whether by a link, the back button or by hand. */
export function reloadOnHop(here: string): () => void {
  const hop = (): void => { if (location.hash.split('?')[0] !== here) location.reload(); };
  window.addEventListener('hashchange', hop);
  return () => window.removeEventListener('hashchange', hop);
}

export interface Choice<T> { node: HTMLElement; show(value: T): void }

/** A group of buttons with one pressed. `make` returns each button's face and its spoken name. */
export function choice<T extends string | number>(
  name: string, items: readonly T[], make: (item: T) => { face: Child; label: string; class?: string; style?: Record<string, string> },
  onPick: (item: T) => void, layout: string,
): Choice<T> {
  const buttons = new Map<T, HTMLButtonElement>();
  const node = h('div', { class: layout, attrs: { role: 'group', 'aria-label': name } });
  for (const item of items) {
    const { face, label, class: cls, style } = make(item);
    const b = button(face, () => onPick(item), { ...(cls ? { class: cls } : {}), attrs: { 'aria-label': label, 'aria-pressed': 'false', 'data-pick': String(item) } });
    for (const [k, v] of Object.entries(style ?? {})) b.style.setProperty(k, v);
    buttons.set(item, b); node.append(b);
  }
  return { node, show: (value) => { for (const [item, b] of buttons) b.setAttribute('aria-pressed', String(item === value)); } };
}

export const knightPicker = (onPick: (id: KnightId) => void): Choice<string> => choice<KnightId>('Knight', KNIGHT_IDS,
  (id) => ({ face: picture(PORTRAITS[id]), label: `${KNIGHTS[id].name}, ${KNIGHTS[id].order}`, class: 'kl-face' }), onPick, 'kl-grid kl-four') as Choice<string>;

const css = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
export const housePicker = (onPick: (id: HouseId) => void): Choice<HouseId> => choice('House colours', HOUSE_IDS,
  (id) => ({ face: '', label: HOUSES[id].name, class: 'kl-swatch', style: { '--cloth': css(HOUSES[id].cloth), '--trim': css(HOUSES[id].trim) } }), onPick, 'kl-grid kl-four');

export const modePicker = (onPick: (m: Mode) => void): Choice<Mode> => choice('Pose', ['foot', 'mounted'] as const,
  (m) => ({ face: m === 'foot' ? 'On foot' : 'Mounted', label: m === 'foot' ? 'On foot' : 'Mounted' }), onPick, 'kl-grid kl-two');

export const statePicker = (onPick: (s: State) => void): Choice<State> => choice('Animation', STATES,
  (s) => ({ face: STATE_NAMES[s], label: STATE_NAMES[s], ...(s === 'lanceCharge' ? { class: 'kl-wide' } : {}) }), onPick, 'kl-grid kl-two');

/** Portrait, title, the six stats and what they carry. */
export function knightCard(): Choice<KnightId> {
  const node = h('section', { class: 'kl-grid', attrs: { 'aria-label': 'About this knight' } });
  return { node, show(id) {
    const k = KNIGHTS[id];
    const horse = k.mount.name ? `Rides ${k.mount.name}, ${k.mount.coat}` : `Rides a ${k.mount.coat}`;
    node.replaceChildren(
      h('div', { class: 'kl-who' }, picture(PORTRAITS[id], `Portrait of ${k.name}`), h('h2', { text: k.title }), h('p', { text: k.draft ? k.order : `${k.order} · ${k.trait}` })),
      h('div', { class: 'kl-stats' }, ...STAT_IDS.map((s) => h('span', { class: 'kl-stat', attrs: { role: 'img', 'aria-label': `${STAT_NAMES[s]} ${k.stats[s]}`, title: STAT_NAMES[s] } }, picture(STAT_ICONS[s]), String(k.stats[s])))),
      h('div', { class: 'kl-gear' }, ...k.gear.map((g) => h('span', { attrs: { role: 'img', 'aria-label': g, title: g } }, picture(GEAR_ICONS[g])))),
      h('p', { class: 'kl-note', text: k.draft ? `${horse}. Stats are placeholders.` : `${horse}.` }),
    );
  } };
}
