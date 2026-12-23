// src/knights/ui/people.ts — how a person is put on a page: their six stats and their traits. Your own knights and
// the ones for hire are shown the same way, so they can be compared.
import { KEEPSAKES, keepsakeArt, keepsakesOf, STAT_IDS, STAT_NAMES, type Keepsake } from '../../art/knights';
import { el } from '../../ui/dom';
import { toCanvas } from '../joust/canvas';
import { TRAITS, type Stats } from '../people';
import { statIcon } from './faces';
import { toned } from './parts';

export function statList(who: { stats: Stats; ceilings: Stats }): HTMLElement {
  return el('ul', { class: 'kh-stats' }, ...STAT_IDS.map((s) => {
    const fill = el('i'), bar = el('i', { class: 'kh-bar' }, fill);
    fill.style.width = `${who.stats[s]}%`; bar.style.setProperty('--room', `${who.ceilings[s]}%`);
    return el('li', {}, statIcon(s), el('span', { text: STAT_NAMES[s] }), el('b', { text: String(who.stats[s]) }), bar, el('small', { text: `can reach ${who.ceilings[s]}` }));
  }));
}

/** What gives a trait away, as it looks on them, so you can learn to spot it. */
function clue(id: Keepsake): HTMLElement {
  const art = toCanvas(keepsakeArt(id));
  art.setAttribute('role', 'img'); art.setAttribute('aria-label', `You can tell by ${KEEPSAKES[id]}.`);
  return art;
}

/** Each trait and what it does. Nothing at all for somebody who has none. */
export function traitList(ids: readonly string[]): HTMLElement[] {
  const all = ids.flatMap((id) => TRAITS.find((t) => t.id === id) ?? []);
  return all.length ? [el('ul', { class: 'kh-quirks' }, ...all.map((t) => el('li', {}, el('span', { class: 'kh-clue' }, ...keepsakesOf({ traits: [t.id] }).map(clue)), el('div', {}, t.kind === 'mixed' ? el('b', { text: t.name }) : toned(t.kind, t.name), el('p', { class: 'kn-soft', text: t.effect })))))] : [];
}
