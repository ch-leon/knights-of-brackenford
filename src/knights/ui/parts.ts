// src/knights/ui/parts.ts — the pieces a house screen is made of. Buttons are thumb-sized, sit near
// the edges, and say why when they can't be pressed. Anything good or bad carries its symbol.
import { el, hintScroll } from '../../ui/dom';
import { mark, MARKS, signed, toneOf, type Tone } from './marks';

type Child = Node | string;
const spoken = (words: string): HTMLElement => el('span', { class: 'kn-spoken', text: words });

export interface ButtonOpts {
  /** `main` is the gold one: at most one on a screen. `careful` is for what you can't take back. */
  kind?: 'plain' | 'main' | 'careful';
  /** A second line: what it costs, or what it does. */
  note?: string;
  class?: string;
}

export interface Button {
  node: HTMLButtonElement;
  /** Turn it off with the reason, which takes the note's place, or back on with null. */
  block(why: string | null): void;
}

/**
 * A button. `block('Costs 40 more crowns')` keeps it readable and says what is missing: a greyed-out
 * button is hard to read in daylight, and leaves you guessing.
 */
export function button(label: string, onTap: () => void, opts: ButtonOpts = {}): Button {
  const { kind = 'plain', note = '' } = opts;
  const small = el('small', { text: note }), lock = el('span', { class: 'kn-lock' }, mark('locked'));
  const node = el('button', { class: `kn-btn kn-${kind}${opts.class ? ` ${opts.class}` : ''}`, attrs: { type: 'button' } },
    el('span', { class: 'kn-label' }, lock, label), small);
  let blocked = false;
  const block = (why: string | null): void => {
    blocked = why !== null;
    // Not `disabled`: that takes it away from screen readers, reason and all.
    if (blocked) node.setAttribute('aria-disabled', 'true'); else node.removeAttribute('aria-disabled');
    lock.hidden = !blocked;
    small.textContent = why ?? note;
    small.hidden = !small.textContent;
  };
  node.addEventListener('click', () => { if (!blocked) onTap(); });
  block(null);
  return { node, block };
}

/** A square button with a picture or a single sign on it. `name` is what it is called out loud. */
export function iconButton(face: Child, name: string, onTap: () => void): HTMLButtonElement {
  return el('button', { class: 'kn-btn kn-plain kn-icon', onClick: onTap, attrs: { type: 'button', 'aria-label': name } }, face);
}

export interface Picker<T> { node: HTMLElement; show(value: T): void }

/** Pick one of a few. The chosen one is gold with a dot. */
export function picker<T extends string>(name: string, items: readonly { id: T; label: string }[], onPick: (id: T) => void): Picker<T> {
  const buttons = items.map(({ id, label }) => {
    const node = el('button', { class: 'kn-btn kn-plain', onClick: () => onPick(id), attrs: { type: 'button', 'aria-pressed': 'false' } }, el('span', { class: 'kn-label' }, mark('chosen'), label));
    return { id, node };
  });
  return {
    node: el('div', { class: 'kn-picker', attrs: { role: 'group', 'aria-label': name } }, ...buttons.map((b) => b.node)),
    show: (value) => { for (const b of buttons) b.node.setAttribute('aria-pressed', String(b.id === value)); },
  };
}

/** Words with a tone: a trait, a clue, a warning. Symbol first, then the words. */
export function toned(tone: Tone, words: string): HTMLElement {
  return el('span', { class: 'kn-toned', attrs: { 'data-tone': tone } }, mark(tone), spoken(`${MARKS[tone].word}: `), el('span', { text: words }));
}

/**
 * A number that went up or down. Pass `upIsBad` for hurts, costs and the like: the sign says which
 * way it went, and the symbol says whether you should be pleased.
 */
export function change(by: number, what: string, upIsBad = false): HTMLElement {
  const tone = toneOf(upIsBad ? -by : by), words = `${signed(by)} ${what}`;
  return tone ? toned(tone, words) : el('span', { class: 'kn-toned', text: words });
}

export interface ScreenParts {
  title: string;
  /** Top left, under the left thumb. */
  back?: { name: string; go: () => void };
  /** Beside the title: crowns, the week. */
  status?: Child[];
  body: Child[];
  /** Bottom left: the ways round. */
  left?: Child[];
  /** Bottom right: what you came to do, with the main button last so it is in the corner. */
  right?: Child[];
}

/** A whole screen: title along the top, a body that scrolls, and buttons in the bottom corners. */
export function screen(parts: ScreenParts): HTMLElement {
  const body = el('div', { class: 'kn-body', attrs: { tabindex: '-1' } }, ...parts.body);
  hintScroll(body);
  const head = el('header', { class: 'kn-head' },
    ...(parts.back ? [iconButton('‹', parts.back.name, parts.back.go)] : []),
    el('h1', { text: parts.title }), el('div', { class: 'kn-status' }, ...(parts.status ?? [])));
  const node = el('section', { class: 'kn kn-screen', attrs: { 'aria-label': parts.title } }, head, body);
  if (parts.left?.length || parts.right?.length) node.append(thumbs(parts.left ?? [], parts.right ?? []));
  return node;
}

/** The bottom row on its own. Over the village or a joust, give it `float` and taps between the corners go through. */
export function thumbs(left: Child[], right: Child[], float = false): HTMLElement {
  return el('footer', { class: `kn kn-thumbs${float ? ' kn-float' : ''}` }, el('div', {}, ...left), el('div', {}, ...right));
}
