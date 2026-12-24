// src/knights/ui/people.ts — how a person is put on a page: their six stats and their traits. Your own knights and
// the ones for hire are shown the same way, so they can be compared.
import { TELLTALES, telltaleArt, telltalesOf, STAT_IDS, STAT_NAMES, type Telltale } from '../../art/knights';
import { el } from '../../ui/dom';
import { toCanvas } from '../joust/canvas';
import { AGEING, learns, OATH_TEXT, reachOf, TRAITS, yearsOf, type OathId, type Stats } from '../people';
import { statIcon } from './faces';
import { toned } from './parts';

/** What the years are doing to somebody, and whether this is their last. */
export function yearsText(age: number | undefined, last = false): string {
  const at = `Aged ${age ?? 'nobody knows what'}`, years = yearsOf(age);
  if (last) return `${at}. This is their last season, and then they retire.`;
  if (years === 'learning') return `${at}, and still learning.`;
  if (years === 'holding') return `${at}, and as good as training will make them.`;
  return `${at}, and losing a little every season${age! >= AGEING.retires.from ? '. Could retire any year now, with a season’s notice' : ''}.`;
}

export function statList(who: { stats: Stats; ceilings: Stats; age?: number }): HTMLElement {
  const reach = reachOf(who);
  return el('ul', { class: 'kh-stats' }, ...STAT_IDS.map((s) => {
    const fill = el('i'), bar = el('i', { class: 'kh-bar' }, fill);
    fill.style.width = `${who.stats[s]}%`; bar.style.setProperty('--room', `${reach[s]}%`);
    return el('li', {}, statIcon(s), el('span', { text: STAT_NAMES[s] }), el('b', { text: String(who.stats[s]) }), bar, ...(learns(who.age) ? [el('small', { text: `can reach ${reach[s]}` })] : []));
  }));
}

/** What gives a trait away, as it looks on them, so you can learn to spot it. */
function clue(id: Telltale): HTMLElement {
  const art = toCanvas(telltaleArt(id));
  art.setAttribute('role', 'img'); art.setAttribute('aria-label', `You can tell by ${TELLTALES[id]}.`);
  return art;
}

/** Each trait and what it does. Nothing at all for somebody who has none. */
export function traitList(ids: readonly string[]): HTMLElement[] {
  const all = ids.flatMap((id) => TRAITS.find((t) => t.id === id) ?? []);
  return all.length ? [el('ul', { class: 'kh-quirks' }, ...all.map((t) => el('li', {}, ...telltalesOf({ traits: [t.id] }).map(clue), el('div', {}, t.kind === 'mixed' ? el('b', { text: t.name }) : toned(t.kind, t.name), el('p', { class: 'kn-soft', text: t.effect })))))] : [];
}

/** What somebody wants in writing, in their own words and then in plain ones. */
/** A promise you can make them or have made: what you say, and what keeps it. */
export const promiseWords = ({ says, rule }: { says: string; rule: string }): HTMLElement => el('div', { class: 'kh-oath' }, el('p', {}, el('q', { text: `${says}.` })), el('p', { class: 'kn-soft', text: `To keep it: ${rule}` }));
export const oathWords = (id: OathId): HTMLElement => el('div', { class: 'kh-oath' }, el('p', {}, el('q', { text: OATH_TEXT[id].says })), el('p', { class: 'kn-soft', text: `The small print: ${OATH_TEXT[id].rule}` }));
